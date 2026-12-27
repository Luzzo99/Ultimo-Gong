package oath.ring

import com.android.billingclient.api.BillingClient
import com.android.billingclient.api.BillingClient.BillingResponseCode
import com.android.billingclient.api.BillingClientStateListener
import com.android.billingclient.api.BillingFlowParams
import com.android.billingclient.api.BillingResult
import com.android.billingclient.api.PendingPurchasesParams
import com.android.billingclient.api.ProductDetails
import com.android.billingclient.api.Purchase
import com.android.billingclient.api.PurchasesUpdatedListener
import com.android.billingclient.api.QueryProductDetailsParams
import com.android.billingclient.api.QueryPurchasesParams
import org.json.JSONArray
import org.json.JSONException
import org.json.JSONObject

/**
 * The shop of Google. The app opens the payment and carries receipts to the page; it never gives anything, never acknowledges and never consumes: that is for the server, which asks Google.
 * A purchase that nobody acknowledges is paid back by Google after three days, so everything not closed yet is looked for again every time the game comes to the front.
 */
internal class Store(private val activity: MainActivity, private val notes: Notes) : PurchasesUpdatedListener {
    private class Buy(val sku: String, val r: Answer) { var open = false }
    private val client = BillingClient.newBuilder(activity).setListener(this).enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build()).enableAutoServiceReconnection().build()
    private var linked = false
    private val waiting = ArrayList<(BillingResult) -> Unit>()
    private var buy: Buy? = null
    private val told = HashSet<String>()                                                  // what has already been said since the app was opened
    private val closed = LinkedHashSet<String>(notes["closed"].orEmpty().split('\n').filter { it.isNotEmpty() }) // store.finish has been called: the server has them
    private val mine: JSONObject = try { JSONObject(notes["mine"].orEmpty()) } catch (_: JSONException) { JSONObject() } // acknowledged, by token: if one goes, it has been given back

    // ---- what is for sale ------------------------------------------------------------------------------
    fun products(ids: List<String>, r: Answer) {
        if (ids.isEmpty() || ids.size > 200 || !ids.all(Rules::sku)) throw Refusal(Code.BAD, "ids"); val all = ids.distinct()
        wares(all) { found, bad ->
            if (found.isEmpty() && bad != null) return@wares r.no(code(bad), bad.debugMessage)
            val items = JSONArray(); for (d in found.values) offer(d)?.let { items.put(JSONObject().put("id", d.productId).put("price", it.formattedPrice).put("micros", it.priceAmountMicros).put("currency", it.priceCurrencyCode).put("title", d.name)) }
            val there = List(items.length()) { items.getJSONObject(it).getString("id") }; r.ok(JSONObject().put("items", items).put("missing", JSONArray(all - there.toSet())))
        }
    }

    /** Google answers for twenty at a time. Never kept: a price may change while the game is open. */
    private fun wares(ids: List<String>, f: (Map<String, ProductDetails>, BillingResult?) -> Unit) = link({ f(emptyMap(), it) }) {
        val found = HashMap<String, ProductDetails>(); var bad: BillingResult? = null; val parts = ids.chunked(20); var left = parts.size
        for (p in parts) client.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(p.map { QueryProductDetailsParams.Product.newBuilder().setProductId(it).setProductType(BillingClient.ProductType.INAPP).build() }).build()) { result, answer ->
            soon { if (result.responseCode == BillingResponseCode.OK) for (d in answer.productDetailsList) found[d.productId] = d else bad = result; if (--left == 0) f(found, bad) }
        }
    }

    /** The best price for whoever buys now: not a rental, not something that comes later. */
    private fun offer(d: ProductDetails): ProductDetails.OneTimePurchaseOfferDetails? = d.oneTimePurchaseOfferDetailsList.orEmpty().filter { it.rentalDetails == null && it.preorderDetails == null }.minByOrNull { it.priceAmountMicros } ?: d.oneTimePurchaseOfferDetails

    // ---- one purchase ----------------------------------------------------------------------------------
    fun buy(sku: String, account: String, r: Answer) {
        if (!Rules.sku(sku) || !Rules.uuid(account)) throw Refusal(Code.BAD, "id"); if (buy != null) throw Refusal(Code.BUSY); val b = Buy(sku, r); buy = b
        wares(listOf(sku)) { found, bad ->
            if (buy !== b) return@wares; val d = found[sku]; val o = d?.let(::offer)
            if (d == null || o == null) return@wares lose(b, bad?.let(::code) ?: Code.UNAVAILABLE, bad?.debugMessage ?: "$sku is not for sale here"); if (!activity.awake) return@wares lose(b, Code.CANCELLED, "nobody is looking")
            val ware = BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(d).apply { o.offerToken?.let { setOfferToken(it) } }.build()
            b.open = true; val result = client.launchBillingFlow(activity, BillingFlowParams.newBuilder().setProductDetailsParamsList(listOf(ware)).setObfuscatedAccountId(account).build())
            if (result.responseCode != BillingResponseCode.OK) settle(result, null)
        }
    }

    override fun onPurchasesUpdated(result: BillingResult, purchases: MutableList<Purchase>?) = soon { settle(result, purchases) }

    private fun settle(result: BillingResult, list: List<Purchase>?) {
        val b = buy
        when (result.responseCode) {
            BillingResponseCode.OK -> for (p in list.orEmpty()) if (b != null && buy === b && p.sku == b.sku) win(b, p) else tell(p)
            BillingResponseCode.USER_CANCELED -> if (b != null) { buy = null; b.r.ok(JSONObject().put("state", "cancelled")) }
            BillingResponseCode.ITEM_ALREADY_OWNED -> if (b != null) seek(b) { lose(b, Code.UNAVAILABLE, "already his, but not to be found") } // paid before and never closed: the server will say
            else -> if (b != null) lose(b, code(result), result.debugMessage)
        }
    }
    private fun win(b: Buy, p: Purchase) { val state = state(p); val receipt = p.receipt; if (state == null || receipt == null) return lose(b, Code.INTERNAL, "no receipt"); buy = null; told += "$state ${p.purchaseToken}"; b.r.ok(JSONObject().put("state", state).put("tx", p.purchaseToken).put("receipt", receipt)) }
    private fun lose(b: Buy, code: Code, why: String) { if (buy === b) buy = null; b.r.no(code, why) }
    /** Looks among what he has for what he was buying. */
    private fun seek(b: Buy, no: () -> Unit) = owned({ no() }) { list -> if (buy === b) list.firstOrNull { it.sku == b.sku && state(it) != null }?.let { win(b, it) } ?: no() }

    // ---- what has been paid ----------------------------------------------------------------------------
    /** Everything paid and not closed yet. */
    fun owed(r: Answer) = owned({ r.no(code(it), it.debugMessage) }) { list -> r.ok(JSONObject().put("items", JSONArray(list.filter(::due).mapNotNull(::item)))) }
    fun restore(r: Answer) = owned({ r.no(code(it), it.debugMessage) }) { list -> r.ok(JSONObject().put("receipts", JSONArray(list.filter { it.purchaseState == Purchase.PurchaseState.PURCHASED }.mapNotNull { it.receipt }))) }
    /** The server has it: it is not asked for again. Google's own list is changed by the server alone. */
    fun finish(tx: String) { if (tx.isEmpty() || '\n' in tx) throw Refusal(Code.BAD, "tx"); closed += tx; while (closed.size > 100) closed.remove(closed.first()); notes["closed"] = closed.joinToString("\n") }

    /** The game is in front again: what was approved late, bought from the page of the shop, or given back. */
    fun look() {
        buy?.let { b -> if (b.open) later(4000) { if (buy === b && activity.awake) seek(b) { if (buy === b) { buy = null; b.r.ok(JSONObject().put("state", "cancelled")) } } } } // the payment has gone and has said nothing
        owned({}) { list ->
            for (p in list) if (p.sku != buy?.sku && (due(p) || p.purchaseState == Purchase.PurchaseState.PENDING)) tell(p)
            val now = list.filter { it.purchaseState == Purchase.PurchaseState.PURCHASED && it.isAcknowledged }.associate { it.purchaseToken to it.sku }; var new = false
            for (t in mine.keys().asSequence().toList()) if (t !in now) { val sku = mine.optString(t); mine.remove(t); new = true; Rules.receipt(t, sku)?.let { activity.router.tell("store.update", JSONObject().put("state", "refunded").put("tx", t).put("id", sku).put("receipt", it)) } } // only a hint: the server asks Google
            for ((t, sku) in now) if (!mine.has(t)) { mine.put(t, sku); new = true }
            if (new) notes["mine"] = mine.toString()
        }
    }
    private fun tell(p: Purchase) { val state = state(p) ?: return; val d = item(p) ?: return; if (told.add("$state ${p.purchaseToken}")) activity.router.tell("store.update", d.put("state", state)) }

    private fun owned(no: (BillingResult) -> Unit, f: (List<Purchase>) -> Unit) = link(no) { client.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build()) { result, list -> soon { if (result.responseCode == BillingResponseCode.OK) f(list) else no(result) } } }
    private val Purchase.sku get() = productsList.firstOrNull()?.productId.orEmpty()
    private val Purchase.receipt get() = Rules.receipt(purchaseToken, sku)
    private fun due(p: Purchase) = p.purchaseState == Purchase.PurchaseState.PURCHASED && !p.isAcknowledged && p.purchaseToken !in closed
    private fun item(p: Purchase) = p.receipt?.let { JSONObject().put("tx", p.purchaseToken).put("id", p.sku).put("receipt", it) }
    private fun state(p: Purchase) = when (p.purchaseState) { Purchase.PurchaseState.PURCHASED -> "paid"; Purchase.PurchaseState.PENDING -> "pending"; else -> null }

    // ---- the line with the shop ------------------------------------------------------------------------
    /** The first time it opens the line, which from then on comes back by itself. */
    private fun link(no: (BillingResult) -> Unit, f: () -> Unit) {
        if (linked) return f(); waiting += { if (it.responseCode == BillingResponseCode.OK) f() else no(it) }; if (waiting.size > 1) return
        client.startConnection(object : BillingClientStateListener {
            override fun onBillingSetupFinished(result: BillingResult) = soon { linked = result.responseCode == BillingResponseCode.OK; val l = waiting.toList(); waiting.clear(); l.forEach { it(result) } }
            override fun onBillingServiceDisconnected() = Unit
        })
    }
    fun close() { buy = null; client.endConnection() }

    private fun code(r: BillingResult): Code = when (r.responseCode) {
        BillingResponseCode.USER_CANCELED -> Code.CANCELLED
        BillingResponseCode.NETWORK_ERROR, BillingResponseCode.SERVICE_UNAVAILABLE, BillingResponseCode.SERVICE_DISCONNECTED -> Code.OFFLINE
        BillingResponseCode.BILLING_UNAVAILABLE, BillingResponseCode.ITEM_UNAVAILABLE, BillingResponseCode.FEATURE_NOT_SUPPORTED -> Code.UNAVAILABLE
        else -> Code.INTERNAL
    }
}
