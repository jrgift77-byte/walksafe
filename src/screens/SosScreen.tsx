import React, { useEffect, useState } from "react";
import { View, Text, SafeAreaView, TouchableOpacity } from "react-native";
import { Siren, Radio } from "lucide-react-native";
import { RootStackNavigationProp } from "../navigation/types";

interface SosActiveScreenProps {
  navigation: RootStackNavigationProp;
}

export function SosActiveScreen({ navigation }: SosActiveScreenProps) {
  const [countdown, setCountdown] = useState(5);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  return (
    <SafeAreaView className="flex-1 bg-alert-red px-6 justify-between py-10">
      <View className="items-center mt-6">
        <View className="w-20 h-20 rounded-full bg-white/20 items-center justify-center mb-4">
          <Siren size={42} color="#FFFFFF" />
        </View>
        <Text className="text-3xl font-black text-white tracking-wide">
          SOS ACTIVE
        </Text>
        <Text className="text-sm text-red-100 text-center mt-2">
          {countdown > 0
            ? `Broadcasting emergency GPS beacon to Park Rangers in ${countdown}s...`
            : "LIVE GPS BEACON TRANSMITTING TO RANGER DISPATCH"}
        </Text>
      </View>

      <View className="items-center justify-center">
        <View className="w-40 h-40 rounded-full border-4 border-white/40 items-center justify-center bg-white/10">
          <Text className="text-5xl font-black text-white">
            {countdown > 0 ? countdown : "LIVE"}
          </Text>
        </View>
        <View className="flex-row items-center mt-5 bg-black/20 px-4 py-2 rounded-full">
          <Radio size={16} color="#FFFFFF" />
          <Text className="text-xs font-bold text-white ml-2">
            Sharing Live Coordinates & Audio
          </Text>
        </View>
      </View>

      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => navigation.goBack()}
        className="bg-white py-4 rounded-2xl items-center"
      >
        <Text className="text-base font-extrabold text-alert-red">
          Cancel SOS
        </Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}
