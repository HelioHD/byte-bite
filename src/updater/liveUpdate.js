const ATTEMPTED_KEY = "byteBite.attemptedUpdate";

// `installedVersion` is baked in by the build, so the app always knows what it is really running.
export function createLiveUpdate({ updater, manifestUrl, installedVersion, nativeBuild, fetchImpl, storage }) {
  let running = null;

  // Written before switching: if the app is still on an older version afterwards, that update failed to
  // open and was rolled back, so it is never tried again.
  const alreadyFailed = (version) => Number(storage.getItem(ATTEMPTED_KEY)) === version;
  const isWanted = (version) => version > installedVersion && !alreadyFailed(version);

  async function newestDownloaded() {
    const { bundles } = await updater.list();
    return bundles
      .filter((bundle) => ["pending", "success"].includes(bundle.status) && isWanted(Number(bundle.version)))
      .sort((a, b) => Number(b.version) - Number(a.version))[0];
  }

  async function applyDownloaded() {
    const bundle = await newestDownloaded();
    if (!bundle) return false;
    storage.setItem(ATTEMPTED_KEY, bundle.version);
    await updater.set({ id: bundle.id });
    return true;
  }

  async function download() {
    const response = await fetchImpl(manifestUrl, { cache: "no-store" });
    if (!response.ok) return;
    const update = await response.json();
    if (!isWanted(update.version) || update.minNativeBuild > nativeBuild) return;
    const ready = await newestDownloaded();
    if (ready && Number(ready.version) >= update.version) return;
    await updater.download({
      url: update.url,
      version: String(update.version),
      checksum: update.checksum,
      sessionKey: update.sessionKey,
    });
  }

  function downloadLatest() {
    if (!running) {
      running = download().finally(() => {
        running = null;
      });
    }
    return running;
  }

  return { applyDownloaded, downloadLatest };
}
