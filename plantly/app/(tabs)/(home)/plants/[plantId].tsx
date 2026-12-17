import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import { View, Text, StyleSheet, Pressable, ScrollView } from "react-native";
import { useEffect, useRef } from "react";
import { differenceInCalendarDays, format } from "date-fns";
import { usePlantStore } from "@/store/plantsStore";
import { PlantlyButton } from "@/components/PlantlyButton";
import { PlantlyImage } from "@/components/PlantlyImage";
import { WateringBadge } from "@/components/WateringBadge";
import { theme } from "@/theme";
import { getNextWateringDate, getWateringStatus } from "@/utils/watering";
import { confirmDestructive } from "@/utils/confirm";
import { useNow } from "@/hooks/useNow";

const fullDateFormat = "LLL d yyyy, h:mm aaa";
const dayFormat = "EEE, LLL d";

export default function PlantDetails() {
  const router = useRouter();
  const navigation = useNavigation();
  const now = useNow();
  const { plantId, action } = useLocalSearchParams<{
    plantId: string;
    action?: string;
  }>();
  const waterPlant = usePlantStore((store) => store.waterPlant);
  const removePlant = usePlantStore((store) => store.removePlant);
  const plant = usePlantStore((state) =>
    state.plants.find((p) => p.id === plantId),
  );

  // Support deep links like plantly://plants/1?action=water. Stores are
  // hydrated before any route renders, so the plant is available here.
  const handledWaterAction = useRef(false);
  useEffect(() => {
    if (action === "water" && plantId && !handledWaterAction.current) {
      handledWaterAction.current = true;
      waterPlant(plantId);
      router.setParams({ action: undefined });
    }
  }, [action, plantId, waterPlant, router]);

  useEffect(() => {
    navigation.setOptions({ title: plant?.name ?? "" });
  }, [plant?.name, navigation]);

  const handleDeletePlant = () => {
    if (!plant) return;
    confirmDestructive(
      `Are you sure you want to delete ${plant.name}?`,
      "It will be gone for good",
      () => {
        removePlant(plant.id);
        router.navigate("/");
      },
    );
  };

  if (!plant) {
    return (
      <View style={styles.notFoundContainer}>
        <Text style={styles.notFoundText}>
          Plant with ID {plantId} not found
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.detailsContainer}
    >
      <View style={styles.centered}>
        <PlantlyImage imageUri={plant.imageUri} />
        <View style={styles.spacer} />
        <WateringBadge status={getWateringStatus(plant, now)} />
        <View style={styles.spacer} />
        <Text style={styles.key}>Water me every</Text>
        <Text style={styles.value}>
          {plant.wateringFrequencyDays}{" "}
          {plant.wateringFrequencyDays === 1 ? "day" : "days"}
        </Text>
        <Text style={styles.key}>Next watering</Text>
        <Text style={styles.value}>
          {format(getNextWateringDate(plant), dayFormat)}
        </Text>
        <Text style={styles.key}>Last watered at</Text>
        <Text style={styles.value}>
          {plant.lastWateredAtTimestamp
            ? format(plant.lastWateredAtTimestamp, fullDateFormat)
            : "Never 😟"}
        </Text>
        <Text style={styles.key}>Days since last watered</Text>
        <Text style={styles.value}>
          {plant.lastWateredAtTimestamp
            ? differenceInCalendarDays(now, plant.lastWateredAtTimestamp)
            : "N/A"}
        </Text>
      </View>
      <PlantlyButton title="Water me!" onPress={() => waterPlant(plant.id)} />
      <Pressable
        style={styles.deleteButton}
        onPress={handleDeletePlant}
        accessibilityRole="button"
        accessibilityLabel={`Delete ${plant.name}`}
      >
        <Text style={styles.deleteButtonText}>Delete</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  notFoundContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: theme.colorWhite,
  },
  notFoundText: {
    fontSize: 18,
  },
  scroll: {
    flex: 1,
    backgroundColor: theme.colorWhite,
  },
  detailsContainer: {
    padding: 12,
    flexGrow: 1,
    justifyContent: "center",
  },
  centered: {
    alignItems: "center",
  },
  key: {
    marginRight: 8,
    fontSize: 16,
    color: theme.colorBlack,
    textAlign: "center",
  },
  value: {
    fontSize: 18,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 20,
    color: theme.colorGreen,
  },
  deleteButton: {
    padding: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  deleteButtonText: {
    color: theme.colorGrey,
    fontWeight: "bold",
  },
  spacer: {
    height: 18,
  },
});
