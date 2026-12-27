import React, { useState } from "react";
import {
  View,
  Text,
  SafeAreaView,
  TouchableOpacity,
  TextInput,
  Alert,
  Image,
} from "react-native";
import { Camera, MapPin, ArrowLeft } from "lucide-react-native";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { api } from "../services/api";

const SPECIES = ["Elephant", "Lion", "Buffalo", "Leopard", "Hippo", "Snake"];

interface ReportSightingScreenProps {
  navigation: {
    goBack: () => void;
  };
}

export function ReportSightingScreen({
  navigation,
}: ReportSightingScreenProps) {
  const [selectedSpecies, setSelectedSpecies] = useState("Elephant");
  const [notes, setNotes] = useState("");
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const pickPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
    });
    if (!result.canceled) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const submitReport = async () => {
    setSubmitting(true);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        throw new Error(
          "Location permission is needed to attach a reliable position to a sighting.",
        );
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      await api.createSighting({
        species: selectedSpecies,
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        description: notes.trim(),
      });
      Alert.alert(
        "Sighting Reported",
        `${selectedSpecies} alert broadcasted to nearby walkers.`,
      );
      navigation.goBack();
    } catch (error) {
      Alert.alert(
        "Report failed",
        error instanceof Error ? error.message : "Unable to save the sighting.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const h = React.createElement;

  return h(
    SafeAreaView,
    { className: "flex-1 bg-cream-50 px-5 pt-4" },
    h(
      View,
      { className: "flex-row items-center mb-6" },
      h(
        TouchableOpacity,
        { onPress: () => navigation.goBack(), className: "mr-3" },
        h(ArrowLeft, { size: 22, color: "#1B3B2B" }),
      ),
      h(
        Text,
        { className: "text-xl font-extrabold text-forest-900" },
        "Report Wildlife Sighting",
      ),
    ),
    h(
      Text,
      { className: "text-xs font-bold uppercase text-stone-500 mb-2" },
      "Select Animal",
    ),
    h(
      View,
      { className: "flex-row flex-wrap gap-2 mb-5" },
      ...SPECIES.map((animal) =>
        h(
          TouchableOpacity,
          {
            key: animal,
            onPress: () => setSelectedSpecies(animal),
            className: `px-4 py-2.5 rounded-xl border ${
              selectedSpecies === animal
                ? "bg-forest-900 border-forest-900"
                : "bg-white border-stone-200"
            }`,
          },
          h(
            Text,
            {
              className: `text-xs font-bold ${
                selectedSpecies === animal
                  ? "text-cream-50"
                  : "text-forest-900"
              }`,
            },
            animal,
          ),
        ),
      ),
    ),
    h(
      View,
      {
        className:
          "bg-forest-100 p-3.5 rounded-xl flex-row items-center mb-5",
      },
      h(MapPin, { size: 18, color: "#1B3B2B" }),
      h(
        Text,
        { className: "text-xs font-semibold text-forest-900 ml-2" },
        "Current GPS location is requested when you submit the report",
      ),
    ),
    h(
      TouchableOpacity,
      {
        onPress: pickPhoto,
        className:
          "bg-white border border-dashed border-stone-300 rounded-2xl p-5 items-center mb-5",
      },
      photoUri
        ? h(Image, {
            source: { uri: photoUri },
            className: "w-full h-36 rounded-xl",
            resizeMode: "cover",
          })
        : h(Image, {
            source: require("../../assets/walksafe/elephant.jpg"),
            className: "w-full h-36 rounded-xl mb-3",
            resizeMode: "cover",
          }),
      photoUri ? null : h(Camera, { size: 24, color: "#1B3B2B" }),
      h(
        Text,
        { className: "text-xs font-bold text-forest-900 mt-2" },
        photoUri ? "Photo Attached ✓" : "Attach Photo Evidence (Optional)",
      ),
    ),
    h(
      Text,
      { className: "text-xs font-bold uppercase text-stone-500 mb-1.5" },
      "Behavior / Notes",
    ),
    h(TextInput, {
      value: notes,
      onChangeText: setNotes,
      placeholder: "e.g., Herd of 4 moving north near the bridge...",
      multiline: true,
      className:
        "bg-white border border-stone-200 rounded-xl p-3.5 h-24 text-forest-900 mb-6",
    }),
    h(
      TouchableOpacity,
      {
        onPress: submitReport,
        disabled: submitting,
        className: "bg-alert-orange py-4 rounded-xl items-center",
      },
      h(
        Text,
        { className: "text-base font-bold text-white" },
        submitting ? "Broadcasting..." : "Broadcast Safety Alert",
      ),
    ),
  );
}
