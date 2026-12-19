# Nada · learn piano

An ad-free piano-learning app in the style of guided piano courses: lessons that wait for the right
note, play-along in time with a backing band, a song library you can practise part by part and hand
by hand, and feedback from a real piano through the microphone, a MIDI keyboard, or on-screen keys.

- **Web app (iPhone, iPad, any browser):** https://fikrurizal.github.io/nada-piano/ — in Safari tap
  Share → Add to Home Screen to install it.
- **Android:** download the APK from the [latest release](https://github.com/fikrurizal/nada-piano/releases/tag/latest).

## Layout

- `web/` — the app itself (Preact + TypeScript + Web Audio). `npm test` runs the engine tests,
  `npm run build` builds `web/dist`.
- `app/` — the Android shell: a WebView that serves `web/dist` from the APK, with microphone
  permission and Android MIDI bridged to the web app.
- `.github/workflows/build.yml` — tests, builds the web app, deploys GitHub Pages, builds and
  publishes the APK, and takes emulator screenshots (branch `ci-screenshots`).

## Credits

Piano samples: Salamander Grand Piano V3 by Alexander Holm (CC BY 3.0). Music font: Bravura
(SIL OFL). UI font: Nunito (SIL OFL). All songs are traditional or classical public-domain works.
