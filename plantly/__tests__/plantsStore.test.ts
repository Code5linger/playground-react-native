import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import {
  MAX_SCHEDULED_REMINDERS,
  migratePlantsState,
  PlantType,
  PLANTS_STORE_VERSION,
  usePlantStore,
} from "@/store/plantsStore";
import {
  cancelWateringReminder,
  getScheduledReminders,
  hasNotificationPermission,
  scheduleWateringReminder,
} from "@/utils/notifications";
import { deleteImage, persistImage } from "@/utils/images";

jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);
jest.mock("@/utils/notifications", () => ({
  scheduleWateringReminder: jest.fn(),
  cancelWateringReminder: jest.fn(),
  getScheduledReminders: jest.fn(),
  hasNotificationPermission: jest.fn(),
}));
jest.mock("@/utils/images", () => ({
  persistImage: jest.fn((uri: string) => `file:///documents/${uri}`),
  deleteImage: jest.fn(),
}));

const schedule = jest.mocked(scheduleWateringReminder);
const cancel = jest.mocked(cancelWateringReminder);
const getScheduled = jest.mocked(getScheduledReminders);
const hasPermission = jest.mocked(hasNotificationPermission);

const NOW = new Date(2026, 5, 1, 12).getTime();

beforeEach(() => {
  jest.useFakeTimers({ now: NOW });
  jest.clearAllMocks();
  let n = 0;
  schedule.mockImplementation(async () => `reminder-${++n}`);
  hasPermission.mockResolvedValue(true);
  getScheduled.mockResolvedValue([]);
  usePlantStore.setState({ plants: [], nextId: 1 });
});

afterEach(() => {
  jest.useRealTimers();
});

describe("addPlant", () => {
  it("adds the plant to the top of the list with a trimmed name", async () => {
    await usePlantStore.getState().addPlant("Old", 3);
    await usePlantStore.getState().addPlant("  Casper  ", 7);

    const { plants, nextId } = usePlantStore.getState();
    expect(plants.map((p) => p.name)).toEqual(["Casper", "Old"]);
    expect(plants[0]).toMatchObject({
      id: "2",
      wateringFrequencyDays: 7,
      createdAtTimestamp: NOW,
    });
    expect(nextId).toBe(3);
  });

  it("schedules a reminder for 9am on the due day", async () => {
    const plant = await usePlantStore.getState().addPlant("Fern", 2);

    expect(schedule).toHaveBeenCalledWith(
      expect.objectContaining({ id: plant.id, name: "Fern" }),
      new Date(2026, 5, 3, 9),
    );
    expect(plant.reminderNotificationId).toBe("reminder-1");
  });

  it("copies the picked image into app storage", async () => {
    const plant = await usePlantStore
      .getState()
      .addPlant("Fern", 2, "cache/pick.jpg");

    expect(persistImage).toHaveBeenCalledWith("cache/pick.jpg");
    expect(plant.imageUri).toBe("file:///documents/cache/pick.jpg");
  });

  it("gives each plant a unique id even when added concurrently", async () => {
    const { addPlant } = usePlantStore.getState();
    await Promise.all([addPlant("A", 1), addPlant("B", 1)]);

    const ids = usePlantStore.getState().plants.map((p) => p.id);
    expect(new Set(ids).size).toBe(2);
  });
});

describe("waterPlant", () => {
  it("records the time and replaces the reminder", async () => {
    const plant = await usePlantStore.getState().addPlant("Fern", 2);
    jest.setSystemTime(new Date(2026, 5, 2, 8));

    await usePlantStore.getState().waterPlant(plant.id);

    const watered = usePlantStore.getState().plants[0];
    expect(watered.lastWateredAtTimestamp).toBe(
      new Date(2026, 5, 2, 8).getTime(),
    );
    expect(cancel).toHaveBeenCalledWith("reminder-1");
    expect(schedule).toHaveBeenLastCalledWith(
      expect.anything(),
      new Date(2026, 5, 4, 9),
    );
    expect(watered.reminderNotificationId).toBe("reminder-2");
  });

  it("ignores unknown plants", async () => {
    await usePlantStore.getState().waterPlant("nope");
    expect(cancel).not.toHaveBeenCalled();
    expect(schedule).not.toHaveBeenCalled();
  });
});

describe("removePlant", () => {
  it("removes the plant, its image and its reminder", async () => {
    const plant = await usePlantStore
      .getState()
      .addPlant("Fern", 2, "pick.jpg");

    await usePlantStore.getState().removePlant(plant.id);

    expect(usePlantStore.getState().plants).toEqual([]);
    expect(deleteImage).toHaveBeenCalledWith(plant.imageUri);
    expect(cancel).toHaveBeenCalledWith("reminder-1");
  });
});

describe("migratePlantsState", () => {
  it("adds createdAtTimestamp to plants saved by v0", () => {
    const migrated = migratePlantsState(
      {
        nextId: 3,
        plants: [{ id: "2", name: "Old", wateringFrequencyDays: 4 }],
      },
      0,
    );

    expect(migrated.nextId).toBe(3);
    expect(migrated.plants[0].createdAtTimestamp).toBe(NOW);
  });

  it("leaves current data untouched", () => {
    const data = {
      nextId: 2,
      plants: [
        {
          id: "1",
          name: "Fern",
          wateringFrequencyDays: 2,
          createdAtTimestamp: 123,
        },
      ],
    };
    expect(migratePlantsState(data, PLANTS_STORE_VERSION)).toEqual(data);
  });
});

