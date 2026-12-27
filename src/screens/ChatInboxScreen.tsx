import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  SafeAreaView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { ArrowLeft, MessageCircle, Search, Users } from "lucide-react-native";
import { RootStackNavigationProp } from "../navigation/types";
import { api } from "../services/api";

interface ChatInboxScreenProps {
  navigation: RootStackNavigationProp;
}

interface ChatContact {
  id: string;
  fullName: string;
}

interface ChatConversation {
  id: string;
  title: string | null;
  last_message: string | null;
  updated_at: string | null;
  unread_count: number;
}

export function ChatInboxScreen({ navigation }: ChatInboxScreenProps) {
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [contacts, setContacts] = useState<ChatContact[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async (query: string) => {
    try {
      const [nextConversations, nextContacts] = await Promise.all([
        api.getChatConversations(),
        api.getChatUsers(query),
      ]);
      setConversations(nextConversations);
      setContacts(nextContacts);
      setError(null);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Unable to load messages.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      void loadData(search);
    }, [loadData, search]),
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void api
        .getChatUsers(search)
        .then(setContacts)
        .catch((loadError: unknown) => {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to search members.",
          );
        });
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const startConversation = async (contact: ChatContact) => {
    setOpeningId(contact.id);
    try {
      const conversation = await api.createDirectConversation(contact.id);
      navigation.navigate("ChatConversation", {
        conversationId: conversation.id,
        title: contact.fullName,
      });
    } catch (openError) {
      Alert.alert(
        "Could not open chat",
        openError instanceof Error ? openError.message : "Try again.",
      );
    } finally {
      setOpeningId(null);
    }
  };

  const openConversation = (conversation: ChatConversation) => {
    navigation.navigate("ChatConversation", {
      conversationId: conversation.id,
      title: conversation.title || "WalkSafe member",
    });
  };

  return (
    <SafeAreaView className="flex-1 bg-[#F7F7F5]">
      <View className="w-full max-w-3xl self-center flex-1">
        <View className="bg-[#005E74] px-4 pt-3 pb-4">
          <View className="flex-row items-center">
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              className="w-10 h-10 items-center justify-center mr-1"
              accessibilityLabel="Back"
            >
              <ArrowLeft size={22} color="#FFFFFF" />
            </TouchableOpacity>
            <View className="flex-1">
              <Text className="text-xl font-extrabold text-white">Messages</Text>
              <Text className="text-xs text-[#DDE8E1] mt-0.5">
                WalkSafe community
              </Text>
            </View>
            <View className="w-10 h-10 rounded-full bg-white/15 items-center justify-center">
              <MessageCircle size={21} color="#FFFFFF" />
            </View>
          </View>
        </View>

        <View className="flex-row items-center bg-white rounded-full px-4 mx-4 my-3 shadow-sm">
          <Search size={18} color="#777777" />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Ask to find a member"
            autoCapitalize="words"
            returnKeyType="search"
            className="flex-1 px-3 py-3 text-[#111827]"
          />
        </View>

        {error && (
          <Text className="text-xs text-alert-red mx-4 mb-3">{error}</Text>
        )}

        {loading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color="#1B3B2B" />
          </View>
        ) : (
          <FlatList
            data={contacts}
            keyExtractor={(item) => item.id}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => {
                  setRefreshing(true);
                  void loadData(search);
                }}
                tintColor="#1B3B2B"
              />
            }
            ListHeaderComponent={
              <View>
                <Text className="text-xs font-bold uppercase tracking-wide text-stone-500 mb-2 px-4">
                  Recent chats
                </Text>
                {conversations.length === 0 ? (
                  <Text className="text-sm text-stone-500 bg-white rounded-xl p-4 mb-5 mx-4">
                    Your conversations will appear here.
                  </Text>
                ) : (
                  conversations.map((conversation) => (
                    <TouchableOpacity
                      key={conversation.id}
                      onPress={() => openConversation(conversation)}
                      className="bg-white px-4 py-3 flex-row items-center"
                    >
                      <View className="w-12 h-12 rounded-full bg-[#DDE8E1] items-center justify-center mr-3">
                        <Text className="text-base font-bold text-[#005E74]">
                          {(conversation.title || "W").charAt(0).toUpperCase()}
                        </Text>
                      </View>
                      <View className="flex-1">
                        <Text className="text-sm font-bold text-[#111827]">
                          {conversation.title || "WalkSafe member"}
                        </Text>
                        <Text
                          numberOfLines={1}
                          className="text-xs text-stone-500 mt-1"
                        >
                          {conversation.last_message || "Start the conversation"}
                        </Text>
                      </View>
                      {conversation.unread_count > 0 && (
                        <View className="min-w-6 h-6 rounded-full bg-forest-900 items-center justify-center px-1">
                          <Text className="text-[11px] font-bold text-white">
                            {conversation.unread_count}
                          </Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  ))
                )}
                <View className="flex-row items-center mt-4 mb-2 px-4">
                  <Users size={15} color="#78716C" />
                  <Text className="text-xs font-bold uppercase tracking-wide text-stone-500 ml-2">
                    WalkSafe members
                  </Text>
                </View>
              </View>
            }
            renderItem={({ item }) => (
              <TouchableOpacity
                onPress={() => void startConversation(item)}
                disabled={openingId !== null}
                className="bg-white px-4 py-3 flex-row items-center"
              >
                <View className="w-12 h-12 rounded-full bg-[#EEE7DC] items-center justify-center mr-3">
                  <Text className="text-base font-bold text-[#005E74]">
                    {item.fullName.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <Text className="flex-1 text-sm font-semibold text-[#111827]">
                  {item.fullName}
                </Text>
                {openingId === item.id && (
                  <ActivityIndicator size="small" color="#1B3B2B" />
                )}
              </TouchableOpacity>
            )}
            ListEmptyComponent={
              <Text className="text-sm text-stone-500 bg-white rounded-xl p-4">
                No other members found yet.
              </Text>
            }
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 24 }}
          />
        )}
      </View>
    </SafeAreaView>
  );
}
