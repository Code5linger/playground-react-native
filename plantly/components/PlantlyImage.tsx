import { Image, StyleSheet, useWindowDimensions } from "react-native";

type Props = {
  size?: number;
  imageUri?: string;
};

export function PlantlyImage({ size, imageUri }: Props) {
  const { width } = useWindowDimensions();

  const imageSize = size || Math.min(width / 1.5, 400);

  return (
    <Image
      source={imageUri ? { uri: imageUri } : require("@/assets/plantly.png")}
      style={[styles.image, { width: imageSize, height: imageSize }]}
      accessibilityIgnoresInvertColors
    />
  );
}

const styles = StyleSheet.create({
  image: {
    borderRadius: 6,
  },
});
