import React from "react";
import {
  NavigationContainer,
} from "@react-navigation/native";
import {
  createNativeStackNavigator,
} from "@react-navigation/native-stack";
import {
  createBottomTabNavigator,
} from "@react-navigation/bottom-tabs";
import {
  MainTabParamList,
  RootStackParamList,
} from "./types";
import { Home, Map, Bell, User, Route } from "lucide-react-native";

import { SignInScreen } from "../screens/SignInScreen";
import { SignUpScreen } from "../screens/SignUpScreen";
import { ForgotPasswordScreen } from "../screens/ForgotPasswordScreen";
import { SplashScreen } from "../screens/SplashScreen";
import { OnboardingScreen } from "../screens/OnboardingScreen";
import { HomeScreen } from "../screens/HomeScreen";
import { ExploreRoutesScreen } from "../screens/ExploreRoutesScreen";
import { LiveAlertsScreen } from "../screens/LiveAlertsScreen";
import { ProfileScreen } from "../screens/ProfileScreen";
import { ReportSightingScreen } from "../screens/ReportSightingScreen";
import { WildlifeDetailScreen } from "../screens/WildlifeDetailScreen";
import { SosActiveScreen } from "../screens/SosScreen";
import { PlanRouteScreen } from "../screens/PlanRouteScreen";
import { RouteDetailsScreen } from "../screens/RouteDetailsScreen";
import { SavedRoutesScreen } from "../screens/SavedRoutesScreen";
import { NotificationsScreen } from "../screens/NotificationsScreen";
import { SettingsScreen } from "../screens/SettingsScreen";
import { EmergencyScreen } from "../screens/EmergencyScreen";
import { ChatInboxScreen } from "../screens/ChatInboxScreen";
import { ChatConversationScreen } from "../screens/ChatConversationScreen";

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#1B3B2B",
        tabBarInactiveTintColor: "#78716C",
        tabBarStyle: {
          backgroundColor: "#F8F6F0",
          borderTopColor: "#DED7C8",
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarIcon: ({ color, size }) => <Home color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Map"
        component={ExploreRoutesScreen}
        options={{
          tabBarIcon: ({ color, size }) => <Map color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Alerts"
        component={LiveAlertsScreen}
        options={{
          tabBarIcon: ({ color, size }) => <Bell color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Routes"
        component={PlanRouteScreen as React.ComponentType<any>}
        options={{
          tabBarIcon: ({ color, size }) => <Route color={color} size={size} />,
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarIcon: ({ color, size }) => <User color={color} size={size} />,
        }}
      />
    </Tab.Navigator>
  );
}

export function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Splash"
        screenOptions={{ headerShown: false }}
      >
        <Stack.Screen name="Splash" component={SplashScreen} />
        <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        <Stack.Screen name="SignIn" component={SignInScreen} />
        <Stack.Screen name="SignUp" component={SignUpScreen} />
        <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
        <Stack.Screen name="MainTabs" component={MainTabs} />
        <Stack.Screen name="ReportSighting" component={ReportSightingScreen} />
        <Stack.Screen name="WildlifeDetail" component={WildlifeDetailScreen} />
        <Stack.Screen
          name="SosActive"
          component={SosActiveScreen}
          options={{ presentation: "fullScreenModal" }}
        />
        <Stack.Screen name="Emergency" component={EmergencyScreen} />
        <Stack.Screen name="ChatInbox" component={ChatInboxScreen} />
        <Stack.Screen
          name="ChatConversation"
          component={ChatConversationScreen}
        />
        <Stack.Screen name="PlanRoute" component={PlanRouteScreen} />
        <Stack.Screen name="RouteDetails" component={RouteDetailsScreen} />
        <Stack.Screen name="SavedRoutes" component={SavedRoutesScreen} />
        <Stack.Screen name="Notifications" component={NotificationsScreen} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
