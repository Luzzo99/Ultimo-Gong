package oath.ring

import android.annotation.SuppressLint
import android.net.Uri
import android.os.Build
import android.util.Log
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.webkit.ConsoleMessage
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import androidx.annotation.RequiresApi
import androidx.webkit.ScriptHandler
import androidx.webkit.WebMessageCompat
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import java.io.ByteArrayInputStream
import java.io.IOException
import java.io.InputStream

/** The window of the game: a web view that shows only what is inside the app. Nothing of the page is loaded from the network. */
internal class Page(private val activity: MainActivity) {
    var view: WebView? = null; private set
    private var start: ScriptHandler? = null
    @Volatile private var script = "" // read by the thread that serves the files
    private val before by lazy { WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT) } // the web view can run a script before the page
    private val files = WebViewAssetLoader.Builder().addPathHandler("/") { serve(it) }.build()

    /** Whether this phone can show the game: not without a web view, and not with one that is too old for its pages. */
    fun able(): Boolean = try { Rules.chromium(WebSettings.getDefaultUserAgent(activity)) >= Rules.CHROMIUM && WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER) } catch (e: Throwable) { Log.w(TAG, "no web view", e); false }

    /** Puts the game on the screen, with the newest save already in its place. False: the web view has gone, or is being changed right now. */
    @SuppressLint("SetJavaScriptEnabled")
    fun open(): Boolean {
        close(); val v = try { WebView(activity) } catch (e: Throwable) { Log.w(TAG, "no web view", e); return false }
        v.setBackgroundColor(activity.getColor(R.color.ink)); v.overScrollMode = View.OVER_SCROLL_NEVER; v.isVerticalScrollBarEnabled = false; v.isHorizontalScrollBarEnabled = false // no white flash before the first frame
        v.settings.apply {
            javaScriptEnabled = true; domStorageEnabled = true; mediaPlaybackRequiresUserGesture = false; useWideViewPort = true; textZoom = 100; setSupportZoom(false)
            allowFileAccess = false; allowContentAccess = false; mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW; setGeolocationEnabled(false)
        }
        if (Build.VERSION.SDK_INT >= 26) v.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, true)
        v.webViewClient = Client(); v.webChromeClient = Chrome()
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) WebViewCompat.addWebMessageListener(v, "oathNative", setOf(ORIGIN)) { from, message, _, main, reply ->
            if (main && from === view && message.type == WebMessageCompat.TYPE_STRING) activity.router.take(message.data) { reply.postMessage(it) }
        }
        view = v; renew(); activity.root.addView(v, 0, FrameLayout.LayoutParams(MATCH_PARENT, MATCH_PARENT)); v.requestFocus(); v.loadUrl(START); return true
    }

    /** What the next start of the page will find: it may start again whenever it likes, and must never find an old career. */
    fun renew() {
        script = Host.script(activity.about()); val v = view ?: return
        if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) { start?.remove(); start = WebViewCompat.addDocumentStartJavaScript(v, script, setOf(ORIGIN)) }
    }

    fun again() { renew(); view?.loadUrl(START) }

    fun close() { val v = view ?: return; view = null; start = null; activity.router.leave(); activity.root.removeView(v); v.destroy() }

    /** A file of the game, or a 404: never nothing, or the web view would go and look for it on the network. */
    private fun serve(path: String): WebResourceResponse {
        val p = Host.file(path); val body = try { p?.let { activity.assets.open("web/$it") } } catch (_: IOException) { null } ?: return answer("text/plain", 404, "Not Found", ByteArrayInputStream(ByteArray(0)))
        val kind = Host.kind(p.orEmpty()); return answer(kind, 200, "OK", if (p == "index.html" && !before) body.use { ByteArrayInputStream(Host.into(it.readBytes().decodeToString(), script).toByteArray()) } else body)
    }
    private fun answer(kind: String, status: Int, word: String, body: InputStream) = WebResourceResponse(kind, if (Host.isText(kind)) "utf-8" else null, status, word, mapOf("Cache-Control" to "no-store"), body)
    private fun ours(u: Uri) = u.scheme == "https" && u.host == HOST && u.port == -1

    private inner class Client : WebViewClient() {
        /** Runs on a thread of its own. A new page is on its way before it can say anything: what happens from here on waits for it. */
        override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? { if (request.isForMainFrame) soon { if (view === this@Page.view) activity.leaving() }; return files.shouldInterceptRequest(request.url) }

        /** The game never goes anywhere else. What somebody has touched on purpose is opened outside. */
        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean { if (ours(request.url)) return false; if (request.isForMainFrame && request.hasGesture()) activity.outside.url(request.url.toString()); return true }

        /** The system stops the page when it needs the memory, or the page has fallen: start again from the save. Without this the whole app would be closed. */
        @RequiresApi(26) override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean { Log.w(TAG, "the page has gone, crash: ${detail.didCrash()}"); if (view === this@Page.view) { close(); activity.fallen() } else view.destroy(); return true }
    }

    private class Chrome : WebChromeClient() {
        override fun onConsoleMessage(m: ConsoleMessage): Boolean { if (BuildConfig.DEBUG || m.messageLevel() == ConsoleMessage.MessageLevel.ERROR) Log.i(TAG, "${m.message()} (${m.sourceId().substringAfterLast('/')}:${m.lineNumber()})"); return true }
    }

    companion object { const val HOST = WebViewAssetLoader.DEFAULT_DOMAIN; const val ORIGIN = "https://$HOST"; const val START = "$ORIGIN/index.html" }
}
