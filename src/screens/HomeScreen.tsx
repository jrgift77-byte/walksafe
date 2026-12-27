import React from "react";
import {
  View,
  Text,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  Share,
  Alert,
} from "react-native";
import { Camera, Map, Siren, Share2, Bell } from "lucide-react-native";
import * as Location from "expo-location";
import { QuickActionCard } from "../components/QuickActionCard";
import { AlertFeedCard, AlertItem } from "../components/AlertFeedCard";
import { MainTabNavigationProp } from "../navigation/types";
import { getUser } from "../services/session";

const RECENT_ALERTS: AlertItem[] = [
  {
    id: "1",
    species: "African Elephant Herd",
    location: "Zambezi River Trail",
    distance: "450m away",
    timeAgo: "12 mins ago",
    severity: "caution",
    severityLabel: "Caution",
    notes:
      "Herd of 6 elephants crossing near the lower watering hole. Keep at least 100m distance.",
  },
  {
    id: "2",
    species: "Cape Buffalo (Lone Bull)",
    location: "Acacia Ridge East",
    distance: "1.1 km away",
    timeAgo: "38 mins ago",
    severity: "danger",
    severityLabel: "High Risk",
    notes:
      "Lone bull spotted grazing near narrow footpath. Alternate northern loop recommended.",
  },
];

interface HomeScreenProps {
  navigation: MainTabNavigationProp;
}

export function HomeScreen({ navigation }: HomeScreenProps) {
  const user = getUser();

  const handleShareLocation = async () => {
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        throw new Error("Location permission is required to share your position.");
      }
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const { latitude, longitude } = position.coords;
      await Share.share({
        message: `My current WalkSafe location: https://maps.google.com/?q=${latitude},${longitude}\nCoordinates: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}\nPlease check current wildlife alerts before travelling.`,
      });
    } catch (error) {
      Alert.alert(
        "Location could not be shared",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-cream-50">
      <ScrollView className="px-5 pt-4" showsVerticalScrollIndicator={false}>
        <View className="bg-forest-900 rounded-3xl p-5 mb-6 border border-forest-800">
          <View className="flex-row items-center justify-between mb-5">
            <View>
              <Text className="text-xs font-bold uppercase tracking-widest text-forest-100">
                Your walking area
              </Text>
              <Text className="text-sm font-semibold text-cream-50 mt-1">
                Victoria Falls
              </Text>
            </View>
            <View className="flex-row items-center bg-savanna-100 rounded-full px-3 py-2">
              <View className="w-2 h-2 rounded-full bg-alert-amber mr-2" />
              <Text className="text-xs font-bold text-savanna-700">
                Alerts nearby
              </Text>
            </View>
          </View>
          <Text className="text-2xl font-extrabold text-cream-50">
            Hello, {user?.fullName || "WalkSafe member"}
          </Text>
          <Text className="text-sm text-forest-100 mt-1">
            Stay aware of trail conditions around you.
          </Text>
        </View>

        <Text className="text-xs font-bold uppercase tracking-widest text-savanna-700 mb-3">
          Your safety tools
        </Text>
        <View className="flex-row flex-wrap justify-between mb-4">
          <QuickActionCard
            title="Report Sighting"
            subtitle="Log wildlife & GPS"
            icon={<Camera size={22} color="#1B3B2B" />}
            onPress={() => navigation.getParent()?.navigate("ReportSighting")}
          />
          <QuickActionCard
            title="Check Safe Route"
            subtitle="Live trail hazards"
            icon={<Map size={22} color="#1B3B2B" />}
            onPress={() => navigation.getParent()?.navigate("PlanRoute")}
          />
          <QuickActionCard
            title="Emergency SOS"
            subtitle="Alert rangers now"
            variant="danger"
            icon={<Siren size={22} color="#FFFFFF" />}
            onPress={() => navigation.getParent()?.navigate("Emergency")}
          />
          <QuickActionCard
            title="Share Location"
            subtitle="Send live GPS link"
            icon={<Share2 size={22} color="#1B3B2B" />}
            onPress={handleShareLocation}
          />
        </View>

        {/* Savanna Alerts Feed */}
        <View className="flex-row items-center justify-between mb-3">
          <View className="flex-row items-center">
            <Bell size={16} color="#1B3B2B" />
            <Text className="text-sm font-bold uppercase tracking-wider text-stone-500 ml-1.5">
              Savanna Alerts
            </Text>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate("Alerts")}>
            <Text className="text-xs font-bold text-forest-900 underline">
              View All
            </Text>
          </TouchableOpacity>
        </View>

        {RECENT_ALERTS.map((item) => (
          <AlertFeedCard
            key={item.id}
            alert={item}
            onPress={() =>
              navigation
                .getParent()
                ?.navigate("WildlifeDetail", { species: item.species })
            }
          />
        ))}
        <View className="h-6" />
      </ScrollView>
    </SafeAreaView>
  );
}
