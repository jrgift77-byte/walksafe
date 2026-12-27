import React from "react";
import { SafeAreaView, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { ArrowLeft, MapPin } from "lucide-react-native";
import { RootStackNavigationProp } from "../navigation/types";

interface SavedRoutesScreenProps {
  navigation: RootStackNavigationProp;
}

export function SavedRoutesScreen({ navigation }: SavedRoutesScreenProps) {
  const routes = [
    ["Zambezi Gorge Viewpoint Loop", "2.4 km"],
    ["Acacia Ridge Savanna Walk", "4.1 km"],
  ];

  return (
    <SafeAreaView className="flex-1 bg-cream-50 px-5 pt-4">
      <View className="flex-row items-center mb-5">
        <TouchableOpacity onPress={() => navigation.goBack()} className="mr-3">
          <ArrowLeft size={22} color="#1B3B2B" />
        </TouchableOpacity>
        <Text className="text-xl font-extrabold text-forest-900">
          Saved Routes
        </Text>
      </View>
      <ScrollView>
        {routes.map(([name, distance]) => (
          <TouchableOpacity
            key={name}
            onPress={() => navigation.navigate("RouteDetails", { routeName: name })}
            className="bg-white rounded-2xl p-4 mb-3 border border-stone-200"
          >
            <View className="flex-row items-center mb-2">
              <MapPin size={18} color="#1B3B2B" />
              <Text className="text-base font-bold text-forest-900 ml-2">
                {name}
              </Text>
            </View>
            <Text className="text-xs text-stone-500">{distance}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
