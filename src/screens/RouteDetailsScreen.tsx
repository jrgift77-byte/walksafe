import React, { useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { RouteProp } from "@react-navigation/native";
import { ArrowLeft, Bookmark, ShieldCheck, TriangleAlert } from "lucide-react-native";
import {
  RootStackNavigationProp,
  RootStackParamList,
} from "../navigation/types";

interface RouteDetailsScreenProps {
  route: RouteProp<RootStackParamList, "RouteDetails">;
  navigation: RootStackNavigationProp;
}

export function RouteDetailsScreen({
  route,
  navigation,
}: RouteDetailsScreenProps) {
  const [saved, setSaved] = useState(false);

  return (
    <SafeAreaView className="flex-1 bg-cream-50">
      <ScrollView className="px-5 pt-4">
        <View className="flex-row items-center mb-5">
          <TouchableOpacity onPress={() => navigation.goBack()} className="mr-3">
            <ArrowLeft size={22} color="#1B3B2B" />
          </TouchableOpacity>
          <Text className="text-xl font-extrabold text-forest-900 flex-1">
            Route Details
          </Text>
          <TouchableOpacity
            onPress={() => setSaved((current) => !current)}
            className="w-10 h-10 rounded-full bg-cream-100 items-center justify-center"
          >
            <Bookmark
              size={20}
              color="#1B3B2B"
              fill={saved ? "#1B3B2B" : "none"}
            />
          </TouchableOpacity>
        </View>

        <View className="bg-forest-900 rounded-2xl p-5 mb-4">
          <Text className="text-xl font-extrabold text-cream-50 mb-2">
            {route.params.routeName}
          </Text>
          <Text className="text-xs text-forest-100">
            2.4 km • 35 min • Moderate difficulty
          </Text>
        </View>

        <View className="bg-white rounded-2xl p-4 border border-stone-200 mb-4">
          <View className="flex-row items-center mb-2">
            <ShieldCheck size={20} color="#2F855A" />
            <Text className="text-base font-bold text-forest-900 ml-2">
              Risk assessment
            </Text>
          </View>
          <Text className="text-sm font-bold text-amber-700 mb-1">
            Moderate risk
          </Text>
          <Text className="text-xs text-stone-600 leading-5">
            Elephant activity was reported nearby 12 minutes ago. Keep the
            marked route and remain 100 metres from wildlife.
          </Text>
        </View>

        <View className="bg-white rounded-2xl p-4 border border-stone-200 mb-5">
          <View className="flex-row items-center mb-2">
            <TriangleAlert size={20} color="#E87A24" />
            <Text className="text-base font-bold text-forest-900 ml-2">
              Before you go
            </Text>
          </View>
          {[
            "Travel with a companion where possible.",
            "Avoid restricted or recently closed sections.",
            "Carry water and keep a charged phone.",
          ].map((item) => (
            <Text key={item} className="text-xs text-stone-600 leading-5 mb-1">
              • {item}
            </Text>
          ))}
        </View>

        {saved && (
          <View className="bg-forest-100 rounded-xl p-3 mb-5">
            <Text className="text-xs font-bold text-forest-900 text-center">
              Route saved to your profile
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
