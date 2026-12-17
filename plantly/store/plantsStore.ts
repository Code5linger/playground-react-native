import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { deleteImage, persistImage } from "@/utils/images";
import {
  cancelWateringReminder,
  getScheduledReminders,
  hasNotificationPermission,
  scheduleWateringReminder,
} from "@/utils/notifications";
import { getReminderDate } from "@/utils/watering";

export type PlantType = {
  id: string;
  name: string;
  wateringFrequencyDays: number;
  createdAtTimestamp: number;
  lastWateredAtTimestamp?: number;
  imageUri?: string;
  reminderNotificationId?: string;
};

type PlantsData = {
  nextId: number;
  plants: PlantType[];
};

type PlantsState = PlantsData & {
  addPlant: (
    name: string,
    wateringFrequencyDays: number,
    imageUri?: string,
  ) => Promise<PlantType>;
  removePlant: (plantId: string) => Promise<void>;
  waterPlant: (plantId: string) => Promise<void>;
  syncReminders: () => Promise<void>;
};

/**
 * iOS keeps at most 64 scheduled notifications per app and silently drops
 * the rest, so only the soonest reminders are scheduled. Leaves some room.
 */
export const MAX_SCHEDULED_REMINDERS = 60;

export const PLANTS_STORE_VERSION = 1;

async function scheduleReminder(plant: PlantType) {
  const date = getReminderDate(plant);
  return date ? scheduleWateringReminder(plant, date) : undefined;
}

/** Upgrades data saved by older versions of the app. */
export function migratePlantsState(
  persisted: unknown,
  version: number,
): PlantsData {
  const state = (persisted ?? {}) as Partial<PlantsData>;
  let plants = state.plants ?? [];
  if (version < 1) {
    // v0 had no createdAtTimestamp. Treat existing plants as added now.
    const now = Date.now();
    plants = plants.map((plant) => ({
      ...plant,
      createdAtTimestamp: plant.createdAtTimestamp ?? now,
    }));
  }
  return { nextId: state.nextId ?? plants.length + 1, plants };
}

export const usePlantStore = create<PlantsState>()(
  persist(
    (set, get) => ({
      plants: [],
      nextId: 1,
      addPlant: async (name, wateringFrequencyDays, imageUri) => {
        const id = String(get().nextId);
        set((state) => ({ nextId: state.nextId + 1 }));

        const plant: PlantType = {
          id,
          name: name.trim(),
          wateringFrequencyDays,
          createdAtTimestamp: Date.now(),
          imageUri: imageUri ? persistImage(imageUri) : undefined,
        };
        plant.reminderNotificationId = await scheduleReminder(plant);

        set((state) => ({ plants: [plant, ...state.plants] }));
        return plant;
      },
      removePlant: async (plantId) => {
        const plant = get().plants.find((p) => p.id === plantId);
        if (!plant) return;
        set((state) => ({
          plants: state.plants.filter((p) => p.id !== plantId),
        }));
        deleteImage(plant.imageUri);
        await cancelWateringReminder(plant.reminderNotificationId);
      },
      waterPlant: async (plantId) => {
        const plant = get().plants.find((p) => p.id === plantId);
        if (!plant) return;
        await cancelWateringReminder(plant.reminderNotificationId);

        const watered: PlantType = {
          ...plant,
          lastWateredAtTimestamp: Date.now(),
          reminderNotificationId: undefined,
        };
        set((state) => ({
          plants: state.plants.map((p) => (p.id === plantId ? watered : p)),
        }));

        const reminderNotificationId = await scheduleReminder(watered);
        if (reminderNotificationId) {
          set((state) => ({
            plants: state.plants.map((p) =>
              p.id === plantId ? { ...p, reminderNotificationId } : p,
            ),
          }));
        }
      },
      syncReminders: async () => {
        // Never prompt for permission at launch; only repair what's allowed.
        if (!(await hasNotificationPermission())) return;

        const startPlants = get().plants;
        const scheduled = await getScheduledReminders();
        const now = Date.now();

        // The reminders that should exist: soonest first, capped.
        const wanted = new Map(
          startPlants
            .map((plant) => ({ plant, date: getReminderDate(plant, now) }))
            .filter((r): r is { plant: PlantType; date: Date } => !!r.date)
            .sort((a, b) => a.date.getTime() - b.date.getTime())
            .slice(0, MAX_SCHEDULED_REMINDERS)
            .map((r) => [r.plant.id, r]),
        );

        // Keep a scheduled reminder only if it is the one its plant points
        // at and is still for the right time. Cancel everything else.
        const kept = new Set<string>();
        for (const reminder of scheduled) {
          const plant = startPlants.find((p) => p.id === reminder.plantId);
          const want = wanted.get(reminder.plantId);
          const valid =
            plant &&
            want &&
            plant.reminderNotificationId === reminder.notificationId &&
            reminder.remindAt === want.date.getTime() &&
            !kept.has(plant.id);
          if (valid) {
            kept.add(plant.id);
          } else {
            await cancelWateringReminder(reminder.notificationId);
          }
        }

        const newIds = new Map<string, string | undefined>();
        for (const plant of startPlants) {
          if (kept.has(plant.id)) continue;
          const want = wanted.get(plant.id);
          const id = want
            ? await scheduleWateringReminder(plant, want.date, {
                askPermission: false,
              })
            : undefined;
          if (id !== plant.reminderNotificationId) newIds.set(plant.id, id);
        }
        if (newIds.size === 0) return;

        // Plants may have been watered or deleted while this ran. Only
        // update plants whose reminder hasn't changed in the meantime.
        const current = new Map(get().plants.map((p) => [p.id, p]));
        const original = new Map(startPlants.map((p) => [p.id, p]));
        for (const [plantId, id] of newIds) {
          const unchanged =
            current.get(plantId)?.reminderNotificationId ===
            original.get(plantId)?.reminderNotificationId;
          if (!unchanged) {
            newIds.delete(plantId);
            await cancelWateringReminder(id);
          }
        }
        set((state) => ({
          plants: state.plants.map((p) =>
            newIds.has(p.id)
              ? { ...p, reminderNotificationId: newIds.get(p.id) }
              : p,
          ),
        }));
      },
    }),
    {
      name: "plantly-plants-store",
      storage: createJSONStorage(() => AsyncStorage),
      version: PLANTS_STORE_VERSION,
      migrate: migratePlantsState,
      partialize: (state): PlantsData => ({
        nextId: state.nextId,
        plants: state.plants,
      }),
    },
  ),
);
