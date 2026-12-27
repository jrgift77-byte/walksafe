import React from "react";
import {
  Alert,
  SafeAreaView,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import {
  Bell,
  Bookmark,
  ChevronRight,
  LogOut,
  Settings as SettingsIcon,
  ShieldCheck,
} from "lucide-react-native";
import { clearSession, getUser } from "../services/session";

interface ProfileScreenProps {
  navigation: {
    getParent<T>(): T | undefined;
  };
}

type MenuRowProps = {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  onPress: () => void;
};

function MenuRow({ icon, title, subtitle, onPress }: MenuRowProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.75}
      className="flex-row items-center px-4 py-4"
    >
      <View className="w-10 h-10 rounded-full bg-forest-100 items-center justify-center mr-3">
        {icon}
      </View>
      <View className="flex-1">
        <Text className="text-sm font-bold text-forest-900">{title}</Text>
        <Text className="text-xs text-stone-500 mt-0.5">{subtitle}</Text>
      </View>
      <ChevronRight size={18} color="#A8A29E" />
    </TouchableOpacity>
  );
}

export function ProfileScreen({ navigation }: ProfileScreenProps) {
  const user = getUser();
  const initials =
    user?.fullName
      ?.split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "W";

  const navigateTo = (route: "SavedRoutes" | "Notifications" | "Settings") => {
    navigation
      .getParent<{ navigate: (routeName: "SavedRoutes" | "Notifications" | "Settings") => void }>()
      ?.navigate(route);
  };

  const signOut = () => {
    Alert.alert("Sign out", "Sign out of your WalkSafe account?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign out",
        style: "destructive",
        onPress: () => {
          void clearSession().then(() => {
            navigation
              .getParent<{ replace: (route: "SignIn") => void }>()
              ?.replace("SignIn");
          });
        },
      },
    ]);
  };

  return (
    <SafeAreaView className="flex-1 bg-cream-50">
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
      >
        <Text className="text-2xl font-extrabold text-forest-900 mb-5">
          Profile & safety
        </Text>

        <View className="bg-forest-900 rounded-3xl p-5 mb-5">
          <View className="flex-row items-center">
            <View className="w-16 h-16 rounded-full bg-cream-50 items-center justify-center mr-4">
              <Text className="text-xl font-extrabold text-forest-900">
                {initials}
              </Text>
            </View>
            <View className="flex-1">
              <Text className="text-lg font-bold text-cream-50">
                {user?.fullName || "WalkSafe member"}
              </Text>
              <Text className="text-xs text-forest-100 mt-1" numberOfLines={1}>
                {user?.email || "Safety profile"}
              </Text>
              <View className="flex-row items-center mt-2">
                <ShieldCheck size={14} color="#DDE8E1" />
                <Text className="text-[11px] font-semibold text-forest-100 ml-1.5">
                  WalkSafe member
                </Text>
              </View>
            </View>
          </View>
        </View>

        <View className="bg-white rounded-2xl border border-stone-200 overflow-hidden mb-5">
          <MenuRow
            icon={<Bookmark size={20} color="#1B3B2B" />}
            title="Saved routes"
            subtitle="Your preferred and bookmarked trails"
            onPress={() => navigateTo("SavedRoutes")}
          />
          <View className="h-px bg-stone-100 mx-4" />
          <MenuRow
            icon={<Bell size={20} color="#1B3B2B" />}
            title="Notifications"
            subtitle="Sightings, alerts and app updates"
            onPress={() => navigateTo("Notifications")}
          />
          <View className="h-px bg-stone-100 mx-4" />
          <MenuRow
            icon={<SettingsIcon size={20} color="#1B3B2B" />}
            title="Settings"
            subtitle="Alert, privacy and safety preferences"
            onPress={() => navigateTo("Settings")}
          />
        </View>

        <TouchableOpacity
          onPress={signOut}
          activeOpacity={0.75}
          className="bg-white border border-red-100 rounded-2xl px-4 py-4 flex-row items-center justify-center"
        >
          <LogOut size={18} color="#D93829" />
          <Text className="text-sm font-bold text-alert-red ml-2">Sign out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}
