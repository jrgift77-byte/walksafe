import React from "react";
import { TouchableOpacity, View, Text } from "react-native";
import {
  AlertTriangle,
  MapPin,
  Clock,
  ChevronRight,
} from "lucide-react-native";
import { StatusBadge } from "./StatusBadge";

export interface AlertItem {
  id: string;
  species: string;
  location: string;
  distance: string;
  timeAgo: string;
  severity: "safe" | "caution" | "danger";
  severityLabel: string;
  notes: string;
}

interface AlertFeedCardProps {
  alert: AlertItem;
  onPress?: () => void;
}

export function AlertFeedCard({ alert, onPress }: AlertFeedCardProps) {
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      className="bg-white rounded-2xl p-4 mb-3 border border-cream-200 shadow-sm"
    >
      <View className="flex-row items-center justify-between mb-2">
        <View className="flex-row items-center">
          <View className="w-10 h-10 rounded-full bg-savanna-100 items-center justify-center mr-3">
            <AlertTriangle size={20} color="#E87A24" />
          </View>
          <View>
            <Text className="text-base font-bold text-forest-900">
              {alert.species}
            </Text>
            <View className="flex-row items-center mt-0.5">
              <MapPin size={12} color="#78716C" />
              <Text className="text-xs text-stone-500 ml-1">
                {alert.location} • {alert.distance}
              </Text>
            </View>
          </View>
        </View>
        <StatusBadge label={alert.severityLabel} level={alert.severity} />
      </View>

      <Text className="text-sm text-stone-600 leading-5 mb-2">
        {alert.notes}
      </Text>

      <View className="flex-row items-center justify-between pt-3 border-t border-cream-100">
        <View className="flex-row items-center">
          <Clock size={12} color="#78716C" />
          <Text className="text-[11px] text-stone-500 ml-1">
            {alert.timeAgo}
          </Text>
        </View>
        <View className="flex-row items-center">
          <Text className="text-xs font-semibold text-forest-900 mr-1">
            Safety Guide
          </Text>
          <ChevronRight size={14} color="#1B3B2B" />
        </View>
      </View>
    </TouchableOpacity>
  );
}
