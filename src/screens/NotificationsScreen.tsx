import React from "react";
import { SafeAreaView, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { ArrowLeft, Bell, MapPin } from "lucide-react-native";
import { RootStackNavigationProp } from "../navigation/types";

interface NotificationsScreenProps {
  navigation: RootStackNavigationProp;
}

export function NotificationsScreen({ navigation }: NotificationsScreenProps) {
  const notifications = [
    ["Elephant activity nearby", "Zambezi River Trail • 12 min ago"],
    ["Route warning updated", "Acacia Ridge East • 38 min ago"],
    ["Sighting report status", "Your report is under ranger review."],
  ];

  return (
    <SafeAreaView className="flex-1 bg-cream-50 px-5 pt-4">
      <View className="flex-row items-center mb-5">
        <TouchableOpacity onPress={() => navigation.goBack()} className="mr-3">
          <ArrowLeft size={22} color="#1B3B2B" />
        </TouchableOpacity>
        <Text className="text-xl font-extrabold text-forest-900">
          Notifications
        </Text>
      </View>
      <ScrollView>
        {notifications.map(([title, detail]) => (
          <View key={title} className="bg-white rounded-2xl p-4 mb-3 border border-stone-200 flex-row">
            <View className="w-10 h-10 rounded-full bg-forest-100 items-center justify-center mr-3">
              {title === "Route warning updated" ? (
                <MapPin size={18} color="#1B3B2B" />
              ) : (
                <Bell size={18} color="#1B3B2B" />
              )}
            </View>
            <View className="flex-1">
              <Text className="text-sm font-bold text-forest-900">{title}</Text>
              <Text className="text-xs text-stone-500 mt-1">{detail}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
