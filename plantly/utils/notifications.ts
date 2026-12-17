import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

const CHANNEL_ID = "watering-reminders";

let configuring: Promise<void> | undefined;
let channelId: string | undefined;

/**
 * Show reminders even while the app is open, and create the Android channel.
 * Safe to call many times; never throws.
 */
export function configureNotifications(): Promise<void> {
  if (Platform.OS === "web") return Promise.resolve();
  configuring ??= (async () => {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: false,
        shouldSetBadge: false,
      }),
    });

    if (Platform.OS === "android") {
      try {
        await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
          name: "Watering reminders",
          importance: Notifications.AndroidImportance.DEFAULT,
        });
        channelId = CHANNEL_ID;
      } catch (error) {
        // Seen in Expo Go on some Android versions. Reminders then use the
        // app's default channel instead of failing.
        console.warn("Could not create notification channel", error);
      }
    }
  })();
  return configuring;
}

async function ensurePermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

/**
 * Schedules a local reminder to water a plant. Returns the notification id,
 * or undefined if notifications are unavailable or not permitted.
 */
export async function scheduleWateringReminder(
  plant: { id: string; name: string },
  date: Date,
): Promise<string | undefined> {
  if (Platform.OS === "web") return undefined;
  try {
    await configureNotifications();
    if (!(await ensurePermission())) return undefined;

    return await Notifications.scheduleNotificationAsync({
      content: {
        title: `${plant.name} is thirsty 💧`,
        body: "Tap to mark it as watered.",
        data: { url: `/plants/${plant.id}` },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date,
        channelId,
      },
    });
  } catch (error) {
    console.warn("Could not schedule watering reminder", error);
    return undefined;
  }
}

export async function cancelWateringReminder(notificationId?: string) {
  if (!notificationId || Platform.OS === "web") return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch (error) {
    console.warn("Could not cancel watering reminder", error);
  }
}
