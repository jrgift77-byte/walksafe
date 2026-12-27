import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  ScrollView,
} from "react-native";
import { RootStackNavigationProp } from "../navigation/types";
import { api } from "../services/api";
import { setSession } from "../services/session";

interface SignInScreenProps {
  navigation: RootStackNavigationProp;
}

export function SignInScreen({ navigation }: SignInScreenProps) {
  const [loginContact, setLoginContact] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSignIn = async () => {
    const contact = loginContact.trim();
    if (!contact || !password) {
      Alert.alert("Sign in", "Enter your email or phone number and password.");
      return;
    }

    setSubmitting(true);
    try {
      const isEmail = contact.includes("@");
      const response = await api.login(
        isEmail ? { email: contact, password } : { phone: contact, password },
      );
      await setSession(response.token, response.user);
      navigation.replace("MainTabs");
    } catch (error) {
      Alert.alert(
        "Sign in failed",
        error instanceof Error ? error.message : "Unable to connect to WalkSafe.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-cream-50">
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "center",
          width: "100%",
          maxWidth: 560,
          alignSelf: "center",
          paddingHorizontal: 24,
          paddingVertical: 32,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <View className="items-center mb-7">
          <Text className="text-3xl font-extrabold tracking-wide text-[#005E74]">
            WALKSAFE
          </Text>
          <Text className="text-xs font-semibold tracking-widest text-stone-500 mt-1">
            STAY AWARE. STAY SAFE.
          </Text>
        </View>

        <View className="bg-white rounded-3xl border border-cream-200 p-5 shadow-sm">
          <Text className="text-xl font-extrabold text-forest-900 mb-1">
            Welcome back
          </Text>
          <Text className="text-sm text-stone-500 mb-5">
            Sign in to check your area and saved routes.
          </Text>
          <View>
            <Text className="text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
              Email or phone
            </Text>
            <TextInput
              value={loginContact}
              onChangeText={setLoginContact}
              placeholder="Email or phone number"
              placeholderTextColor="#78716C"
              keyboardType={loginContact.includes("@") ? "email-address" : "default"}
              autoCapitalize="none"
              autoComplete="email"
              className="bg-cream-50 text-forest-900 px-4 py-3.5 rounded-xl border border-cream-200"
            />
          </View>

          <View className="mt-4">
            <Text className="text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
              Password
            </Text>
            <View className="flex-row items-center bg-cream-50 rounded-xl border border-cream-200">
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                placeholderTextColor="#78716C"
                secureTextEntry={!showPassword}
                autoComplete="current-password"
                className="flex-1 text-forest-900 px-4 py-3.5"
              />
              <TouchableOpacity
                onPress={() => setShowPassword((visible) => !visible)}
                className="px-4 py-3"
              >
                <Text className="text-xs font-bold text-forest-900">
                  {showPassword ? "Hide" : "Show"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            onPress={() => navigation.navigate("ForgotPassword")}
            className="self-end mt-2"
          >
            <Text className="text-xs font-semibold text-savanna-700">
              Forgot Password?
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.9}
            onPress={handleSignIn}
            disabled={submitting}
            className="bg-forest-900 py-4 rounded-xl items-center mt-6"
          >
            <Text className="text-base font-bold text-cream-50">
              {submitting ? "Signing In..." : "Sign In"}
            </Text>
          </TouchableOpacity>
        </View>

        <View className="flex-row justify-center mt-8">
          <Text className="text-sm text-stone-600">
            {"Don't have an account? "}
          </Text>
          <TouchableOpacity onPress={() => navigation.navigate("SignUp")}>
            <Text className="text-sm font-bold text-forest-900 underline">
              Create Account
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
