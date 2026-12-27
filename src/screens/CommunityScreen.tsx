import React from "react";
import {
  SafeAreaView,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
  Image,
} from "react-native";
import { Camera, MapPin, MessageCircle, Users } from "lucide-react-native";
import {
  MainTabNavigationProp,
  RootStackNavigationProp,
} from "../navigation/types";

interface CommunityScreenProps {
  navigation: MainTabNavigationProp;
}

export function CommunityScreen({ navigation }: CommunityScreenProps) {
  const reportSighting = () => {
    navigation
      .getParent<RootStackNavigationProp>()
      ?.navigate("ReportSighting");
  };

  return (
    <SafeAreaView className="flex-1 bg-cream-50 px-5 pt-4">
      <View className="flex-row items-center mb-5">
        <View className="w-11 h-11 rounded-xl bg-forest-100 items-center justify-center mr-3">
          <Users size={22} color="#1B3B2B" />
        </View>
        <View>
          <Text className="text-2xl font-extrabold text-forest-900">
            Community
          </Text>
          <Text className="text-xs text-stone-500">
            Shared safety updates
          </Text>
        </View>
      </View>

      <TouchableOpacity
        onPress={reportSighting}
        className="bg-forest-900 rounded-2xl p-4 mb-4 flex-row items-center"
      >
        <Camera size={22} color="#FAF8F5" />
        <Text className="text-base font-bold text-cream-50 ml-3">
          Report a wildlife sighting
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() =>
          navigation.getParent<RootStackNavigationProp>()?.navigate("ChatInbox")
        }
        className="bg-white border border-cream-200 rounded-2xl p-4 mb-4 flex-row items-center shadow-sm"
      >
        <MessageCircle size={22} color="#1B3B2B" />
        <View className="flex-1 ml-3">
          <Text className="text-sm font-bold text-forest-900">
            Chat with WalkSafe members
          </Text>
          <Text className="text-xs text-stone-500 mt-0.5">
            Send a direct message and get replies
          </Text>
        </View>
      </TouchableOpacity>

      <ScrollView showsVerticalScrollIndicator={false}>
        {[
          {
            title: "Community member sighting",
            location: "Zambezi River Trail",
            text: "Two elephants moving north away from the walking route.",
            image: require("../../assets/walksafe/elephant.jpg"),
          },
          {
            title: "Ranger safety update",
            location: "Acacia Ridge",
            text: "Use the marked eastern loop while the southern path is closed.",
            image: require("../../assets/walksafe/lion.jpg"),
          },
        ].map((update) => (
          <View
            key={update.title}
            className="bg-white rounded-2xl p-4 mb-3 border border-cream-200 shadow-sm"
          >
            <Text className="text-base font-bold text-forest-900">
              {update.title}
            </Text>
            <View className="flex-row items-center mt-1 mb-2">
              <MapPin size={12} color="#78716C" />
              <Text className="text-xs text-stone-500 ml-1">
                {update.location}
              </Text>
            </View>
            <Text className="text-xs text-stone-600 leading-5">
              {update.text}
            </Text>
            <Image
              source={update.image}
              className="w-full h-40 rounded-xl mt-3"
              resizeMode="cover"
            />
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
