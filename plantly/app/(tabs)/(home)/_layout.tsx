import { theme } from "@/theme";
import AntDesign from "@expo/vector-icons/AntDesign";
import { Link, Stack } from "expo-router";
import { Pressable, StyleSheet } from "react-native";

export const unstable_settings = {
  anchor: "index",
};

export default function Layout() {
  return (
    <Stack>
      <Stack.Screen
        name="index"
        options={{
          title: "Home",
          headerRight: () => (
            <Link href="/new" asChild>
              <Pressable
                hitSlop={20}
                style={styles.addButton}
                accessibilityRole="button"
                accessibilityLabel="Add a plant"
              >
                <AntDesign
                  name="plus-circle"
                  size={24}
                  color={theme.colorGreen}
                />
              </Pressable>
            </Link>
          ),
        }}
      />
      <Stack.Screen
        name="plants/[plantId]"
        options={{
          title: "",
          headerBackButtonDisplayMode: "minimal",
          headerTintColor: theme.colorBlack,
        }}
      />
    </Stack>
  );
}

const styles = StyleSheet.create({
  addButton: {
    marginRight: 18,
  },
});
