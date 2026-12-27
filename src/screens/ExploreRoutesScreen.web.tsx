import React from "react";
import {
  SafeAreaView,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { StatusBadge } from "../components/StatusBadge";

const ROUTES = [
  {
    id: "r1",
    name: "Zambezi Gorge Viewpoint Loop",
    distance: "2.4 km",
    duration: "35 min",
    status: "safe" as const,
    label: "Safe Trail",
  },
  {
    id: "r2",
    name: "Acacia Ridge Savanna Walk",
    distance: "4.1 km",
    duration: "55 min",
    status: "caution" as const,
    label: "Elephant Activity",
  },
];

export function ExploreRoutesScreen() {
  return (
    <SafeAreaView className="flex-1 bg-cream-50">
      <View className="px-5 py-3">
        <Text className="text-2xl font-extrabold text-forest-900">
          Explore Routes
        </Text>
        <Text className="text-xs text-stone-500">
          Live wildlife corridor &amp; trail safety map
        </Text>
      </View>

      <View className="h-64 mx-5 rounded-2xl overflow-hidden border border-stone-200">
        {React.createElement("iframe", {
          title: "WalkSafe live map",
          src:
            "https://www.openstreetmap.org/export/embed.html?bbox=25.82%2C-17.95%2C25.90%2C-17.88&layer=mapnik&marker=-17.9243%2C25.8572",
          style: { border: 0, width: "100%", height: "100%" },
          loading: "lazy",
        })}
      </View>

      <ScrollView className="px-5 pt-4">
        <Text className="text-xs font-bold uppercase text-stone-500 mb-3">
          Nearby Walking Trails
        </Text>
        {ROUTES.map((route) => (
          <TouchableOpacity
            key={route.id}
            className="bg-white p-4 rounded-2xl mb-3 border border-stone-200"
          >
            <View className="flex-row justify-between items-start mb-2">
              <Text className="text-base font-bold text-forest-900 flex-1 mr-2">
                {route.name}
              </Text>
              <StatusBadge label={route.label} level={route.status} />
            </View>
            <Text className="text-xs text-stone-500">
              Distance: {route.distance} • Est. Time: {route.duration}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
