import { createLiveUpdate } from "./liveUpdate";

const manifest = { version: 200, url: "https://x/200.zip", checksum: "c", sessionKey: "a:b", minNativeBuild: 3 };

function setup({ bundles = [], update = manifest, attempted, ...options } = {}) {
  const saved = attempted ? { "byteBite.attemptedUpdate": String(attempted) } : {};
  const updater = {
    list: jest.fn(async () => ({ bundles })),
    set: jest.fn(async () => {}),
    download: jest.fn(async () => {}),
  };
  const liveUpdate = createLiveUpdate({
    updater,
    manifestUrl: "https://site/app-update.json",
    installedVersion: 100,
    nativeBuild: 3,
    fetchImpl: async () => ({ ok: true, json: async () => update }),
    storage: { getItem: (key) => saved[key] ?? null, setItem: (key, value) => (saved[key] = value) },
    ...options,
  });
  return { updater, liveUpdate, saved };
}
const bundle = (version, status = "pending") => ({ id: `id-${version}`, version: String(version), status });

test("downloads a newer version with its signature data", async () => {
  const { updater, liveUpdate } = setup();
  await liveUpdate.downloadLatest();
  expect(updater.download).toHaveBeenCalledWith({
    url: "https://x/200.zip",
    version: "200",
    checksum: "c",
    sessionKey: "a:b",
  });
  expect(updater.set).not.toHaveBeenCalled();
});

test.each([
  ["same version", { update: { ...manifest, version: 100 } }],
  ["older version", { update: { ...manifest, version: 50 } }],
  ["needs a newer APK", { update: { ...manifest, minNativeBuild: 4 } }],
  ["already downloaded", { bundles: [bundle(200)] }],
  ["already failed to open", { attempted: 200 }],
])("does not download: %s", async (_, options) => {
  const { updater, liveUpdate } = setup(options);
  await liveUpdate.downloadLatest();
  expect(updater.download).not.toHaveBeenCalled();
});

test("two checks at once download only once", async () => {
  const { updater, liveUpdate } = setup();
  await Promise.all([liveUpdate.downloadLatest(), liveUpdate.downloadLatest()]);
  expect(updater.download).toHaveBeenCalledTimes(1);
});

test("applies the newest usable bundle and remembers the attempt first", async () => {
  const { updater, liveUpdate, saved } = setup({ bundles: [bundle(150), bundle(200), bundle(300, "error"), bundle(90)] });
  expect(await liveUpdate.applyDownloaded()).toBe(true);
  expect(updater.set).toHaveBeenCalledWith({ id: "id-200" });
  expect(saved["byteBite.attemptedUpdate"]).toBe("200");
});

test("a rolled back update is not applied again, a later one is", async () => {
  const failed = setup({ bundles: [bundle(200)], attempted: 200 });
  expect(await failed.liveUpdate.applyDownloaded()).toBe(false);
  const fixed = setup({ bundles: [bundle(201)], attempted: 200 });
  expect(await fixed.liveUpdate.applyDownloaded()).toBe(true);
});
