package com.slottycoon.game

import com.slottycoon.game.ui.tr

import android.Manifest
import android.annotation.SuppressLint
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.view.InputDevice
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.WindowManager
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.addCallback
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.viewModels
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.displayCutout
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.lifecycleScope
import androidx.lifecycle.repeatOnLifecycle
import com.slottycoon.game.backup.BackupEffect
import com.slottycoon.game.backup.BackupSheet
import com.slottycoon.game.backup.BackupViewModel
import com.slottycoon.game.bridge.Haptics
import com.slottycoon.game.bridge.NativeBridge
import com.slottycoon.game.data.PhotoSaver
import com.slottycoon.game.ui.NativeScreenHost
import com.slottycoon.game.ui.SlotTycoonTheme
import kotlinx.coroutines.launch
import org.json.JSONObject

class MainActivity : ComponentActivity() {

    private val backup: BackupViewModel by viewModels()
    private lateinit var webView: WebView
    @Volatile private var pageReady = false

    private val exportLauncher = registerForActivityResult(ActivityResultContracts.CreateDocument("application/json")) { uri ->
        uri?.let(backup::writeExport)
    }
    private val importLauncher = registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        uri?.let(backup::readImport)
    }
    private val storagePermission = registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        if (!granted) toast(getString(R.string.photo_permission))
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        val splash = installSplashScreen()
        super.onCreate(savedInstanceState)
        splash.setKeepOnScreenCondition { !pageReady }
        window.decorView.postDelayed({ pageReady = true }, SPLASH_MAX_MS)

        enableEdgeToEdge()
        goImmersive()
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)

        webView = createGameWebView()
        (application as SlotTycoonApp).engine.attach(webView)
        if (savedInstanceState?.let { webView.restoreState(it) } == null) webView.loadUrl(GAME_URL)

        onBackPressedDispatcher.addCallback(this) { handleBack() }
        collectBackupEffects()

        setContent {
            SlotTycoonTheme {
                val state by backup.uiState.collectAsStateWithLifecycle()
                val engine = (application as SlotTycoonApp).engine
                val nativeScreen by engine.screen.collectAsStateWithLifecycle()
                Box(Modifier.fillMaxSize().background(Color(0xFFEDF1F6))) {
                    AndroidView(
                        factory = { webView },
                        modifier = Modifier.fillMaxSize().windowInsetsPadding(WindowInsets.displayCutout),
                    )
                    nativeScreen?.let { NativeScreenHost(it, engine) }
                    if (state.visible) BackupSheet(state, backup)
                }
            }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun createGameWebView(): WebView {
        val app = application as SlotTycoonApp
        val bridge = NativeBridge(
            saves = app.saves,
            haptics = Haptics(this),
            photos = PhotoSaver(this),
            versionName = packageManager.getPackageInfo(packageName, 0).versionName.orEmpty(),
            onOpenBackup = { runOnUiThread { backup.show() } },
            onNeedPhotoPermission = ::ensureLegacyStoragePermission,
            engine = app.engine,
            runOnMain = { runOnUiThread(it) },
            onShareFile = { f, title -> shareClip(f, title) },
            cacheDir = cacheDir,
            onShareText = { t -> runCatching { startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).apply { type = "text/plain"; putExtra(Intent.EXTRA_TEXT, t) }, tr("Retar a un amigo"))) } },
        )
        return WebView(this).apply {
            setBackgroundColor(0xFFEDF1F6.toInt())
            overScrollMode = WebView.OVER_SCROLL_NEVER
            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                mediaPlaybackRequiresUserGesture = false
                // El juego es un único archivo local: se sigue cargando desde file:// para
                // conservar las partidas guardadas por las versiones anteriores de la app.
                @Suppress("DEPRECATION")
                allowFileAccess = true
                setSupportZoom(false)
                builtInZoomControls = false
                textZoom = 100
            }
            addJavascriptInterface(bridge, NativeBridge.JS_NAME)
            webViewClient = object : WebViewClient() {
                override fun onPageFinished(view: WebView, url: String) { pageReady = true }
                override fun shouldOverrideUrlLoading(view: WebView, request: android.webkit.WebResourceRequest) =
                    !request.url.toString().startsWith("file:///android_asset/")
            }
            webChromeClient = WebChromeClient()
        }
    }

    // v6.10: mando Bluetooth con gatillo analógico (gatillo derecho = acelerador; si no tiene, el stick izquierdo hacia arriba).
    // El valor pasa al motor del juego con padThr(); A o R1 = BOXES.
    private var padLast = -1f
    override fun dispatchGenericMotionEvent(ev: MotionEvent): Boolean {
        val src = ev.source
        if ((src and InputDevice.SOURCE_JOYSTICK) == InputDevice.SOURCE_JOYSTICK && ev.action == MotionEvent.ACTION_MOVE && ::webView.isInitialized) {
            val rt = maxOf(ev.getAxisValue(MotionEvent.AXIS_RTRIGGER), ev.getAxisValue(MotionEvent.AXIS_GAS))
            val stick = maxOf(0f, -ev.getAxisValue(MotionEvent.AXIS_Y))
            val v = maxOf(rt, stick).coerceIn(0f, 1f)
            if (kotlin.math.abs(v - padLast) > 0.004f) { padLast = v; webView.evaluateJavascript("window.padThr&&padThr($v)", null) }
            return true
        }
        return super.dispatchGenericMotionEvent(ev)
    }
    override fun dispatchKeyEvent(ev: KeyEvent): Boolean {
        val dev = ev.device
        val pad = dev != null && ((dev.sources and InputDevice.SOURCE_GAMEPAD) == InputDevice.SOURCE_GAMEPAD || (dev.sources and InputDevice.SOURCE_JOYSTICK) == InputDevice.SOURCE_JOYSTICK)
        if (pad && ::webView.isInitialized && (ev.keyCode == KeyEvent.KEYCODE_BUTTON_A || ev.keyCode == KeyEvent.KEYCODE_BUTTON_R1)) {
            if (ev.action == KeyEvent.ACTION_DOWN && ev.repeatCount == 0) webView.evaluateJavascript("window.padButton&&padButton('pit')", null)
            return true
        }
        return super.dispatchKeyEvent(ev)
    }

    private fun shareClip(f: java.io.File, title: String) {
        runCatching {
            val uri = androidx.core.content.FileProvider.getUriForFile(this, "$packageName.files", f)
            val send = Intent(Intent.ACTION_SEND).apply {
                type = if (f.name.endsWith(".mp4")) "video/mp4" else "video/webm"
                putExtra(Intent.EXTRA_STREAM, uri); putExtra(Intent.EXTRA_TEXT, title)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
            startActivity(Intent.createChooser(send, tr("Compartir vídeo")))
        }.onFailure { Toast.makeText(this, tr("No se ha podido compartir el vídeo"), Toast.LENGTH_SHORT).show() }
    }

    private fun handleBack() {
        if (backup.uiState.value.visible) { backup.onDismiss(); return }
        val url = webView.url.orEmpty()
        if (url.endsWith("#home")) finish()
        else webView.evaluateJavascript("window.onAndroidBack&&onAndroidBack()", null)
    }

    private fun collectBackupEffects() {
        lifecycleScope.launch {
            repeatOnLifecycle(Lifecycle.State.STARTED) {
                backup.effects.collect { effect ->
                    when (effect) {
                        is BackupEffect.PickExportTarget -> exportLauncher.launch(effect.suggestedName)
                        BackupEffect.PickImportFile -> importLauncher.launch(arrayOf("application/json", "text/plain", "application/octet-stream"))
                        is BackupEffect.Share -> startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).apply {
                            type = "application/json"
                            putExtra(Intent.EXTRA_STREAM, effect.uri)
                            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                        }, getString(R.string.backup_share)))
                        is BackupEffect.LoadIntoGame -> webView.evaluateJavascript("window.nativeImportSave(" + JSONObject.quote(effect.json) + ")", null)
                        is BackupEffect.Message -> toast(effect.text)
                    }
                }
            }
        }
    }

    /** Android 9 o anterior necesita permiso para escribir en Imágenes. Se llama desde el hilo del puente. */
    private fun ensureLegacyStoragePermission(): Boolean {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) return true
        val granted = ContextCompat.checkSelfPermission(this, Manifest.permission.WRITE_EXTERNAL_STORAGE) == PackageManager.PERMISSION_GRANTED
        if (!granted) runOnUiThread { storagePermission.launch(Manifest.permission.WRITE_EXTERNAL_STORAGE) }
        return granted
    }

    private fun goImmersive() {
        WindowCompat.getInsetsController(window, window.decorView).apply {
            hide(WindowInsetsCompat.Type.systemBars())
            systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        }
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) goImmersive()
    }

    override fun onResume() { super.onResume(); webView.onResume(); webView.resumeTimers() }
    override fun onPause() {
        // v6.13: al salir, la partida pendiente se sube a la nube sola
        runCatching { webView.evaluateJavascript("try{netFlush()}catch(e){}", null) }
        webView.onPause(); webView.pauseTimers(); super.onPause()
    }
    override fun onSaveInstanceState(outState: Bundle) { super.onSaveInstanceState(outState); webView.saveState(outState) }
    override fun onDestroy() {
        if (isFinishing) { (application as SlotTycoonApp).engine.detach(); webView.destroy() }
        super.onDestroy()
    }

    private fun toast(text: String) = Toast.makeText(this, text, Toast.LENGTH_SHORT).show()

    companion object {
        private const val GAME_URL = "file:///android_asset/index.html"
        private const val SPLASH_MAX_MS = 2_500L
    }
}
