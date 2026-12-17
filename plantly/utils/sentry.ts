import * as Sentry from "@sentry/react-native";

const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;

/**
 * Starts crash reporting. Does nothing unless EXPO_PUBLIC_SENTRY_DSN is set,
 * so local development and forks without a Sentry project work unchanged.
 */
export function initSentry() {
  Sentry.init({
    dsn,
    enabled: !!dsn,
    environment: __DEV__ ? "development" : "production",
    // Plant names and photos stay on the device: no IPs, cookies or user data.
    sendDefaultPii: false,
    // Performance traces for a sample of sessions; errors are always sent.
    tracesSampleRate: __DEV__ ? 1.0 : 0.2,
    integrations: [Sentry.expoRouterIntegration()],
  });
}

export { Sentry };
