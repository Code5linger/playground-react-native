import { ErrorBoundary as ExpoErrorBoundary, Stack } from "expo-router";
import { hideAsync, preventAutoHideAsync } from "expo-splash-screen";
import { useEffect } from "react";
import { Platform } from "react-native";
import * as QuickActions from "expo-quick-actions";
import { useFonts, Caveat_400Regular } from "@expo-google-fonts/caveat";
import { useStoresHydrated } from "@/hooks/useStoresHydrated";
import { configureNotifications } from "@/utils/notifications";
import { usePlantStore } from "@/store/plantsStore";
import { initSentry, Sentry } from "@/utils/sentry";

initSentry();
preventAutoHideAsync();
configureNotifications();

/** Reports errors thrown while rendering a screen, then shows Expo Router's retry screen. */
export const ErrorBoundary =
  Sentry.wrapExpoRouterErrorBoundary(ExpoErrorBoundary);

function Layout() {
  const hydrated = useStoresHydrated();
  const [fontsLoaded, fontError] = useFonts({ Caveat_400Regular });
  const ready = hydrated && (fontsLoaded || !!fontError);

  useEffect(() => {
    QuickActions.setItems([
      {
        title: "Add a plant",
        icon: Platform.OS === "ios" ? "symbol:leaf" : "leaf",
        id: "0",
        params: { href: "/new" },
      },
    ]);
  }, []);

  // Reminders can be lost (app restored or reinstalled, OS limits, missed
  // updates), so check them against the saved plants on every launch.
  useEffect(() => {
    if (hydrated) usePlantStore.getState().syncReminders();
  }, [hydrated]);

  useEffect(() => {
    if (ready) hideAsync();
  }, [ready]);

  // Keep the splash screen up until saved data has loaded, so returning
  // users never see a flash of onboarding.
  if (!ready) return null;

  return (
    <Stack>
      <Stack.Screen
        name="(tabs)"
        options={{ headerShown: false, animation: "fade" }}
      />
      <Stack.Screen
        name="onboarding"
        options={{
          // Not a modal: onboarding is often the first screen in the stack,
          // and a modal can't be the first screen.
          headerShown: false,
          animation: "fade",
        }}
      />
      <Stack.Screen
        name="new"
        options={{
          presentation: "modal",
          title: "New plant",
        }}
      />
    </Stack>
  );
}

export default Sentry.wrap(Layout);
