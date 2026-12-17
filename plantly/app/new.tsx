import {
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Platform,
  KeyboardAvoidingView,
  ScrollView,
} from "react-native";
import { useState } from "react";
import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { theme } from "@/theme";
import { PlantlyButton } from "@/components/PlantlyButton";
import { PlantlyImage } from "@/components/PlantlyImage";
import { usePlantStore } from "@/store/plantsStore";
import { validateWateringFrequency } from "@/utils/watering";
import { showError } from "@/utils/confirm";
import { Sentry } from "@/utils/sentry";

export default function NewScreen() {
  const router = useRouter();
  const addPlant = usePlantStore((state) => state.addPlant);
  const [name, setName] = useState("");
  const [days, setDays] = useState("");
  const [imageUri, setImageUri] = useState<string>();
  const [saving, setSaving] = useState(false);

  const handleSubmit = async () => {
    if (!name.trim()) {
      return showError("Validation Error", "Give your plant a name");
    }

    if (!days.trim()) {
      return showError(
        "Validation Error",
        `How often does ${name.trim()} need to be watered?`,
      );
    }

    const frequencyError = validateWateringFrequency(days);
    if (frequencyError) {
      return showError("Validation Error", frequencyError);
    }

    setSaving(true);
    try {
      await addPlant(name, Number(days.trim()), imageUri);
      if (router.canGoBack()) {
        router.back();
      } else {
        // Opened directly, e.g. from the "Add a plant" quick action.
        router.replace("/");
      }
    } catch (error) {
      console.error("Failed to add plant", error);
      Sentry.captureException(error);
      showError("Something went wrong", "Your plant could not be saved.");
      setSaving(false);
    }
  };

  const handleChooseImage = async () => {
    if (Platform.OS === "web") {
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 64 : 0}
    >
      <ScrollView
        contentContainerStyle={styles.contentContainer}
        keyboardShouldPersistTaps="handled"
      >
        <TouchableOpacity
          style={styles.centered}
          onPress={handleChooseImage}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Choose a photo of your plant"
        >
          <PlantlyImage imageUri={imageUri} />
        </TouchableOpacity>
        <Text style={styles.label}>Name</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          style={styles.input}
          placeholder="E.g. Casper the Cactus"
          autoCapitalize="sentences"
          maxLength={60}
          accessibilityLabel="Plant name"
        />
        <Text style={styles.label}>Watering Frequency (every x days)</Text>
        <TextInput
          value={days}
          onChangeText={setDays}
          style={styles.input}
          placeholder="E.g. 6"
          keyboardType="number-pad"
          maxLength={3}
          accessibilityLabel="Watering frequency in days"
        />
        <PlantlyButton
          title={saving ? "Saving…" : "Add plant"}
          onPress={handleSubmit}
          disabled={saving}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colorWhite,
  },
  contentContainer: {
    paddingTop: 24,
    paddingHorizontal: 24,
    paddingBottom: 100,
  },
  input: {
    borderWidth: 2,
    borderColor: theme.colorLightGrey,
    padding: 12,
    borderRadius: 6,
    marginBottom: 24,
    fontSize: 18,
  },
  label: {
    fontSize: 18,
    marginBottom: 8,
  },
  centered: {
    alignItems: "center",
    marginBottom: 24,
  },
});
