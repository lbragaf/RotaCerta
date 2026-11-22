import React from "react";
import { useState } from "react";
import { useSocial } from "../context/SocialContext";

import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
  Keyboard,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

export default function AdicionarContato({ navigation }: any) {
  const [userId, setUserId] = useState("");
  const [userFound, setUserFound] = useState(false);
  const [requestSent, setRequestSent] = useState(false);
  const { adicionarAmigo } = useSocial();

  function buscarUsuario() {
    Keyboard.dismiss();

    const idPesquisado = userId.trim().toUpperCase();
    const contato = adicionarAmigo(idPesquisado);

    if (contato) {
      setUserFound(true);
      setRequestSent(true);
      setUserId(contato.id);
    } else {
      setUserFound(false);
      setRequestSent(false);
    }
  }

  function adicionarContato() {
    // Futuramente vamos enviar uma solicitação ao servidor.
    console.log("Solicitação enviada para:", userId.trim());

    setRequestSent(true);
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Cabeçalho */}
        <View style={styles.header}>
          <Pressable
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          </Pressable>

          <Text style={styles.headerTitle}>Adicionar contato</Text>
        </View>

        {/* Conteúdo */}
        <View style={styles.content}>
          <View style={styles.iconContainer}>
            <Ionicons name="person-add-outline" size={38} color="#8B7CFF" />
          </View>

          <Text style={styles.title}>Encontre seus amigos</Text>

          <Text style={styles.description}>
            Digite o ID exclusivo da pessoa que deseja adicionar.
          </Text>

          {/* Campo de pesquisa */}
          <View style={styles.inputContainer}>
            <Ionicons name="person-outline" size={21} color="#A5A2B8" />

            <TextInput
              style={styles.input}
              placeholder="Ex: USR-A83F92D1"
              placeholderTextColor="#77738D"
              value={userId}
              onChangeText={(value) => {
                setUserId(value);
                setUserFound(false);
                setRequestSent(false);
              }}
              autoCapitalize="characters"
              autoCorrect={false}
              returnKeyType="search"
              onSubmitEditing={buscarUsuario}
            />

            {userId.length > 0 && (
              <Pressable
                onPress={() => {
                  setUserId("");
                  setUserFound(false);
                  setRequestSent(false);
                }}
              >
                <Ionicons name="close-circle" size={21} color="#77738D" />
              </Pressable>
            )}
          </View>

          {/* Botão de pesquisa */}
          <Pressable
            style={[
              styles.searchButton,
              !userId.trim() && styles.disabledButton,
            ]}
            onPress={buscarUsuario}
            disabled={!userId.trim()}
          >
            <Ionicons name="search" size={20} color="#FFFFFF" />

            <Text style={styles.searchButtonText}>Buscar usuário</Text>
          </Pressable>

          {/* Resultado da pesquisa */}
          {userFound && (
            <View style={styles.resultContainer}>
              <Text style={styles.resultTitle}>Resultado da pesquisa</Text>

              <View style={styles.userCard}>
                <View style={styles.userInfo}>
                  <View style={styles.userAvatar}>
                    <Ionicons name="person" size={28} color="#FFFFFF" />
                  </View>

                  <View style={styles.userDetails}>
                    <Text style={styles.userName}>Flavio Bolsonaro</Text>

                    <Text style={styles.userId}>{userId.trim()}</Text>
                  </View>
                </View>

                <Pressable
                  style={[
                    styles.addContactButton,
                    requestSent && styles.sentButton,
                  ]}
                  onPress={adicionarContato}
                  disabled={requestSent}
                >
                  <Ionicons
                    name={requestSent ? "checkmark" : "person-add-outline"}
                    size={19}
                    color="#FFFFFF"
                  />

                  <Text style={styles.addContactButtonText}>
                    {requestSent ? "Amigo adicionado" : "Adicionar"}
                  </Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#030013",
  },

  scrollContent: {
    flexGrow: 1,
    padding: 20,
    paddingBottom: 40,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 45,
    gap: 15,
  },

  backButton: {
    backgroundColor: "#17142B",
    padding: 10,
    borderRadius: 12,
  },

  headerTitle: {
    color: "#FFFFFF",
    fontSize: 21,
    fontWeight: "bold",
  },

  content: {
    marginTop: 65,
  },

  iconContainer: {
    width: 75,
    height: 75,
    borderRadius: 20,
    backgroundColor: "#17142B",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 25,
  },

  title: {
    color: "#FFFFFF",
    fontSize: 25,
    fontWeight: "bold",
  },

  description: {
    color: "#A5A2B8",
    fontSize: 15,
    lineHeight: 23,
    marginTop: 10,
  },

  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#17142B",
    borderWidth: 1,
    borderColor: "#292440",
    borderRadius: 14,
    paddingHorizontal: 15,
    marginTop: 30,
  },

  input: {
    flex: 1,
    color: "#FFFFFF",
    padding: 16,
    fontSize: 15,
  },

  searchButton: {
    backgroundColor: "#8B7CFF",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
    padding: 17,
    borderRadius: 14,
    marginTop: 18,
  },

  disabledButton: {
    opacity: 0.45,
  },

  searchButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
  },

  // Resultado da pesquisa
  resultContainer: {
    marginTop: 35,
  },

  resultTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "bold",
    marginBottom: 15,
  },

  userCard: {
    backgroundColor: "#17142B",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#292440",
    padding: 15,
    gap: 18,
  },

  userInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  userAvatar: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: "#8B7CFF",
    justifyContent: "center",
    alignItems: "center",
  },

  userDetails: {
    flex: 1,
  },

  userName: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
  },

  userId: {
    color: "#A5A2B8",
    fontSize: 12,
    marginTop: 5,
  },

  addContactButton: {
    backgroundColor: "#8B7CFF",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    padding: 13,
    borderRadius: 11,
  },

  sentButton: {
    backgroundColor: "#514B70",
  },

  addContactButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "bold",
  },
});
