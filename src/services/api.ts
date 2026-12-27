import { Platform } from "react-native";
import { getToken } from "./session";

const configuredUrl = process.env.EXPO_PUBLIC_API_URL;
const packagerHost =
  process.env.EXPO_PACKAGER_HOSTNAME ||
  process.env.REACT_NATIVE_PACKAGER_HOSTNAME;
const deviceApiUrl =
  packagerHost && Platform.OS !== "web"
    ? `http://${packagerHost.split(":")[0]}:4000/api`
    : null;
const loopbackUrl =
  /^https?:\/\/(?:localhost|127(?:\.\d{1,3}){3})(?:[:/]|$)/i.test(
    configuredUrl || "",
  );

export const API_URL = (
  (configuredUrl && !(loopbackUrl && Platform.OS !== "web")) ||
  deviceApiUrl ||
  (Platform.OS === "android"
    ? "http://10.0.2.2:4000/api"
    : "http://localhost:4000/api")
).replace(/\/+$/, "");

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error(
      `Could not connect to WalkSafe API at ${API_URL}. Check the backend and API URL.`,
    );
  }
  const contentType = response.headers.get("content-type") || "";
  const body = contentType.includes("application/json")
    ? await response.json()
    : null;

  if (!response.ok) {
    throw new Error(
      body?.error ||
        `Request failed (${response.status}) at ${API_URL}${path}`,
    );
  }

  return body as T;
}

export const api = {
  register: (payload: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    emergencyPhone: string;
  }) =>
    request<{
      token: string;
      user: {
        id: string;
        full_name: string;
        email: string | null;
        phone: string | null;
      };
    }>("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  login: (payload: { email?: string; phone?: string; password: string }) =>
    request<{
      token: string;
      user: {
        id: string;
        fullName: string;
        email: string | null;
        phone: string | null;
      };
    }>("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getCurrentUser: () =>
    request<{
      id: string;
      fullName: string;
      email: string | null;
      phone: string | null;
    }>("/auth/me"),
  createSighting: (payload: {
    species: string;
    latitude: number;
    longitude: number;
    description: string;
  }) =>
    request<{ id: string }>("/sightings", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  createEmergencyReport: (payload: {
    latitude: number | null;
    longitude: number | null;
    description: string;
  }) =>
    request<{ id: string }>("/emergency-reports", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getSightings: () =>
    request<{
      id: string;
      latitude: number;
      longitude: number;
      species: string;
      description: string | null;
      sighted_at: string;
    }[]>("/sightings"),
  getINaturalistObservations: (params?: {
    species?: string;
    latitude?: number;
    longitude?: number;
    radius?: number;
    area?: "custom" | "chidobe" | "local";
  }) => {
    const query = new URLSearchParams();
    if (params?.species) query.set("species", params.species);
    if (
      typeof params?.latitude === "number" &&
      typeof params?.longitude === "number"
    ) {
      query.set("latitude", String(params.latitude));
      query.set("longitude", String(params.longitude));
    }
    if (params?.radius) query.set("radius", String(params.radius));
    if (params?.area) query.set("area", params.area);
    return request<{
      source: "iNaturalist";
      area?: string;
      areas?: string[];
      disclaimer: string;
      observations: {
        id: string;
        species: string;
        scientificName: string | null;
        latitude: number;
        longitude: number;
        observedAt: string;
        qualityGrade: string;
        obscured: boolean;
        publicPositionalAccuracy: number | null;
        photo: string | null;
        uri: string;
        source: "iNaturalist";
        area?: string;
      }[];
    }>(`/wildlife/inaturalist${query.toString() ? `?${query}` : ""}`);
  },
  getPreferences: () =>
    request<{
      push_enabled: boolean;
      sms_enabled: boolean;
      sound_enabled: boolean;
      location_sharing: boolean;
    }>("/preferences"),
  updatePreferences: (payload: {
    pushEnabled: boolean;
    smsEnabled: boolean;
    soundEnabled: boolean;
    locationSharing: boolean;
  }) =>
    request<{
      push_enabled: boolean;
      sms_enabled: boolean;
      sound_enabled: boolean;
      location_sharing: boolean;
    }>("/preferences", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  getChatUsers: (search = "") =>
    request<{ id: string; fullName: string }[]>(
      `/chat/users?search=${encodeURIComponent(search)}`,
    ),
  getChatConversations: () =>
    request<
      {
        id: string;
        type: "direct" | "group";
        title: string | null;
        last_message: string | null;
        updated_at: string | null;
        unread_count: number;
      }[]
    >("/chat/conversations"),
  createDirectConversation: (participantId: string) =>
    request<{ id: string }>("/chat/conversations", {
      method: "POST",
      body: JSON.stringify({ participantId }),
    }),
  getChatMessages: (conversationId: string) =>
    request<{
      id: string;
      conversation_id: string;
      sender_id: string;
      sender_name?: string;
      body: string;
      created_at: string;
    }[]>(`/chat/conversations/${encodeURIComponent(conversationId)}/messages`),
  sendChatMessage: (conversationId: string, body: string) =>
    request<{
      id: string;
      conversation_id: string;
      sender_id: string;
      sender_name?: string;
      body: string;
      created_at: string;
    }>(`/chat/conversations/${encodeURIComponent(conversationId)}/messages`, {
      method: "POST",
      body: JSON.stringify({ body }),
    }),
};
