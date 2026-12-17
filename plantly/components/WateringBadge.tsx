import { StyleSheet, Text, View } from "react-native";
import { theme } from "@/theme";
import { describeWateringStatus, WateringStatus } from "@/utils/watering";

const colors: Record<WateringStatus["kind"], { bg: string; fg: string }> = {
  overdue: { bg: theme.colorPaleRed, fg: theme.colorRed },
  today: { bg: theme.colorPaleAmber, fg: theme.colorAmber },
  upcoming: { bg: theme.colorPaleGreen, fg: theme.colorLeafyGreen },
};

export function WateringBadge({ status }: { status: WateringStatus }) {
  const { bg, fg } = colors[status.kind];
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.text, { color: fg }]}>
        {describeWateringStatus(status)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: "flex-start",
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  text: {
    fontSize: 13,
    fontWeight: "600",
  },
});
