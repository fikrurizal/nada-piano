#!/usr/bin/env bash
# Installs the debug APK on the emulator, walks through first launch and a lesson, and saves screenshots.
set -u
PKG=app.nada.piano
APK=app/build/outputs/apk/debug/app-debug.apk
OUT=shots
mkdir -p "$OUT"
shot() { sleep "${2:-3}"; adb exec-out screencap -p > "$OUT/$1.png"; echo "captured $1"; }
# Tap the centre of the first on-screen element whose text or description matches.
tap() {
  for i in 1 2 3 4 5; do
    adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1
    adb pull /sdcard/ui.xml /tmp/ui.xml >/dev/null 2>&1
    b=$(python3 - "$1" <<'PY'
import re, sys
xml = open('/tmp/ui.xml', encoding='utf-8', errors='ignore').read()
want = sys.argv[1]
for m in re.finditer(r'<node [^>]*>', xml):
    n = m.group(0)
    t = re.search(r' text="([^"]*)"', n); d = re.search(r'content-desc="([^"]*)"', n)
    if want in ((t.group(1) if t else '') + ' ' + (d.group(1) if d else '')):
        x1, y1, x2, y2 = map(int, re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', n).groups())
        print((x1 + x2) // 2, (y1 + y2) // 2); break
PY
)
    if [ -n "$b" ]; then adb shell input tap $b; echo "tapped '$1' at $b"; return 0; fi
    sleep 2
  done
  echo "could not find '$1'"; return 1
}

adb install -r "$APK"
adb shell settings put global hide_error_dialogs 1
adb shell pm grant $PKG android.permission.RECORD_AUDIO || true
sleep 5
adb logcat -c
adb shell am start -W -n "$PKG/.MainActivity" >/dev/null
adb shell dumpsys package com.google.android.webview | grep -m1 versionName || true
shot 00-welcome 10
tap "Get started"; shot 01-level 3
tap "Next"; shot 02-input 3
tap "No piano yet"; shot 03-home 4
tap "Start first lesson"; shot 04-intro 6
tap "Skip"; shot 05-learn 5
adb shell input keyevent KEYCODE_BACK; shot 06-back-home 4

adb logcat -d -b crash > "$OUT/crash.txt" || true
adb logcat -d | grep -iE "NadaWeb|nada|chromium|console|AndroidRuntime|FATAL" | tail -300 > "$OUT/logcat.txt" || true
echo "crash log lines: $(wc -l < "$OUT/crash.txt")"
