import { NativeBiometric } from "@capgo/capacitor-native-biometric";

const SERVER = "github.com/HelioHD/byte-bite";

export async function hasToken() {
  try {
    const { isSaved } = await NativeBiometric.isCredentialsSaved({ server: SERVER });
    return isSaved;
  } catch {
    return false;
  }
}

async function unlock(reason) {
  // A focused field leaves the keyboard marked as open behind the system prompt, and it then swallows Back.
  document.activeElement?.blur?.();
  const { isAvailable } = await NativeBiometric.isAvailable({ useFallback: true });
  if (!isAvailable) {
    throw new Error("Configura uma digital ou um bloqueio de tela no celular primeiro.");
  }
  try {
    await NativeBiometric.verifyIdentity({
      title: "Byte & Bite",
      reason,
      useFallback: true,
      maxAttempts: 3,
    });
  } catch {
    throw new Error("Desbloqueio cancelado.");
  }
}

export async function saveToken(token) {
  await unlock("Confirma pra guardar o token do GitHub");
  await NativeBiometric.setCredentials({ server: SERVER, username: "github", password: token });
}

export async function readToken() {
  await unlock("Confirma pra publicar o review");
  const { password } = await NativeBiometric.getCredentials({ server: SERVER });
  return password;
}

export async function forgetToken() {
  await NativeBiometric.deleteCredentials({ server: SERVER });
}
