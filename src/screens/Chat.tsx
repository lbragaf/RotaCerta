
import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  FlatList,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSocial } from "../context/SocialContext";

export default function Chat({ navigation, route }: any) {
  const { friendId, friendName } = route.params;

  const { amigos, mensagens, enviarMensagem } = useSocial();

  const amigo = amigos.find((item) => item.id === friendId);

  const nomeAmigo =
    (amigo as any)?.nomeCadastro?.trim() ||
    amigo?.nome ||
    friendName ||
    "Contato";

  const [texto, setTexto] = useState("");

  const historico = mensagens[friendId] || [];

  function mandarMensagem() {
    if (!texto.trim()) return;

    enviarMensagem(friendId, texto);
    setTexto("");
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={0}
    >
      <View style={styles.header}>
        <Pressable
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </Pressable>

        <View style={styles.avatar}>
          <Ionicons name="person" size={22} color="#FFFFFF" />
        </View>

        <View style={styles.headerInfo}>
          <Text style={styles.name}>{nomeAmigo}</Text>
          <Text style={styles.status}>Amigo</Text>
        </View>
      </View>

      <FlatList
        style={styles.messagesList}
        contentContainerStyle={styles.messagesContent}
        data={historico}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => {
          const minhaMensagem = item.remetenteId === "EU";

          return (
            <View
              style={[
                styles.messageBubble,
                minhaMensagem
                  ? styles.myMessage
                  : styles.friendMessage,
              ]}
            >
              <Text style={styles.messageText}>
                {item.texto}
              </Text>

              <Text style={styles.messageTime}>
                {new Date(item.data).toLocaleTimeString("pt-BR", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </Text>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyChat}>
            <Ionicons
              name="chatbubble-ellipses-outline"
              size={45}
              color="#8B7CFF"
            />
            <Text style={styles.emptyText}>
              Comece uma conversa com {nomeAmigo}.
            </Text>
          </View>
        }
      />

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder="Digite uma mensagem..."
          placeholderTextColor="#77738D"
          value={texto}
          onChangeText={setTexto}
          multiline
        />

        <Pressable
          style={styles.sendButton}
          onPress={mandarMensagem}
          disabled={!texto.trim()}
        >
          <Ionicons name="send" size={21} color="#FFFFFF" />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#030013",
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#17142B",
    paddingHorizontal: 18,
    paddingTop: 50,
    paddingBottom: 15,
    gap: 12,
  },

  backButton: {
    padding: 8,
  },

  avatar: {
    width: 42,
    height: 42,
    borderRadius: 15,
    backgroundColor: "#8B7CFF",
    justifyContent: "center",
    alignItems: "center",
  },

  headerInfo: {
    flex: 1,
  },

  name: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "bold",
  },

  status: {
    color: "#A5A2B8",
    fontSize: 12,
    marginTop: 3,
  },

  messagesList: {
    flex: 1,
  },

  messagesContent: {
    padding: 16,
    flexGrow: 1,
    justifyContent: "flex-end",
  },

  messageBubble: {
    maxWidth: "82%",
    padding: 12,
    borderRadius: 15,
    marginBottom: 12,
  },

  myMessage: {
    alignSelf: "flex-end",
    backgroundColor: "#6658C9",
    borderBottomRightRadius: 4,
  },

  friendMessage: {
    alignSelf: "flex-start",
    backgroundColor: "#25213D",
    borderBottomLeftRadius: 4,
  },

  messageText: {
    color: "#FFFFFF",
    fontSize: 15,
    lineHeight: 21,
  },

  messageTime: {
    color: "#D1CDEE",
    fontSize: 10,
    textAlign: "right",
    marginTop: 5,
  },

  emptyChat: {
    alignItems: "center",
    justifyContent: "center",
    padding: 30,
  },

  emptyText: {
    color: "#A5A2B8",
    textAlign: "center",
    marginTop: 15,
    lineHeight: 21,
  },

  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#17142B",
    padding: 12,
    gap: 10,
  },

  input: {
    flex: 1,
    color: "#FFFFFF",
    backgroundColor: "#25213D",
    borderRadius: 15,
    paddingHorizontal: 15,
    paddingVertical: 12,
    maxHeight: 110,
  },

  sendButton: {
    width: 45,
    height: 45,
    borderRadius: 15,
    backgroundColor: "#8B7CFF",
    justifyContent: "center",
    alignItems: "center",
  },
});
