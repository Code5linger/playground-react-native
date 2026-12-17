import { StyleSheet, View, Text, Pressable } from "react-native";
import { Link } from "expo-router";
import { theme } from "@/theme";
import { PlantType } from "@/store/plantsStore";
import { describeWateringStatus, getWateringStatus } from "@/utils/watering";
import { PlantlyImage } from "./PlantlyImage";
import { WateringBadge } from "./WateringBadge";

type Props = { plant: PlantType; now: number };

export function PlantCard({ plant, now }: Props) {
  const status = getWateringStatus(plant, now);

  return (
    <Link href={`/plants/${plant.id}`} asChild>
      <Pressable
        style={styles.plantCard}
        accessibilityRole="button"
        accessibilityLabel={`${plant.name}. ${describeWateringStatus(status)}`}
      >
        <PlantlyImage size={100} imageUri={plant.imageUri} />
        <View style={styles.details}>
          <Text numberOfLines={1} style={styles.plantName}>
            {plant.name}
          </Text>
          <Text style={styles.subtitle}>
            Water every {plant.wateringFrequencyDays}{" "}
            {plant.wateringFrequencyDays === 1 ? "day" : "days"}
          </Text>
          <WateringBadge status={status} />
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  plantCard: {
    flexDirection: "row",
    shadowColor: theme.colorBlack,
    backgroundColor: theme.colorWhite,
    borderRadius: 6,
    padding: 12,
    marginBottom: 12,
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
    elevation: 3,
  },
  details: {
    flex: 1,
    paddingHorizontal: 14,
    justifyContent: "center",
    gap: 6,
  },
  plantName: {
    fontSize: 18,
  },
  subtitle: {
    color: theme.colorGrey,
  },
});
