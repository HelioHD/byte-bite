# Byte & Bite

**English** · [Português](README-pt-BR.md)

Restaurant, bar and café reviews from Brasília, by [@reviews_do_helio](https://instagram.com/reviews_do_helio).
One codebase, two targets: the website and an Android app.

- **Map** with clustered pins (Leaflet + MapLibre vector tiles from OpenFreeMap).
- **List** with category filters, plus a "want to go" list.
- **Search** by name, type, neighborhood or description, ignoring accents; it filters both lists and the map.
- **CLOSED tag** (`"closed": true` in the data) for places that shut down: the review stays, the pin turns gray.
- **Each review** opens Google Maps or Waze.

All data lives in [`src/data/reviews.json`](src/data/reviews.json); photos are in `public/images`.

## Running the site

```bash
npm install
npm start          # dev server
npm run build      # production build in build/
```

## Look

The look follows the Byte & Bite design system: three colours (`#0420BF`, `#031CA6`, `#F2E7DC`) in flat fields, no
shadows. Colours, fonts and radii are variables in `src/index.css`; components in `src/App.css` use only those.

- **Bite** is what makes you hungry: headings in Bagel Fat One, photos, round shapes.
- **Byte** is data: ratings and counts in Jersey 15, the checker strip, the pixel-stepped bite taken out of cards.
  Jersey 15 was picked because its 5 cannot be mistaken for an 8.
- The fonts (OFL licence, from Google Fonts) live in `src/fonts`, so the app shows the right letters offline too.

## Android app

The app is the same React build wrapped by [Capacitor 7](https://capacitorjs.com/). Reviews and photos ship
inside the APK, so the list and the reviews work offline; only the map tiles need internet. On start the app
also fetches `/reviews.json` from the site (copied into the build by `postbuild`), so reviews posted after the
APK was built show up without reinstalling. Their photos load from the site.

```bash
npm run app:apk    # needs JDK 21 (Android Studio's jbr works)
# APK: android/app/build/outputs/apk/debug/app-debug.apk
```

The icon and splash come from `assets/` (the pixel "&" of the logo on the brand blue), generated with
`npx capacitor-assets generate --android`.

## Updating installed apps

New or edited reviews reach the app on their own. Screen and code changes do too: the app downloads a signed
bundle in the background and switches to it the next time it opens, or on return after 10 minutes away, never
with the admin screen open. A new APK is only needed for native changes (plugin, permission, icon).

```bash
npm run app:web    # builds, signs, writes dist/web-<version>.zip and public/app-update.json
```

The script then prints the two publishing steps: upload the zip to a GitHub Release, and push `app-update.json`.
Pushing site code alone does not change the app.

- The app only opens bundles signed with the private key in `~/.byte-bite/update-key.pem`, which stays out of the
  repository. Someone who takes over the site or the repo cannot push code to phones. **Back the key up**: without
  it, a new APK is the only way to update.
- If a new version fails to start within 30 seconds, the app goes back to the previous one and does not retry it.
- When the web code starts to need something native, raise `MIN_NATIVE_BUILD` in `scripts/buildApp.mjs` so that
  older APKs skip that update.
- The version number in `app-update.json` is not signed: whoever controls the site could offer an old signed bundle
  again, but not one of their own.
- Uses [`@capgo/capacitor-updater`](https://github.com/Cap-go/capacitor-updater) without the Capgo service;
  statistics are turned off.

## Posting reviews from the app

Only the Android app can post, and only on a phone that already holds a token: there the header shows
**+ Postar review**. Anyone else who installs the APK never sees it. The first setup opens by **tapping the logo
7 times** within 3 seconds. There is no server: the app commits straight to this repository through the GitHub
API, and Vercel rebuilds the site on the push.

1. Create a **fine-grained token** at github.com → Settings → Developer settings → Personal access tokens.
   Repository access: **only `byte-bite`**. Permissions: **Contents → Read and write**, nothing else.
2. Tap the logo 7 times and paste the token, once. It is stored with
   [`@capgo/capacitor-native-biometric`](https://github.com/Cap-go/capacitor-native-biometric), encrypted by an
   Android Keystore key, and the app asks for the fingerprint (or the screen lock) before saving or using it.
3. Fill in the form: a new place, or one from the "want to go" list. The app takes the photo (camera or
   gallery) and the GPS position.
4. **Publish** makes one commit with the photo in `public/images/restaurants/` and the updated
   `src/data/reviews.json`. If the branch moved in between, it retries once on top of the new head.

To change a published review, use **Edit review** in the review itself or in the admin screen. Every field can
change, the photo is optional, and the checkbox at the top turns the CLOSED tag on or off.

What the app does with the data:

- The photo is re-encoded to JPEG, 1280 px on the long side, which also **drops the EXIF** (camera GPS included).
- Each photo gets a new file name (`<id>-<time>.jpg`), so an old copy inside the APK or in a cache never hides it.
- A new review goes to the end of the list; a reviewed "want to go" place keeps its id and links and also moves
  to the end. Google Maps and Waze links are built from the name and the GPS.
- An edited review keeps its id and its place in the list. Its map links are only rebuilt when the location
  changes, or when a link was built from a name or neighborhood that changed.
- The form is saved on the phone while you type, so a closed app or a failed publish keeps the draft.
- Capacitor's bridge logging is off (`loggingBehavior: "none"`). In debug builds it prints every plugin call
  with its arguments to logcat, and that would include the token.

Limits, stated plainly:

- The fingerprint check is done by the app; the Keystore key itself does not require it. Someone with the
  unlocked phone and a rooted device could read the token. The token can only write to this one repository.
- The app cannot tell, when the token is saved, whether it has write access: a token without it is only
  rejected on the first publish, with a message saying which permission is missing.
- Right after publishing, the site takes about 2 minutes to rebuild. Reopening the app in that window shows the
  old list until the deploy finishes.

Tests: `CI=true npm test` covers the draft rules and the commit sequence against a fake GitHub API.

### Why these choices

| Decision | Choice | Rejected | Reason |
|---|---|---|---|
| App shell | **Capacitor** | React Native, PWA only | reuses the site as-is; a real APK that installs and runs offline |
| Capacitor version | **7** | 9 | 9 requires Node 24; 7 builds on the current toolchain |
| Edge-to-edge | **`adjustMarginsForEdgeToEdge: force`** + blue window background | CSS safe-area insets | Android 15+ draws the app under the status bar; the WebView does not report the insets reliably |
| Posting reviews | **app commits to the repo via the GitHub API** | own API + database (`byte-bite-api`) | no server to host or pay for; git keeps the history of every review |
| Token | **fine-grained token, one repo, Contents only** | GitHub App with device flow | one-time setup; the token can touch nothing else |
| Commit | **Git Data API, one commit for photo + JSON** | Contents API, one commit per file | the site never deploys a review without its photo |
| Map on touch screens | **two fingers to move**, one finger scrolls the page | always draggable | a full-width map trapped the page scroll on phones |
