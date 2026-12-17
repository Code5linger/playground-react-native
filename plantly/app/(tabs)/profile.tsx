import { View, StyleSheet } from "react-native";
import { theme } from "@/theme";
import { useUserStore } from "@/store/userStore";
import { PlantlyButton } from "@/components/PlantlyButton";

export default function ProfileScreen() {
  const setHasFinishedOnboarding = useUserStore(
    (state) => state.setHasFinishedOnboarding,
  );

  return (
    <View style={styles.container}>
      <PlantlyButton
        title="Back to onboarding"
        // The tabs layout redirects to onboarding when this becomes false.
        onPress={() => setHasFinishedOnboarding(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: theme.colorWhite,
  },
});
