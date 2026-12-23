import { App as NativeApp } from "@capacitor/app";
import { CapacitorUpdater } from "@capgo/capacitor-updater";
import { SITE_URL } from "../data/useReviews";
import { createLiveUpdate } from "./liveUpdate";

const MANIFEST_URL = process.env.REACT_APP_UPDATE_MANIFEST || `${SITE_URL}/app-update.json`;
const INSTALLED_VERSION = Number(process.env.REACT_APP_WEB_VERSION);
const LONG_ABSENCE_MS = 10 * 60 * 1000;

// Call once the app has rendered: without notifyAppReady the plugin rolls back to the previous version.
export async function startLiveUpdate() {
  await CapacitorUpdater.notifyAppReady();
  if (!INSTALLED_VERSION) return;

  const { build } = await NativeApp.getInfo();
  const liveUpdate = createLiveUpdate({
    updater: CapacitorUpdater,
    manifestUrl: MANIFEST_URL,
    installedVersion: INSTALLED_VERSION,
    nativeBuild: Number(build),
    fetchImpl: (...args) => fetch(...args),
    storage: localStorage,
  });

  if (await liveUpdate.applyDownloaded()) return;

  let hiddenAt = 0;
  document.addEventListener("visibilitychange", async () => {
    if (document.hidden) {
      hiddenAt = Date.now();
      return;
    }
    try {
      // The camera and the fingerprint prompt also hide the app, and switching reloads the page.
      const adminOpen = window.history.state?.adminPanel;
      const longAbsence = Date.now() - hiddenAt > LONG_ABSENCE_MS;
      if (!adminOpen && longAbsence && (await liveUpdate.applyDownloaded())) return;
      await liveUpdate.downloadLatest();
    } catch {
      // Offline or a refused bundle: the installed version keeps working.
    }
  });
  await liveUpdate.downloadLatest();
}
