import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  Alert,
} from "react-native";
import { ShieldCheck, ArrowLeft } from "lucide-react-native";
import { RootStackNavigationProp } from "../navigation/types";

interface ForgotPasswordScreenProps {
  navigation: RootStackNavigationProp;
}

export function ForgotPasswordScreen({
  navigation,
}: ForgotPasswordScreenProps) {
  const [email, setEmail] = useState("");

  const handleReset = () => {
    Alert.alert(
      "Reset Link Sent",
      "Check your inbox for password recovery instructions.",
    );
    navigation.goBack();
  };

  return (
    <SafeAreaView className="flex-1 bg-cream-50 px-6 pt-6">
      <TouchableOpacity
        onPress={() => navigation.goBack()}
        className="w-10 h-10 rounded-full bg-cream-100 items-center justify-center mb-8"
      >
        <ArrowLeft size={20} color="#1B3B2B" />
      </TouchableOpacity>

      {/* Replaces the green circle placeholder in your wireframe */}
      <View className="w-16 h-16 rounded-2xl bg-forest-100 items-center justify-center mb-5">
        <ShieldCheck size={32} color="#1B3B2B" />
      </View>

      <Text className="text-2xl font-extrabold text-forest-900">
        Forgot Password?
      </Text>
      <Text className="text-sm text-stone-600 mt-2 mb-6 leading-5">
        Enter the email linked to your WalkSafe account and we will send a
        recovery link.
      </Text>

      <Text className="text-xs font-bold uppercase text-stone-600 mb-1.5">
        Email Address
      </Text>
      <TextInput
        value={email}
        onChangeText={setEmail}
        placeholder="sarah.k@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        className="bg-white border border-stone-200 px-4 py-3.5 rounded-xl text-forest-900 mb-6"
      />

      <TouchableOpacity
        onPress={handleReset}
        className="bg-forest-900 py-4 rounded-xl items-center"
      >
        <Text className="text-base font-bold text-cream-50">
          Send Reset Link
        </Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}
