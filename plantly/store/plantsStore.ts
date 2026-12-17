import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { deleteImage, persistImage } from "@/utils/images";
import {
  cancelWateringReminder,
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
};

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
