import { addDays, differenceInCalendarDays, setHours, startOfDay } from "date-fns";

/** Hour of the day (local time) at which watering reminders fire. */
export const REMINDER_HOUR = 9;

export type WaterablePlant = {
  wateringFrequencyDays: number;
  createdAtTimestamp: number;
  lastWateredAtTimestamp?: number;
};

export type WateringStatus =
  | { kind: "overdue"; days: number }
  | { kind: "today" }
  | { kind: "upcoming"; days: number };

/**
 * The calendar day a plant next needs water. Counted from the last watering,
 * or from when the plant was added if it has never been watered.
 */
export function getNextWateringDate(plant: WaterablePlant): Date {
  const from = plant.lastWateredAtTimestamp ?? plant.createdAtTimestamp;
  return startOfDay(addDays(from, plant.wateringFrequencyDays));
}

export function getWateringStatus(
  plant: WaterablePlant,
  now: number = Date.now(),
): WateringStatus {
  const days = differenceInCalendarDays(getNextWateringDate(plant), now);
  if (days < 0) return { kind: "overdue", days: -days };
  if (days === 0) return { kind: "today" };
  return { kind: "upcoming", days };
}

export function describeWateringStatus(status: WateringStatus): string {
  switch (status.kind) {
    case "overdue":
      return `Overdue by ${status.days} ${status.days === 1 ? "day" : "days"}`;
    case "today":
      return "Water today";
    case "upcoming":
      return status.days === 1 ? "Water tomorrow" : `Water in ${status.days} days`;
  }
}

/** When the reminder notification should fire, or undefined if that moment has passed. */
export function getReminderDate(
  plant: WaterablePlant,
  now: number = Date.now(),
): Date | undefined {
  const date = setHours(getNextWateringDate(plant), REMINDER_HOUR);
  return date.getTime() > now ? date : undefined;
}

/** Most urgent first. */
export function compareByNextWatering(a: WaterablePlant, b: WaterablePlant) {
  return getNextWateringDate(a).getTime() - getNextWateringDate(b).getTime();
}

export const MAX_WATERING_FREQUENCY_DAYS = 365;

/** Returns an error message, or undefined if the input is a valid frequency. */
export function validateWateringFrequency(input: string): string | undefined {
  const trimmed = input.trim();
  if (!/^\d+$/.test(trimmed)) {
    return "Watering frequency must be a whole number of days";
  }
  const days = Number(trimmed);
  if (days < 1 || days > MAX_WATERING_FREQUENCY_DAYS) {
    return `Watering frequency must be between 1 and ${MAX_WATERING_FREQUENCY_DAYS} days`;
  }
  return undefined;
}
