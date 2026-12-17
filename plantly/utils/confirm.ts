import { Alert, Platform } from "react-native";

/** Cross-platform destructive confirmation. Alert buttons do nothing on web. */
export function confirmDestructive(
  title: string,
  message: string,
  onConfirm: () => void,
) {
  if (Platform.OS === "web") {
    if (window.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: "Delete", onPress: onConfirm, style: "destructive" },
    { text: "Cancel", style: "cancel" },
  ]);
}

export function showError(title: string, message: string) {
  if (Platform.OS === "web") {
    window.alert(`${title}\n\n${message}`);
    return;
  }
  Alert.alert(title, message);
}
