// Bridges to the Android app shell, when the web app runs inside it.
interface NadaAndroid {
  setLandscape(on: boolean): void
}
const bridge = (window as unknown as { NadaAndroid?: NadaAndroid }).NadaAndroid

export const inAndroidApp = () => !!bridge

/** Turn the screen sideways while playing (Android app, or browsers that allow it). */
export function setLandscape(on: boolean) {
  if (bridge) {
    bridge.setLandscape(on)
    return
  }
  const o = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }
  if (on && o?.lock && document.fullscreenElement) o.lock('landscape').catch(() => {})
}
