import React from "react";
import {
  View,
  Text,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  Image,
} from "react-native";
import { ArrowLeft, ShieldAlert } from "lucide-react-native";
import { StatusBadge } from "../components/StatusBadge";
import { RouteProp } from "@react-navigation/native";
import {
  RootStackParamList,
  RootStackNavigationProp,
} from "../navigation/types";

interface WildlifeDetailScreenProps {
  route: RouteProp<RootStackParamList, "WildlifeDetail">;
  navigation: RootStackNavigationProp;
}

export function WildlifeDetailScreen({
  route,
  navigation,
}: WildlifeDetailScreenProps) {
  const species = route.params?.species || "African Elephant";
  const wildlifeImage = /lion/i.test(species)
    ? require("../../assets/walksafe/lion.jpg")
    : require("../../assets/walksafe/elephant.jpg");

  return (
    <SafeAreaView className="flex-1 bg-cream-50">
      <ScrollView className="px-5 pt-4">
        <TouchableOpacity onPress={() => navigation.goBack()} className="mb-4">
          <ArrowLeft size={22} color="#1B3B2B" />
        </TouchableOpacity>

        <View className="bg-forest-900 rounded-2xl p-5 mb-5">
          <Image
            source={wildlifeImage}
            className="w-full h-44 rounded-xl mb-4"
            resizeMode="cover"
          />
          <View className="flex-row justify-between items-center mb-2">
            <Text className="text-2xl font-extrabold text-cream-50">
              {species}
            </Text>
            <StatusBadge label="High Caution" level="caution" />
          </View>
          <Text className="text-xs text-forest-100">
            Minimum Safe Distance: 100 meters (330 ft)
          </Text>
        </View>

        <View className="bg-white rounded-2xl p-4 border border-stone-200 mb-4">
          <View className="flex-row items-center mb-2">
            <ShieldAlert size={18} color="#E87A24" />
            <Text className="text-base font-bold text-forest-900 ml-2">
              If Encountered on Foot
            </Text>
          </View>
          <Text className="text-xs text-stone-600 leading-5 mb-2">
            • Stop immediately and stay calm. Never run or turn your back.
          </Text>
          <Text className="text-xs text-stone-600 leading-5 mb-2">
            • Check wind direction and move slowly downwind behind solid cover.
          </Text>
          <Text className="text-xs text-stone-600 leading-5">
            • Watch for warning signs: flared ears, head shaking, or mock
            charges.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