describe("syncReminders", () => {
  // NOW is 2026-06-01 12:00. Created now with a 2-day frequency, the
  // reminder is due 2026-06-03 at 9:00.
  const DUE = new Date(2026, 5, 3, 9).getTime();

  const plant = (overrides: Partial<PlantType> = {}): PlantType => ({
    id: "1",
    name: "Fern",
    wateringFrequencyDays: 2,
    createdAtTimestamp: NOW,
    ...overrides,
  });

  const sync = () => usePlantStore.getState().syncReminders();
  const plants = () => usePlantStore.getState().plants;

  it("does nothing without notification permission", async () => {
    hasPermission.mockResolvedValue(false);
    usePlantStore.setState({ plants: [plant()] });

    await sync();

    expect(getScheduled).not.toHaveBeenCalled();
    expect(schedule).not.toHaveBeenCalled();
  });

  it("keeps a reminder that is scheduled correctly", async () => {
    usePlantStore.setState({
      plants: [plant({ reminderNotificationId: "r1" })],
    });
    getScheduled.mockResolvedValue([
      { notificationId: "r1", plantId: "1", remindAt: DUE },
    ]);

    await sync();

    expect(cancel).not.toHaveBeenCalled();
    expect(schedule).not.toHaveBeenCalled();
    expect(plants()[0].reminderNotificationId).toBe("r1");
  });

  it("reschedules a reminder the OS lost, without asking for permission", async () => {
    usePlantStore.setState({
      plants: [plant({ reminderNotificationId: "lost" })],
    });

    await sync();

    expect(schedule).toHaveBeenCalledWith(
      expect.objectContaining({ id: "1" }),
      new Date(DUE),
      { askPermission: false },
    );
    expect(plants()[0].reminderNotificationId).toBe("reminder-1");
  });

  it("replaces a reminder scheduled for the wrong time", async () => {
    usePlantStore.setState({
      plants: [plant({ reminderNotificationId: "r1" })],
    });
    getScheduled.mockResolvedValue([
      { notificationId: "r1", plantId: "1", remindAt: DUE - 86_400_000 },
    ]);

    await sync();

    expect(cancel).toHaveBeenCalledWith("r1");
    expect(plants()[0].reminderNotificationId).toBe("reminder-1");
  });

  it("replaces reminders from before remindAt was stored", async () => {
    usePlantStore.setState({
      plants: [plant({ reminderNotificationId: "old" })],
    });
    getScheduled.mockResolvedValue([{ notificationId: "old", plantId: "1" }]);

    await sync();

    expect(cancel).toHaveBeenCalledWith("old");
    expect(plants()[0].reminderNotificationId).toBe("reminder-1");
  });

  it("cancels reminders for deleted plants and duplicates", async () => {
    usePlantStore.setState({
      plants: [plant({ reminderNotificationId: "r1" })],
    });
    getScheduled.mockResolvedValue([
      { notificationId: "r1", plantId: "1", remindAt: DUE },
      { notificationId: "dupe", plantId: "1", remindAt: DUE },
      { notificationId: "orphan", plantId: "99", remindAt: DUE },
    ]);

    await sync();

    expect(cancel).toHaveBeenCalledWith("dupe");
    expect(cancel).toHaveBeenCalledWith("orphan");
    expect(cancel).not.toHaveBeenCalledWith("r1");
    expect(schedule).not.toHaveBeenCalled();
  });

  it("clears the reminder of a plant that is already overdue", async () => {
    usePlantStore.setState({
      plants: [
        plant({
          createdAtTimestamp: new Date(2026, 4, 1).getTime(),
          reminderNotificationId: "stale",
        }),
      ],
    });

    await sync();

    expect(schedule).not.toHaveBeenCalled();
    expect(plants()[0].reminderNotificationId).toBeUndefined();
  });

  it("schedules only the soonest reminders", async () => {
    const many = Array.from({ length: MAX_SCHEDULED_REMINDERS + 5 }, (_, i) =>
      plant({ id: String(i + 1), wateringFrequencyDays: i + 1 }),
    );
    usePlantStore.setState({ plants: many });

    await sync();

    expect(schedule).toHaveBeenCalledTimes(MAX_SCHEDULED_REMINDERS);
    const withReminder = plants().filter((p) => p.reminderNotificationId);
    expect(withReminder.map((p) => p.wateringFrequencyDays)).toEqual(
      many
        .slice(0, MAX_SCHEDULED_REMINDERS)
        .map((p) => p.wateringFrequencyDays),
    );
  });

  it("does not overwrite a plant watered while syncing", async () => {
    usePlantStore.setState({ plants: [plant()] });
    schedule.mockImplementationOnce(async () => {
      // The user waters the plant while sync is scheduling.
      usePlantStore.setState({
        plants: [plant({ reminderNotificationId: "from-watering" })],
      });
      return "from-sync";
    });

    await sync();

    expect(plants()[0].reminderNotificationId).toBe("from-watering");
    expect(cancel).toHaveBeenCalledWith("from-sync");
  });
});
