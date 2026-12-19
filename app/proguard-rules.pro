# The web app calls these through the JavaScript bridge.
-keepclassmembers class app.nada.piano.WebBridge {
    @android.webkit.JavascriptInterface <methods>;
}
