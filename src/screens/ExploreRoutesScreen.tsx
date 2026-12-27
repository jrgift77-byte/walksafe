import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import MapView, { Polyline, Marker } from "react-native-maps";
import * as Location from "expo-location";
import { api } from "../services/api";
import { StatusBadge } from "../components/StatusBadge";
import {
  MainTabNavigationProp,
  RootStackNavigationProp,
} from "../navigation/types";

interface ExploreRoutesScreenProps {
  navigation: MainTabNavigationProp;
}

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

export function ExploreRoutesScreen({
  navigation,
}: ExploreRoutesScreenProps) {
  const [location, setLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [sightings, setSightings] = useState<
    {
      id: string;
      latitude: number;
      longitude: number;
      species: string;
      description: string | null;
    }[]
  >([]);
  const [externalObservations, setExternalObservations] = useState<
    {
      id: string;
      species: string;
      latitude: number;
      longitude: number;
      observedAt: string;
      obscured: boolean;
      uri: string;
      area?: string;
    }[]
  >([]);
  const [externalDisclaimer, setExternalDisclaimer] = useState("");

  useEffect(() => {
    let active = true;

    const loadLocation = async () => {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) return;

      const current = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      if (active) {
        setLocation({
          latitude: current.coords.latitude,
          longitude: current.coords.longitude,
        });
      }
    };

    Promise.allSettled([
      api.getSightings(),
      api.getINaturalistObservations({
        species: "African Elephant",
        area: "local",
        radius: 100,
      }),
    ]).then(([communityResult, externalResult]) => {
      if (communityResult.status === "fulfilled") {
        const records = communityResult.value;
        setSightings(
          records.map((record) => ({
            id: record.id,
            latitude: Number(record.latitude),
            longitude: Number(record.longitude),
            species: record.species,
            description: record.description,
          })),
        );
      }
      if (externalResult.status === "fulfilled") {
        setExternalObservations(externalResult.value.observations);
        setExternalDisclaimer(externalResult.value.disclaimer);
      }
    });

    void loadLocation();
    return () => {
      active = false;
    };
  }, []);

  const openRoute = (routeName: string) => {
    navigation
      .getParent<RootStackNavigationProp>()
      ?.navigate("RouteDetails", { routeName });
  };

  return (
    <SafeAreaView className="flex-1 bg-cream-50">
      <View className="px-5 py-3">
        <Text className="text-2xl font-extrabold text-forest-900">
          Explore Routes
        </Text>
        <Text className="text-xs text-stone-500">
          Live wildlife corridor & trail safety map
        </Text>
      </View>

      {/* Interactive Trail Map */}
      {!!externalDisclaimer && (
        <Text className="mx-5 mb-2 text-[11px] leading-4 text-stone-500">
          iNaturalist: external observations, not live tracking. Locations may be approximate.
        </Text>
      )}
      <View className="h-64 mx-5 rounded-2xl overflow-hidden border border-stone-200">
        <MapView
          style={{ flex: 1 }}
          initialRegion={{
            latitude: location?.latitude ?? -17.9243,
            longitude: location?.longitude ?? 25.8572,
            latitudeDelta: 0.02,
            longitudeDelta: 0.02,
          }}
        >
          <Polyline
            coordinates={[
              { latitude: -17.926, longitude: 25.855 },
              { latitude: -17.923, longitude: 25.858 },
              { latitude: -17.921, longitude: 25.861 },
            ]}
            strokeColor="#1B3B2B"
            strokeWidth={4}
          />
          <Marker
            coordinate={{ latitude: -17.923, longitude: 25.858 }}
            title="Elephant Herd Sighting"
            description="Reported 12m ago"
          />
          {sightings.map((sighting) => (
            <Marker
              key={sighting.id}
              coordinate={{
                latitude: Number(sighting.latitude),
                longitude: Number(sighting.longitude),
              }}
              title={`${sighting.species} sighting`}
              description={sighting.description || "Community wildlife report"}
              pinColor="#E87A24"
            />
          ))}
          {externalObservations.map((observation) => (
            <Marker
              key={`inaturalist-${observation.id}`}
              coordinate={{
                latitude: observation.latitude,
                longitude: observation.longitude,
              }}
              title={`${observation.species} (iNaturalist)`}
              description={`${observation.observedAt}${observation.obscured ? " • approximate public location" : ""}`}
              pinColor="#2563EB"
            />
          ))}
          {location && (
            <Marker
              coordinate={location}
              title="My current location"
              pinColor="#2F855A"
            />
          )}
        </MapView>
      </View>

      {/* Trail List */}
      <ScrollView className="px-5 pt-4">
        <Text className="text-xs font-bold uppercase text-stone-500 mb-3">
          Nearby Walking Trails
        </Text>
        {ROUTES.map((route) => (
          <TouchableOpacity
            key={route.id}
            className="bg-white p-4 rounded-2xl mb-3 border border-stone-200"
            onPress={() => openRoute(route.name)}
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
