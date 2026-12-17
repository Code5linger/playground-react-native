import { describe, expect, it } from "@jest/globals";
import {
  compareByNextWatering,
  describeWateringStatus,
  getNextWateringDate,
  getReminderDate,
  getWateringStatus,
  validateWateringFrequency,
  WaterablePlant,
} from "@/utils/watering";

// Local-time dates so the tests don't depend on the machine's time zone.
const at = (y: number, m: number, d: number, h = 12) =>
  new Date(y, m - 1, d, h).getTime();

const plant = (overrides: Partial<WaterablePlant> = {}): WaterablePlant => ({
  wateringFrequencyDays: 3,
  createdAtTimestamp: at(2026, 1, 1),
  ...overrides,
});

describe("getNextWateringDate", () => {
  it("counts from creation when never watered", () => {
    expect(getNextWateringDate(plant())).toEqual(new Date(2026, 0, 4));
  });

  it("counts from the last watering", () => {
    const p = plant({ lastWateredAtTimestamp: at(2026, 1, 10, 22) });
    expect(getNextWateringDate(p)).toEqual(new Date(2026, 0, 13));
  });
});

describe("getWateringStatus", () => {
  it("is upcoming before the due day", () => {
    expect(getWateringStatus(plant(), at(2026, 1, 2))).toEqual({
      kind: "upcoming",
      days: 2,
    });
  });

  it("is due today on the due day", () => {
    expect(getWateringStatus(plant(), at(2026, 1, 4, 23))).toEqual({
      kind: "today",
    });
  });

  it("is overdue after the due day", () => {
    expect(getWateringStatus(plant(), at(2026, 1, 7))).toEqual({
      kind: "overdue",
      days: 3,
    });
  });
});

describe("describeWateringStatus", () => {
  it.each([
    [{ kind: "overdue", days: 1 } as const, "Overdue by 1 day"],
    [{ kind: "overdue", days: 4 } as const, "Overdue by 4 days"],
    [{ kind: "today" } as const, "Water today"],
    [{ kind: "upcoming", days: 1 } as const, "Water tomorrow"],
    [{ kind: "upcoming", days: 5 } as const, "Water in 5 days"],
  ])("%o -> %s", (status, label) => {
    expect(describeWateringStatus(status)).toBe(label);
  });
});

describe("getReminderDate", () => {
  it("fires at 9am on the due day", () => {
    expect(getReminderDate(plant(), at(2026, 1, 1))).toEqual(
      new Date(2026, 0, 4, 9),
    );
  });

  it("returns undefined when that moment has passed", () => {
    expect(getReminderDate(plant(), at(2026, 1, 4, 10))).toBeUndefined();
  });
});

describe("compareByNextWatering", () => {
  it("sorts the most urgent plant first", () => {
    const soon = plant({ wateringFrequencyDays: 1 });
    const later = plant({ wateringFrequencyDays: 10 });
    expect([later, soon].sort(compareByNextWatering)).toEqual([soon, later]);
  });
});

describe("validateWateringFrequency", () => {
  it.each(["1", "7", " 14 ", "365"])("accepts %p", (input) => {
    expect(validateWateringFrequency(input)).toBeUndefined();
  });

  it.each(["0", "-3", "2.5", "abc", "", "366", "1e2"])(
    "rejects %p",
    (input) => {
      expect(validateWateringFrequency(input)).toEqual(expect.any(String));
    },
  );
});
