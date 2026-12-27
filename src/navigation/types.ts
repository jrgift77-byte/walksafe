import { NavigatorScreenParams } from "@react-navigation/native";

export type MainTabParamList = {
  Home: undefined;
  Map: undefined;
  Routes: undefined;
  Alerts: undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  Splash: undefined;
  Onboarding: undefined;
  SignIn: undefined;
  SignUp: undefined;
  ForgotPassword: undefined;
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  ReportSighting: undefined;
  WildlifeDetail: { species: string };
  SosActive: undefined;
  PlanRoute: undefined;
  RouteDetails: { routeName: string };
  SavedRoutes: undefined;
  Notifications: undefined;
  Settings: undefined;
  Emergency: undefined;
  ChatInbox: undefined;
  ChatConversation: { conversationId: string; title: string };
};

type NavigationArgs<ParamList, RouteName extends keyof ParamList> =
  undefined extends ParamList[RouteName]
    ? [params?: ParamList[RouteName]]
    : [params: ParamList[RouteName]];

export interface RootStackNavigationProp {
  navigate<RouteName extends keyof RootStackParamList>(
    routeName: RouteName,
    ...args: NavigationArgs<RootStackParamList, RouteName>
  ): void;
  replace<RouteName extends keyof RootStackParamList>(
    routeName: RouteName,
    ...args: NavigationArgs<RootStackParamList, RouteName>
  ): void;
  goBack(): void;
  getParent<T = RootStackNavigationProp>(): T | undefined;
}

export type MainTabNavigationProp = Omit<
  RootStackNavigationProp,
  "navigate" | "replace"
> & {
  navigate<RouteName extends keyof MainTabParamList>(
    routeName: RouteName,
    ...args: NavigationArgs<MainTabParamList, RouteName>
  ): void;
  navigate<RouteName extends keyof RootStackParamList>(
    routeName: RouteName,
    ...args: NavigationArgs<RootStackParamList, RouteName>
  ): void;
};
