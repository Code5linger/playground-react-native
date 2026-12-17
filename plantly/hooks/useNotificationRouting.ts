import * as Notifications from "expo-notifications";
import { useRouter } from "expo-router";
import { useEffect } from "react";

const handledNotificationIds = new Set<string>();

/** Opens the plant a watering reminder was about when the user taps it. */
export function useNotificationRouting() {
  const router = useRouter();
  const response = Notifications.useLastNotificationResponse();

  useEffect(() => {
    if (!response) return;
    const id = response.notification.request.identifier;
    const url = response.notification.request.content.data?.url;
    if (handledNotificationIds.has(id) || typeof url !== "string") return;
    handledNotificationIds.add(id);
    router.push(url as never);
  }, [response, router]);
}
