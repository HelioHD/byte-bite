// node scripts/buildApp.mjs apk            -> APK with the current code
// node scripts/buildApp.mjs web [baseUrl]  -> signed update for APKs already installed
import { execSync } from "node:child_process";
import { constants, createCipheriv, createHash, createPrivateKey, createPublicKey, privateEncrypt, randomBytes } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, relative } from "node:path";
import { zipSync } from "fflate";

// Raise this to the APK's versionCode whenever the web code starts to need something native that older APKs lack.
const MIN_NATIVE_BUILD = 3;
const KEY_PATH = process.env.BYTE_BITE_UPDATE_KEY || join(homedir(), ".byte-bite", "update-key.pem");
const MANIFEST_NAME = "app-update.json";

const [target, baseUrlArg] = process.argv.slice(2);
const version = Math.floor(Date.now() / 1000);
const run = (command, options = {}) => execSync(command, { stdio: "inherit", ...options });

function readBuild() {
  return Object.fromEntries(
    readdirSync("build", { recursive: true, withFileTypes: true })
      .filter((item) => item.isFile() && !item.name.endsWith(".map") && item.name !== MANIFEST_NAME)
      .map((item) => {
        const path = join(item.parentPath, item.name);
        return [relative("build", path).replaceAll("\\", "/"), new Uint8Array(readFileSync(path))];
      })
  );
}

// Format expected by @capgo/capacitor-updater: AES key and SHA-256 both wrapped by the RSA private key,
// so the app's public key only accepts what this key produced.
function signBundle(zip, privateKey) {
  const wrap = (data) => privateEncrypt({ key: privateKey, padding: constants.RSA_PKCS1_PADDING }, data);
  const aesKey = randomBytes(16);
  const iv = randomBytes(16);
  const cipher = createCipheriv("aes-128-cbc", aesKey, iv);
  return {
    encrypted: Buffer.concat([cipher.update(zip), cipher.final()]),
    checksum: wrap(createHash("sha256").update(zip).digest()).toString("hex"),
    sessionKey: `${iv.toString("base64")}:${wrap(aesKey).toString("base64")}`,
  };
}

function assertKeyMatchesApp(privateKey) {
  const { plugins } = JSON.parse(readFileSync("capacitor.config.json", "utf8"));
  const publicPem = createPublicKey(privateKey).export({ type: "pkcs1", format: "pem" });
  if (publicPem.trim() !== plugins.CapacitorUpdater.publicKey.trim()) {
    throw new Error(`${KEY_PATH} is not the pair of the publicKey in capacitor.config.json; installed apps would refuse it.`);
  }
}

function buildSite() {
  run("npm run build", { env: { ...process.env, REACT_APP_WEB_VERSION: String(version) } });
}

if (target === "apk") {
  buildSite();
  run("npx cap sync android");
  run(process.platform === "win32" ? ".\\gradlew.bat assembleDebug" : "./gradlew assembleDebug", { cwd: "android" });
} else if (target === "web") {
  const privateKey = createPrivateKey(readFileSync(KEY_PATH));
  assertKeyMatchesApp(privateKey);
  buildSite();
  const { encrypted, checksum, sessionKey } = signBundle(zipSync(readBuild()), privateKey);
  const fileName = `web-${version}.zip`;
  const baseUrl = baseUrlArg || `https://github.com/HelioHD/byte-bite/releases/download/web-${version}`;
  const update = { version, url: `${baseUrl}/${fileName}`, checksum, sessionKey, minNativeBuild: MIN_NATIVE_BUILD };
  mkdirSync("dist", { recursive: true });
  writeFileSync(join("dist", fileName), encrypted);
  writeFileSync(join("public", MANIFEST_NAME), `${JSON.stringify(update, null, 2)}\n`);
  console.log(`dist/${fileName}: ${(encrypted.length / 1e6).toFixed(1)} MB`);
  console.log(`1. gh release create web-${version} dist/${fileName} --latest=false --title "App web ${version}" --notes "Signed app update"`);
  console.log(`2. commit public/${MANIFEST_NAME} and push`);
} else {
  throw new Error("Usage: node scripts/buildApp.mjs apk|web");
}
