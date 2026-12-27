import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import * as Location from "expo-location";
import { AlertTriangle, MapPin } from "lucide-react-native";
import { AlertFeedCard } from "../components/AlertFeedCard";
import { MainTabNavigationProp } from "../navigation/types";
import { api } from "../services/api";
import {
  distanceInMeters,
  formatDistance,
  relativeTime,
  wildlifeRisk,
} from "../services/safety";

interface Sighting {
  id: string;
  latitude: number;
  longitude: number;
  species: string;
  description: string | null;
  sighted_at: string;
}

interface LiveAlertsScreenProps {
  navigation: MainTabNavigationProp;
}

export function LiveAlertsScreen({ navigation }: LiveAlertsScreenProps) {
  const [tab, setTab] = useState<"nearby" | "all">("nearby");
  const [sightings, setSightings] = useState<Sighting[]>([]);
  const [position, setPosition] = useState<{ latitude: number; longitude: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const records = await api.getSightings();
      setSightings(records);
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.granted) {
        const current = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        setPosition({
          latitude: current.coords.latitude,
          longitude: current.coords.longitude,
        });
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const sightingsWithDistance = sightings
    .map((sighting) => ({
      ...sighting,
      distance: position
        ? distanceInMeters(
            position.latitude,
            position.longitude,
            sighting.latitude,
            sighting.longitude,
          )
        : null,
    }))
    .sort((a, b) => (a.distance ?? Number.MAX_VALUE) - (b.distance ?? Number.MAX_VALUE));

  const nearby = sightingsWithDistance.filter(
    (sighting) => sighting.distance !== null && sighting.distance <= 1000,
  );
  const shown = tab === "nearby" ? nearby : sightingsWithDistance;

  return (
    <SafeAreaView className="flex-1 bg-cream-50">
      <View className="px-5 pt-4">
        <Text className="text-2xl font-extrabold text-forest-900">Wildlife alerts</Text>
        <Text className="text-xs text-stone-500 mt-1">
          Community reports within 1 km of your location
        </Text>
      </View>

      <View className="flex-row bg-cream-100 p-1 rounded-xl mx-5 my-4">
        {(["nearby", "all"] as const).map((value) => (
          <TouchableOpacity
            key={value}
            onPress={() => setTab(value)}
            className={`flex-1 py-2.5 rounded-lg items-center ${tab === value ? "bg-forest-900" : ""}`}
          >
            <Text className={`text-xs font-bold ${tab === value ? "text-white" : "text-forest-900"}`}>
              {value === "nearby" ? `Nearby (${nearby.length})` : "All reports"}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#1B3B2B" />
        </View>
      ) : (
        <ScrollView
          className="px-5"
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void load(); }} />
          }
        >
          {!position && (
            <View className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-3 flex-row">
              <MapPin size={18} color="#B45309" />
              <Text className="flex-1 text-xs text-amber-800 ml-2">
                Enable location to calculate alerts near you.
              </Text>
            </View>
          )}
          {shown.length === 0 ? (
            <View className="items-center py-16">
              <AlertTriangle size={32} color="#78716C" />
              <Text className="text-sm font-bold text-forest-900 mt-3">
                No reports in this area
              </Text>
              <Text className="text-xs text-stone-500 text-center mt-1">
                No recent sightings match this view. Keep checking before travel.
              </Text>
            </View>
          ) : (
            shown.map((sighting) => {
              const risk = wildlifeRisk(sighting.species);
              return (
                <AlertFeedCard
                  key={sighting.id}
                  alert={{
                    id: sighting.id,
                    species: sighting.species,
                    location: sighting.distance !== null
                      ? `${formatDistance(sighting.distance)} away`
                      : "Location unavailable",
                    distance: sighting.distance !== null
                      ? `${formatDistance(sighting.distance)} away`
                      : "Distance unavailable",
                    timeAgo: relativeTime(sighting.sighted_at),
                    severity: risk === "high" ? "danger" : "caution",
                    severityLabel: risk === "high" ? "High risk" : "Caution",
                    notes: sighting.description || "Community wildlife sighting.",
                  }}
                  onPress={() =>
                    navigation
                      .getParent()
                      ?.navigate("WildlifeDetail", { species: sighting.species })
                  }
                />
              );
            })
          )}
          <View className="h-6" />
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
