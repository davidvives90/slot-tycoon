# El puente JavaScript se llama por reflexión desde el WebView.
-keepclassmembers class com.slottycoon.game.bridge.NativeBridge {
    @android.webkit.JavascriptInterface <methods>;
}
-keepattributes JavascriptInterface
