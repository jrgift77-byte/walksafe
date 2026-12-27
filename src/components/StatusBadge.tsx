import React from "react";
import { View, Text } from "react-native";

type StatusLevel = "safe" | "caution" | "danger";

interface StatusBadgeProps {
  label: string;
  level?: StatusLevel;
}

export function StatusBadge({ label, level = "safe" }: StatusBadgeProps) {
  const styles = {
    safe: {
      bg: "bg-forest-100",
      dot: "bg-forest-800",
      text: "text-forest-900",
    },
    caution: {
      bg: "bg-savanna-100",
      dot: "bg-alert-amber",
      text: "text-savanna-700",
    },
    danger: {
      bg: "bg-red-100",
      dot: "bg-alert-red",
      text: "text-red-900",
    },
  }[level];

  return (
    <View
      className={`flex-row items-center px-3 py-1.5 rounded-full ${styles.bg}`}
    >
      <View className={`w-2 h-2 rounded-full mr-2 ${styles.dot}`} />
      <Text className={`text-xs font-bold ${styles.text}`}>{label}</Text>
    </View>
  );
}
