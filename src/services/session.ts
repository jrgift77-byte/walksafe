import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

export interface WalkSafeUser {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
}

interface StoredSession {
  token: string;
  user: WalkSafeUser;
}

const SESSION_KEY = "walksafe.session";
let session: StoredSession | null = null;

async function readStoredSession() {
  const value =
    Platform.OS === "web"
      ? globalThis.localStorage?.getItem(SESSION_KEY)
      : await SecureStore.getItemAsync(SESSION_KEY);
  if (!value) return null;

  try {
    const stored = JSON.parse(value) as StoredSession;
    if (
      typeof stored.token !== "string" ||
      typeof stored.user?.id !== "string" ||
      typeof stored.user?.fullName !== "string"
    ) {
      throw new Error("Stored session is invalid");
    }
    return stored;
  } catch (error) {
    await clearStoredSession();
    if (error instanceof SyntaxError) return null;
    throw error;
  }
}

async function writeStoredSession(value: StoredSession) {
  const serialized = JSON.stringify(value);
  if (Platform.OS === "web") {
    globalThis.localStorage?.setItem(SESSION_KEY, serialized);
    return;
  }
  await SecureStore.setItemAsync(SESSION_KEY, serialized);
}

async function clearStoredSession() {
  if (Platform.OS === "web") {
    globalThis.localStorage?.removeItem(SESSION_KEY);
    return;
  }
  await SecureStore.deleteItemAsync(SESSION_KEY);
}

export async function restoreSession() {
  session = await readStoredSession();
  return session;
}

export async function setSession(nextToken: string, nextUser: WalkSafeUser) {
  const nextSession = { token: nextToken, user: nextUser };
  await writeStoredSession(nextSession);
  session = nextSession;
}

export function getToken() {
  return session?.token ?? null;
}

export function getUser() {
  return session?.user ?? null;
}

export async function clearSession() {
  session = null;
  await clearStoredSession();
}
