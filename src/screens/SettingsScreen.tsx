import React, { useEffect, useState } from "react";
import { Alert, SafeAreaView, Switch, Text, TouchableOpacity, View } from "react-native";
import { ArrowLeft } from "lucide-react-native";
import { RootStackNavigationProp } from "../navigation/types";
import { api } from "../services/api";

interface SettingsScreenProps {
  navigation: RootStackNavigationProp;
}

export function SettingsScreen({ navigation }: SettingsScreenProps) {
  const [pushAlerts, setPushAlerts] = useState(true);
  const [smsAlerts, setSmsAlerts] = useState(false);
  const [alertSound, setAlertSound] = useState(true);
  const [preciseLocation, setPreciseLocation] = useState(false);

  useEffect(() => {
    api
      .getPreferences()
      .then((preferences) => {
        setPushAlerts(preferences.push_enabled);
        setSmsAlerts(preferences.sms_enabled);
        setAlertSound(preferences.sound_enabled);
        setPreciseLocation(preferences.location_sharing);
      })
      .catch((error: unknown) => {
        Alert.alert(
          "Settings unavailable",
          error instanceof Error ? error.message : "Unable to load saved preferences.",
        );
      });
  }, []);

  const savePreferences = async (
    nextPush: boolean,
    nextSms: boolean,
    nextSound: boolean,
    nextLocation: boolean,
  ) => {
    try {
      await api.updatePreferences({
        pushEnabled: nextPush,
        smsEnabled: nextSms,
        soundEnabled: nextSound,
        locationSharing: nextLocation,
      });
    } catch (error) {
      Alert.alert(
        "Settings not saved",
        error instanceof Error ? error.message : "Unable to update preferences.",
      );
    }
  };

  const settings = [
    ["Push notifications", pushAlerts, setPushAlerts],
    ["SMS alerts", smsAlerts, setSmsAlerts],
    ["Alert sound", alertSound, setAlertSound],
    ["Share precise location", preciseLocation, setPreciseLocation],
  ] as const;

  return (
    <SafeAreaView className="flex-1 bg-cream-50 px-5 pt-4">
      <View className="flex-row items-center mb-6">
        <TouchableOpacity onPress={() => navigation.goBack()} className="mr-3">
          <ArrowLeft size={22} color="#1B3B2B" />
        </TouchableOpacity>
        <Text className="text-xl font-extrabold text-forest-900">Settings</Text>
      </View>
      {settings.map(([label, value, setValue]) => (
        <View key={label} className="bg-white rounded-2xl px-4 py-3 mb-3 border border-stone-200 flex-row items-center justify-between">
          <Text className="text-sm font-semibold text-forest-900">{label}</Text>
          <Switch
            value={value}
            onValueChange={(nextValue) => {
              setValue(nextValue);
              savePreferences(
                label === "Push notifications" ? nextValue : pushAlerts,
                label === "SMS alerts" ? nextValue : smsAlerts,
                label === "Alert sound" ? nextValue : alertSound,
                label === "Share precise location" ? nextValue : preciseLocation,
              );
            }}
            trackColor={{ false: "#D6D3D1", true: "#244D38" }}
            thumbColor="#FFFFFF"
          />
        </View>
      ))}
      <Text className="text-xs text-stone-500 mt-3 leading-5">
        Precise location is only shared when you choose to report a sighting or
        activate an emergency action.
      </Text>
    </SafeAreaView>
  );
}
