# Byte & Bite

**English** · [Português](README-pt-BR.md)

Restaurant, bar and café reviews from Brasília, by [@reviews_do_helio](https://instagram.com/reviews_do_helio).
One codebase, two targets: the website and an Android app.

- **Map** with clustered pins (Leaflet + MapLibre vector tiles from OpenFreeMap).
- **List** with category filters, plus a "want to go" list.
- **Each review** opens Google Maps or Waze.

All data lives in [`src/data/reviews.json`](src/data/reviews.json); photos are in `public/images`.

## Running the site

```bash
npm install
npm start          # dev server
npm run build      # production build in build/
```

## Android app

The app is the same React build wrapped by [Capacitor 7](https://capacitorjs.com/). Reviews and photos ship
inside the APK, so the list and the reviews work offline; only the map tiles need internet.

```bash
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug    # needs JDK 21 (Android Studio's jbr works)
# APK: android/app/build/outputs/apk/debug/app-debug.apk
```

The icon and splash come from `assets/` (the pixel "&" of the logo on the brand blue), generated with
`npx capacitor-assets generate --android`.

### Why these choices

| Decision | Choice | Rejected | Reason |
|---|---|---|---|
| App shell | **Capacitor** | React Native, PWA only | reuses the site as-is; a real APK that installs and runs offline |
| Capacitor version | **7** | 9 | 9 requires Node 24; 7 builds on the current toolchain |
| Edge-to-edge | **`adjustMarginsForEdgeToEdge: force`** + blue window background | CSS safe-area insets | Android 15+ draws the app under the status bar; the WebView does not report the insets reliably |
| Map on touch screens | **two fingers to move**, one finger scrolls the page | always draggable | a full-width map trapped the page scroll on phones |
