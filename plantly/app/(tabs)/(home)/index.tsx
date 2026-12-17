import { FlatList, StyleSheet } from "react-native";
import { useMemo } from "react";
import { useRouter } from "expo-router";
import { theme } from "@/theme";
import { usePlantStore } from "@/store/plantsStore";
import { PlantlyButton } from "@/components/PlantlyButton";
import { PlantCard } from "@/components/PlantCard";
import { compareByNextWatering } from "@/utils/watering";
import { useNow } from "@/hooks/useNow";

export default function HomeScreen() {
  const router = useRouter();
  const plants = usePlantStore((state) => state.plants);
  const now = useNow();
  const sortedPlants = useMemo(
    () => [...plants].sort(compareByNextWatering),
    [plants],
  );

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      data={sortedPlants}
      extraData={now}
      keyExtractor={(plant) => plant.id}
      renderItem={({ item }) => <PlantCard plant={item} now={now} />}
      ListEmptyComponent={
        <PlantlyButton
          title="Add your first plant"
          onPress={() => router.navigate("/new")}
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colorWhite,
  },
  contentContainer: {
    padding: 12,
  },
});
