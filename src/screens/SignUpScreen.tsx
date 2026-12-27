import React, { useState } from "react";
import {
  Alert,
  SafeAreaView,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Eye, EyeOff } from "lucide-react-native";
import { RootStackNavigationProp } from "../navigation/types";
import { api } from "../services/api";
import { setSession } from "../services/session";

interface SignUpScreenProps {
  navigation: RootStackNavigationProp;
}

export function SignUpScreen({ navigation }: SignUpScreenProps) {
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSignUp = async () => {
    const cleanName = name.trim();
    const cleanContact = contact.trim();
    if (!cleanName || !cleanContact || !password) {
      Alert.alert("Create account", "Enter your name, email or phone, and password.");
      return;
    }
    if (password.length < 8) {
      Alert.alert("Create account", "Use at least 8 characters for your password.");
      return;
    }

    setSubmitting(true);
    try {
      const isEmail = cleanContact.includes("@");
      const response = await api.register({
        fullName: cleanName,
        email: isEmail ? cleanContact : "",
        phone: isEmail ? "" : cleanContact,
        password,
        emergencyPhone: "",
      });
      await setSession(response.token, {
        id: response.user.id,
        fullName: response.user.full_name,
        email: response.user.email,
        phone: response.user.phone,
      });
      navigation.replace("MainTabs");
    } catch (error) {
      Alert.alert(
        "Account creation failed",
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
          <Text className="text-2xl font-extrabold text-forest-900">
            Create account
          </Text>
          <Text className="text-sm text-stone-500 mt-1 mb-5">
            Three details and you are ready to go.
          </Text>

          <Text className="text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
            Full name
          </Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Your name"
            placeholderTextColor="#78716C"
            autoCapitalize="words"
            autoComplete="name"
            maxLength={120}
            className="bg-cream-50 text-forest-900 px-4 py-3.5 rounded-xl border border-cream-200 mb-4"
          />

          <Text className="text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
            Email or phone
          </Text>
          <TextInput
            value={contact}
            onChangeText={setContact}
            placeholder="Email or phone number"
            placeholderTextColor="#78716C"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType={contact.includes("@") ? "email-address" : "default"}
            maxLength={255}
            className="bg-cream-50 text-forest-900 px-4 py-3.5 rounded-xl border border-cream-200 mb-4"
          />

          <Text className="text-xs font-semibold uppercase tracking-wider text-stone-600 mb-1.5">
            Password
          </Text>
          <View className="flex-row items-center bg-cream-50 rounded-xl border border-cream-200 mb-6">
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="At least 8 characters"
              placeholderTextColor="#78716C"
              secureTextEntry={!showPassword}
              autoComplete="new-password"
              maxLength={128}
              className="flex-1 text-forest-900 px-4 py-3.5"
            />
            <TouchableOpacity
              onPress={() => setShowPassword((visible) => !visible)}
              className="px-4 py-3"
              accessibilityLabel={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <EyeOff size={20} color="#57534E" />
              ) : (
                <Eye size={20} color="#57534E" />
              )}
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={handleSignUp}
            disabled={submitting}
            activeOpacity={0.85}
            className={`py-4 rounded-xl items-center ${submitting ? "bg-stone-400" : "bg-forest-900"}`}
          >
            <Text className="text-base font-bold text-cream-50">
              {submitting ? "Creating account..." : "Create account"}
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          onPress={() => navigation.navigate("SignIn")}
          className="mt-6 items-center"
        >
          <Text className="text-sm text-stone-600">
            Already registered?{" "}
            <Text className="font-bold text-forest-900 underline">Sign in</Text>
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}
