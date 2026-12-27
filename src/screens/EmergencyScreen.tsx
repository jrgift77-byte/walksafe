import React, { useState } from "react";
import { Alert, Linking, SafeAreaView, Share, Text, TouchableOpacity, View } from "react-native";
import { ArrowLeft, Phone, Siren, Share2 } from "lucide-react-native";
import * as Location from "expo-location";
import { RootStackNavigationProp } from "../navigation/types";
import { api } from "../services/api";

interface EmergencyScreenProps {
  navigation: RootStackNavigationProp;
}

export function EmergencyScreen({ navigation }: EmergencyScreenProps) {
  const [submitting, setSubmitting] = useState(false);
  const [sharingLocation, setSharingLocation] = useState(false);

  const activateEmergency = async () => {
    setSubmitting(true);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      let latitude: number | null = null;
      let longitude: number | null = null;
      if (permission.granted) {
        const position = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });
        latitude = position.coords.latitude;
        longitude = position.coords.longitude;
      }
      await api.createEmergencyReport({
        latitude,
        longitude,
        description: "User activated the WalkSafe SOS action",
      });
      navigation.navigate("SosActive");
    } catch (error) {
      Alert.alert(
        "SOS could not be recorded",
        error instanceof Error ? error.message : "Unable to save the emergency report.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const shareLocation = async () => {
    setSharingLocation(true);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        throw new Error("Location permission is required to share your position.");
      }
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      const { latitude, longitude } = position.coords;
      await Share.share({
        message: `My WalkSafe emergency location: https://maps.google.com/?q=${latitude},${longitude}\nCoordinates: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}\nPlease contact me and assist if needed.`,
      });
    } catch (error) {
      Alert.alert(
        "Location could not be shared",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setSharingLocation(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-cream-50 px-5 pt-4">
      <View className="flex-row items-center mb-6">
        <TouchableOpacity onPress={() => navigation.goBack()} className="mr-3">
          <ArrowLeft size={22} color="#1B3B2B" />
        </TouchableOpacity>
        <Text className="text-xl font-extrabold text-forest-900">Emergency</Text>
      </View>

      <TouchableOpacity
        onPress={activateEmergency}
        disabled={submitting}
        className="bg-alert-red rounded-2xl p-5 mb-4 flex-row items-center"
      >
        <Siren size={28} color="#FFFFFF" />
        <View className="ml-3 flex-1">
          <Text className="text-lg font-extrabold text-white">Activate SOS</Text>
          <Text className="text-xs text-red-100">Broadcast live emergency status</Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => Linking.openURL("tel:+263771234567")}
        className="bg-white border border-stone-200 rounded-2xl p-4 mb-3 flex-row items-center"
      >
        <Phone size={22} color="#1B3B2B" />
        <View className="ml-3">
          <Text className="text-sm font-bold text-forest-900">Call emergency contact</Text>
          <Text className="text-xs text-stone-500">+263 77 123 4567</Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={shareLocation}
        disabled={sharingLocation}
        className="bg-white border border-stone-200 rounded-2xl p-4 flex-row items-center"
      >
        <Share2 size={22} color="#1B3B2B" />
        <View className="ml-3">
          <Text className="text-sm font-bold text-forest-900">
            {sharingLocation ? "Getting location..." : "Share location"}
          </Text>
          <Text className="text-xs text-stone-500">Send a map link with your coordinates</Text>
        </View>
      </TouchableOpacity>
    </SafeAreaView>
  );
}
