import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { RouteProp } from "@react-navigation/native";
import { ArrowLeft, Send } from "lucide-react-native";
import {
  RootStackNavigationProp,
  RootStackParamList,
} from "../navigation/types";
import { api } from "../services/api";
import { getUser } from "../services/session";

interface ChatConversationScreenProps {
  navigation: RootStackNavigationProp;
  route: RouteProp<RootStackParamList, "ChatConversation">;
}

interface ChatMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  sender_name?: string;
  body: string;
  created_at: string;
}

export function ChatConversationScreen({
  navigation,
  route,
}: ChatConversationScreenProps) {
  const { conversationId, title } = route.params;
  const currentUserId = getUser()?.id;
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<FlatList<ChatMessage>>(null);

  const refreshMessages = useCallback(async (showError = false) => {
    try {
      const latest = await api.getChatMessages(conversationId);
      setMessages(latest);
      setError(null);
    } catch (loadError) {
      if (showError) {
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Unable to load messages.",
        );
      }
    } finally {
      setLoading(false);
    }
  }, [conversationId]);

  useEffect(() => {
    const initialLoad = setTimeout(() => {
      void refreshMessages(true);
    }, 0);
    const timer = setInterval(() => {
      void refreshMessages();
    }, 4000);
    return () => {
      clearTimeout(initialLoad);
      clearInterval(timer);
    };
  }, [refreshMessages]);

  const sendMessage = async () => {
    const body = draft.trim();
    if (!body || sending) return;

    setSending(true);
    try {
      const message = await api.sendChatMessage(conversationId, body);
      setMessages((current) =>
        current.some((item) => item.id === message.id)
          ? current
          : [...current, message],
      );
      setDraft("");
      setError(null);
      requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: true }));
    } catch (sendError) {
      Alert.alert(
        "Message not sent",
        sendError instanceof Error ? sendError.message : "Please try again.",
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#E9E0D5]">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 8 : 0}
      >
        <View className="w-full max-w-3xl self-center flex-1">
          <View className="flex-row items-center bg-[#005E74] px-3 py-2.5">
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              className="w-10 h-10 items-center justify-center mr-2"
              accessibilityLabel="Back to messages"
            >
              <ArrowLeft size={22} color="#FFFFFF" />
            </TouchableOpacity>
            <View className="w-10 h-10 rounded-full bg-[#DDE8E1] items-center justify-center mr-3">
              <Text className="text-base font-bold text-[#005E74]">
                {title.charAt(0).toUpperCase()}
              </Text>
            </View>
            <View className="flex-1">
              <Text className="text-base font-bold text-white">
                {title}
              </Text>
              <Text className="text-[11px] text-[#DDE8E1]">
                online
              </Text>
            </View>
          </View>

          {error && (
            <Text className="px-4 pt-2 text-xs text-alert-red">{error}</Text>
          )}

          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(message) => message.id}
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingTop: 16,
              paddingBottom: 16,
              flexGrow: 1,
              justifyContent: messages.length ? "flex-end" : "center",
            }}
            onContentSizeChange={() =>
              listRef.current?.scrollToEnd({ animated: false })
            }
            ListEmptyComponent={
              <View className="items-center px-8">
                <View className="bg-forest-100 rounded-full p-4 mb-3">
                  <Send size={22} color="#1B3B2B" />
                </View>
                <Text className="text-base font-bold text-forest-900">
                  Start the conversation
                </Text>
                <Text className="text-xs text-stone-500 text-center mt-1">
                  Keep messages respectful and share safety information clearly.
                </Text>
              </View>
            }
            renderItem={({ item }) => {
              const isMine = item.sender_id === currentUserId;
              return (
                <View
                  className={`w-full flex-row mb-2 ${
                    isMine ? "justify-end" : "justify-start"
                  }`}
                >
                  <View
                    className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl ${
                      isMine
                        ? "bg-[#D9FDD3] rounded-br-sm"
                        : "bg-white border border-[#E5E5E5] rounded-bl-sm"
                    }`}
                  >
                    {!isMine && item.sender_name && (
                      <Text className="text-[11px] font-bold text-forest-800 mb-1">
                        {item.sender_name}
                      </Text>
                    )}
                    <Text
                      className="text-sm leading-5 text-[#111827]"
                    >
                      {item.body}
                    </Text>
                    <Text
                      className="text-[10px] mt-1 text-right text-stone-500"
                    >
                      {new Date(item.created_at).toLocaleTimeString([], {
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </Text>
                  </View>
                </View>
              );
            }}
            showsVerticalScrollIndicator={false}
          />

          {loading && messages.length === 0 && (
            <Text className="text-xs text-stone-500 text-center pb-2">
              Loading messages...
            </Text>
          )}

          <View className="flex-row items-end bg-[#F0F0F0] px-2 py-2">
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Message"
              multiline
              maxLength={4000}
              editable={!sending}
              className="flex-1 max-h-28 bg-white rounded-2xl px-4 py-3 text-sm text-forest-900 mr-2"
              onSubmitEditing={() => void sendMessage()}
              blurOnSubmit={false}
            />
            <TouchableOpacity
              onPress={() => void sendMessage()}
              disabled={!draft.trim() || sending}
              className={`w-11 h-11 rounded-full items-center justify-center ${
                draft.trim() && !sending ? "bg-[#005E74]" : "bg-stone-300"
              }`}
              accessibilityLabel="Send message"
            >
              <Send size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
