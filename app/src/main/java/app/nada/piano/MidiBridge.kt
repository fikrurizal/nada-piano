package app.nada.piano

import android.content.Context
import android.content.pm.PackageManager
import android.media.midi.MidiDevice
import android.media.midi.MidiDeviceInfo
import android.media.midi.MidiManager
import android.media.midi.MidiOutputPort
import android.media.midi.MidiReceiver
import android.os.Handler
import android.os.Looper
import org.json.JSONArray
import org.json.JSONObject

/**
 * Android WebView has no Web MIDI, so USB and Bluetooth MIDI keyboards are read here with
 * android.media.midi and forwarded to the web app as `window.__nadaMidi(status, data1, data2)`.
 */
class MidiBridge(context: Context, private val send: (String) -> Unit) {
    private val manager: MidiManager? =
        if (context.packageManager.hasSystemFeature(PackageManager.FEATURE_MIDI)) context.getSystemService(MidiManager::class.java) else null
    private val handler = Handler(Looper.getMainLooper())
    private val devices = mutableListOf<MidiDevice>()
    private val ports = mutableListOf<MidiOutputPort>()
    private val opened = mutableSetOf<Int>()
    private var started = false

    val available: Boolean get() = manager != null

    private val receiver = object : MidiReceiver() {
        override fun onSend(msg: ByteArray, offset: Int, count: Int, timestamp: Long) {
            var i = offset
            val end = offset + count
            while (i < end) {
                val status = msg[i].toInt() and 0xFF
                val type = status and 0xF0
                if (status >= 0x80 && (type == 0x80 || type == 0x90 || type == 0xB0) && i + 2 < end) {
                    val d1 = msg[i + 1].toInt() and 0x7F
                    val d2 = msg[i + 2].toInt() and 0x7F
                    send("window.__nadaMidi&&window.__nadaMidi($status,$d1,$d2)")
                    i += 3
                } else {
                    i++
                }
            }
        }
    }

    private fun names(): String {
        val a = JSONArray()
        manager?.devices?.filter { it.outputPortCount > 0 }?.forEach {
            a.put(it.properties.getString(MidiDeviceInfo.PROPERTY_NAME) ?: "MIDI keyboard")
        }
        return a.toString()
    }

    @Suppress("DEPRECATION")
    fun start(): String {
        val m = manager ?: return "[]"
        if (!started) {
            started = true
            m.devices.forEach { open(it) }
            m.registerDeviceCallback(object : MidiManager.DeviceCallback() {
                override fun onDeviceAdded(device: MidiDeviceInfo) {
                    open(device)
                    send("window.__nadaMidiDevices&&window.__nadaMidiDevices(${JSONObject.quote(names())})")
                }

                override fun onDeviceRemoved(device: MidiDeviceInfo) {
                    opened.remove(device.id)
                    send("window.__nadaMidiDevices&&window.__nadaMidiDevices(${JSONObject.quote(names())})")
                }
            }, handler)
        }
        return names()
    }

    private fun open(info: MidiDeviceInfo) {
        if (info.outputPortCount == 0 || !opened.add(info.id)) return
        manager?.openDevice(info, { device ->
            if (device == null) return@openDevice
            devices += device
            for (p in 0 until info.outputPortCount) {
                device.openOutputPort(p)?.let {
                    it.connect(receiver)
                    ports += it
                }
            }
        }, handler)
    }

    fun close() {
        ports.forEach { runCatching { it.close() } }
        devices.forEach { runCatching { it.close() } }
    }
}
