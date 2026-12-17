import { File, Paths } from "expo-file-system";
import { Platform } from "react-native";

/**
 * Copies a picked image into the app's document directory so it survives the
 * picker's cache being cleared. Returns the new uri.
 */
export function persistImage(sourceUri: string): string {
  if (Platform.OS === "web") return sourceUri;
  const source = new File(sourceUri);
  const destination = new File(Paths.document, `${Date.now()}-${source.name}`);
  source.copy(destination);
  return destination.uri;
}

export function deleteImage(uri?: string) {
  if (!uri || Platform.OS === "web") return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch (error) {
    console.warn("Could not delete plant image", error);
  }
}
