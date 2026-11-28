export async function requestCameraPermissionsAsync() {
  return { granted: false };
}

export async function requestMediaLibraryPermissionsAsync() {
  return { granted: false };
}

export async function launchCameraAsync() {
  return { canceled: true, assets: [] };
}

export async function launchImageLibraryAsync() {
  return { canceled: true, assets: [] };
}
