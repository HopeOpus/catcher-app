import AsyncStorage from "@react-native-async-storage/async-storage";

const APP_INSTALL_ID_STORAGE_KEY = "catcher.installId";

function createInstallId() {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }

  return `install_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 10)}`;
}

export async function getOrCreateInstallId() {
  const existing = await AsyncStorage.getItem(APP_INSTALL_ID_STORAGE_KEY);

  if (existing && existing.trim().length > 0) {
    return existing.trim();
  }

  const generated = createInstallId();
  await AsyncStorage.setItem(APP_INSTALL_ID_STORAGE_KEY, generated);
  return generated;
}
