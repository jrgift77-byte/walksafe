import React, { useEffect, useState } from "react";
import {
  Alert,
  SafeAreaView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { ArrowLeft, MapPin, Navigation } from "lucide-react-native";
import * as Location from "expo-location";
import { RootStackNavigationProp } from "../navigation/types";
import { api } from "../services/api";
import { distanceInMeters } from "../services/safety";

interface PlanRouteScreenProps {
  navigation: RootStackNavigationProp;
}

export function PlanRouteScreen({ navigation }: PlanRouteScreenProps) {
  const [destination, setDestination] = useState("");
  const [position, setPosition] = useState<{ latitude: number; longitude: number } | null>(null);
  const [nearbyRiskCount, setNearbyRiskCount] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    const loadSafetyContext = async () => {
      try {
        const permission = await Location.requestForegroundPermissionsAsync();
        let currentPosition: { latitude: number; longitude: number } | null = null;
        if (permission.granted) {
          const current = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
          currentPosition = {
            latitude: current.coords.latitude,
            longitude: current.coords.longitude,
          };
          if (active) setPosition(currentPosition);
        }
        const sightings = await api.getSightings();
        if (active && currentPosition) {
          setNearbyRiskCount(
            sightings.filter((sighting) =>
              distanceInMeters(
                currentPosition.latitude,
                currentPosition.longitude,
                sighting.latitude,
                sighting.longitude,
              ) <= 1000
            ).length,
          );
        }
      } catch {
        if (active) setNearbyRiskCount(null);
      }
    };
    void loadSafetyContext();
    return () => {
      active = false;
    };
  }, []);

  const findRoute = () => {
    if (!destination.trim()) {
      Alert.alert("Destination required", "Enter where you want to travel.");
      return;
    }
    if ((nearbyRiskCount ?? 0) > 0) {
      Alert.alert(
        "Wildlife activity nearby",
        `${nearbyRiskCount} reported sighting${nearbyRiskCount === 1 ? "" : "s"} is within 1 km. Review alerts and consider delaying or changing the journey.`,
        [
          {
            text: "Review alerts",
            onPress: () => navigation.navigate("MainTabs", { screen: "Alerts" }),
          },
          {
            text: "Continue",
            onPress: () => navigation.navigate("RouteDetails", { routeName: destination.trim() }),
          },
        ],
      );
      return;
    }
    navigation.navigate("RouteDetails", { routeName: destination.trim() });
  };

  return (
    <SafeAreaView className="flex-1 bg-cream-50 px-5 pt-4">
      <View className="flex-row items-center mb-8">
        <TouchableOpacity onPress={() => navigation.goBack()} className="mr-3">
          <ArrowLeft size={22} color="#1B3B2B" />
        </TouchableOpacity>
        <Text className="text-xl font-extrabold text-forest-900">
          Plan a Safer Route
        </Text>
      </View>

      <Text className="text-xs font-bold uppercase text-stone-500 mb-1.5">
        Starting point
      </Text>
      <View className="bg-white border border-stone-200 rounded-xl px-4 py-3.5 mb-4 flex-row items-center">
        <MapPin size={18} color="#1B3B2B" />
        <Text className="text-sm text-forest-900 ml-2">
          {position ? "Current GPS position" : "Victoria Falls area"}
        </Text>
      </View>

      <Text className="text-xs font-bold uppercase text-stone-500 mb-1.5">
        Destination
      </Text>
      <TextInput
        value={destination}
        onChangeText={setDestination}
        placeholder="Enter destination"
        className="bg-white border border-stone-200 rounded-xl px-4 py-3.5 text-forest-900 mb-5"
      />

      <View className="bg-forest-100 rounded-2xl p-4 mb-5">
        <Text className="text-sm font-bold text-forest-900 mb-1">
          {nearbyRiskCount === null
            ? "Safety-aware planning"
            : nearbyRiskCount > 0
              ? `${nearbyRiskCount} nearby wildlife report${nearbyRiskCount === 1 ? "" : "s"}`
              : "No reports within 1 km"}
        </Text>
        <Text className="text-xs text-stone-600 leading-5">
          Routes are guidance only. Recent community reports are checked before
          travel; always remain alert and follow ranger instructions.
        </Text>
      </View>

      <TouchableOpacity
        onPress={findRoute}
        className="bg-forest-900 py-4 rounded-xl items-center flex-row justify-center"
      >
        <Navigation size={18} color="#FAF8F5" />
        <Text className="text-base font-bold text-cream-50 ml-2">
          Find Safer Route
        </Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}
