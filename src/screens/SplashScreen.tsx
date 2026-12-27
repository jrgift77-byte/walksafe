import React, { useEffect } from "react";
import { Alert, Image, View } from "react-native";
import { RootStackNavigationProp } from "../navigation/types";
import { restoreSession } from "../services/session";

interface SplashScreenProps {
  navigation: RootStackNavigationProp;
}

export function SplashScreen({ navigation }: SplashScreenProps) {
  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const session = await restoreSession();
        if (active) {
          navigation.replace(session ? "MainTabs" : "Onboarding");
        }
      } catch (error) {
        Alert.alert(
          "Session restore failed",
          error instanceof Error ? error.message : "Unable to read saved session.",
        );
        if (active) {
          navigation.replace("Onboarding");
        }
      }
    }, 900);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [navigation]);

  return (
    <View className="flex-1 items-center justify-center bg-[#005E74] px-6">
      <Image
        source={require("../../assets/walksafe/walksafe-logo.jpeg")}
        resizeMode="contain"
        accessibilityLabel="WalkSafe, human-wildlife coexistence"
        style={{ width: 240, height: 240 }}
      />
    </View>
  );
}
