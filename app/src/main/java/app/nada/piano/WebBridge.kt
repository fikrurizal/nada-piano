package app.nada.piano

import android.webkit.JavascriptInterface

/** Methods the web app can call as `window.NadaAndroid.*`. */
class WebBridge(private val activity: MainActivity, private val midi: MidiBridge) {
    @JavascriptInterface
    fun setLandscape(on: Boolean) = activity.setPlaying(on)

    @JavascriptInterface
    fun midiAvailable(): Boolean = midi.available

    /** Starts listening to every connected MIDI keyboard; returns their names as JSON. */
    @JavascriptInterface
    fun startMidi(): String = midi.start()
}
