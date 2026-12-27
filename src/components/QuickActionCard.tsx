import React from "react";
import { TouchableOpacity, View, Text } from "react-native";

interface QuickActionCardProps {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  variant?: "default" | "danger";
  onPress: () => void;
}

export function QuickActionCard({
  title,
  subtitle,
  icon,
  variant = "default",
  onPress,
}: QuickActionCardProps) {
  const isDanger = variant === "danger";

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      className={`w-[48%] rounded-2xl p-4 mb-3.5 border ${
        isDanger
          ? "bg-alert-red border-alert-red"
          : "bg-white border-cream-200 shadow-sm"
      }`}
    >
      <View
        className={`w-11 h-11 rounded-xl items-center justify-center mb-3 ${
          isDanger ? "bg-white/20" : "bg-cream-100"
        }`}
      >
        {icon}
      </View>
      <Text
        className={`text-base font-bold ${
          isDanger ? "text-white" : "text-forest-900"
        }`}
      >
        {title}
      </Text>
      <Text
        className={`text-xs mt-1 ${
          isDanger ? "text-red-100" : "text-stone-500"
        }`}
      >
        {subtitle}
      </Text>
    </TouchableOpacity>
  );
}
