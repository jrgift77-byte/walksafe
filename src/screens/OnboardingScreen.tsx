import React, { useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { Bell, Map, ShieldAlert } from "lucide-react-native";
import { RootStackNavigationProp } from "../navigation/types";

interface OnboardingScreenProps {
  navigation: RootStackNavigationProp;
}

const STEPS = [
  {
    title: "Know the risks nearby",
    text: "View live wildlife alerts and clearly marked safer areas.",
    icon: Bell,
  },
  {
    title: "Choose a safer route",
    text: "Check trail warnings before your journey begins.",
    icon: Map,
  },
  {
    title: "Get help quickly",
    text: "Share your location and reach emergency contacts when it matters.",
    icon: ShieldAlert,
  },
];

export function OnboardingScreen({ navigation }: OnboardingScreenProps) {
  const [step, setStep] = useState(0);
  const current = STEPS[step];
  const Icon = current.icon;

  const continueOnboarding = () => {
    if (step < STEPS.length - 1) {
      setStep((currentStep) => currentStep + 1);
      return;
    }

    navigation.replace("SignUp");
  };

  return (
    <View className="flex-1 bg-cream-50 px-6">
      <View className="w-full max-w-lg self-center flex-1 justify-between py-5">
        <View className="items-center">
          <Text className="text-3xl font-extrabold tracking-wide text-[#005E74]">
            WALKSAFE
          </Text>
          <Text className="text-xs font-semibold tracking-widest text-stone-500 mt-1">
            STAY AWARE. STAY SAFE.
          </Text>
        </View>

        <View className="items-center py-4">
          <View className="w-20 h-20 rounded-[28px] bg-forest-100 border border-cream-200 items-center justify-center mb-5">
            <Icon size={48} color="#1B3B2B" />
          </View>
          <Text className="text-xs font-bold uppercase tracking-[2px] text-savanna-700 mb-3">
            Safer journeys start here
          </Text>
          <Text className="text-3xl font-extrabold text-forest-900 text-center">
            {current.title}
          </Text>
          <Text className="text-base text-stone-600 text-center mt-3 leading-6 max-w-sm">
            {current.text}
          </Text>
          <View className="w-full max-w-xs flex-row mt-6">
            {STEPS.map((_, index) => (
              <View
                key={index}
                className={`flex-1 h-1.5 rounded-full mx-1 ${
                  index <= step ? "bg-forest-800" : "bg-cream-200"
                }`}
              />
            ))}
          </View>
          <Text className="text-xs text-stone-500 mt-2">
            STEP {step + 1} OF {STEPS.length}
          </Text>
        </View>

        <TouchableOpacity
          onPress={continueOnboarding}
          activeOpacity={0.88}
          className="w-full bg-forest-900 py-4 rounded-2xl items-center shadow-sm"
        >
          <Text className="text-base font-bold text-cream-50">
            {step === STEPS.length - 1 ? "Get Started" : "Continue"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
