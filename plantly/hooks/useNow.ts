import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";

/**
 * The current time, refreshed whenever the screen gains focus or the app
 * returns to the foreground, so "overdue" labels don't go stale overnight.
 */
export function useNow() {
  const [now, setNow] = useState(() => Date.now());

  useFocusEffect(useCallback(() => setNow(Date.now()), []));

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") setNow(Date.now());
    });
    return () => subscription.remove();
  }, []);

  return now;
}
