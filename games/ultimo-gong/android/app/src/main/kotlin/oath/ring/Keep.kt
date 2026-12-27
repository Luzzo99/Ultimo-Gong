package oath.ring

import android.content.Context
import android.util.Log
import com.google.android.gms.auth.blockstore.Blockstore
import com.google.android.gms.auth.blockstore.DeleteBytesRequest
import com.google.android.gms.auth.blockstore.RetrieveBytesRequest
import com.google.android.gms.auth.blockstore.StoreBytesData

/**
 * The key of the account, the receipts and the video not yet paid. They stay in a file that no copy of the phone takes away, and in Block Store, the safe of Google that gives
 * them back on a new phone or after the app has been put on again. On this phone the file is the one that counts: Block Store is asked only when there is none.
 */
internal class Keep(private val context: Context, private val notes: Notes) {
    private val safe by lazy { Blockstore.getClient(context) }
    private var cloud = false // the copy of the phone is locked with its own code: only then may the key go into it

    fun all(): Map<String, String> = KEYS.mapNotNull { k -> notes[k]?.let { k to it } }.toMap()

    /** Calls f when what there was has been read. A new phone waits for Block Store, but never for long. late: the key of the account has come when the page was already there, and it has to start again to know it. */
    fun ready(late: () -> Unit, f: () -> Unit) {
        attempt { safe.isEndToEndEncryptionAvailable.addOnSuccessListener { cloud = it == true; if (cloud) for ((k, v) in all()) store(k, v) } } // the lock of the phone may be younger than the account
        if (notes.old) return f(); var said = false; val go = { if (!said) { said = true; f() } }
        val asked = attempt { safe.retrieveBytes(RetrieveBytesRequest.Builder().setKeys(KEYS.map(::name)).build())
            .addOnSuccessListener { r ->
                val none = notes["token"] == null; for (k in KEYS) if (notes[k] == null) r.blockstoreDataMap[name(k)]?.bytes?.let { notes[k] = it.decodeToString() }
                notes.flush(); if (said && none && notes["token"] != null) late() else go()
            }
            .addOnFailureListener { Log.w(TAG, "Block Store: $it"); go() } }
        if (asked) later(5000, go) else go()
    }

    fun put(k: String, v: String?) { notes[k] = v; store(k, v) }
    private fun store(k: String, v: String?) {
        val b = v?.toByteArray()
        attempt { if (b != null && b.size <= MOST) safe.storeBytes(StoreBytesData.Builder().setKey(name(k)).setBytes(b).setShouldBackupToCloud(cloud).build()) else safe.deleteBytes(DeleteBytesRequest.Builder().setKeys(listOf(name(k))).build()) } // too long for the safe: better nothing than an old one
    }

    /** A phone without the services of Google has only the file. */
    private fun attempt(f: () -> Unit): Boolean = try { f(); true } catch (e: Exception) { Log.w(TAG, "Block Store: $e"); false }
    private fun name(k: String) = "oath.$k"

    companion object { val KEYS = listOf("token", "receipts", "owed"); private const val MOST = 4096 }
}
