
import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

export default function Configuracoes({ navigation }: any) {
  function changeScreen(screenName: string) {
    navigation.navigate(screenName);
  }

  return (
    <ScrollView
      style={styles.background}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Configurações</Text>
        <Text style={styles.subtitle}>
          Personalize sua experiência e gerencie sua segurança.
        </Text>
      </View>

      {/* Minha Conta */}
      <Pressable
        style={styles.clicableCard}
        onPress={() => changeScreen("ConfigMinhaConta")}
      >
        <View style={styles.iconContainer}>
          <Ionicons name="person-circle-outline" size={26} color="#FFFFFF" />
        </View>

        <View style={styles.cardContent}>
          <Text style={styles.titleCard}>Minha conta</Text>
          <Text style={styles.descriptionCard}>
            Nome, foto de perfil, ID de usuário, senha e acesso à conta.
          </Text>
        </View>

        <Ionicons name="chevron-forward" size={20} color="#A5A2B8" />
      </Pressable>

      {/* Localização */}
      <Pressable
        style={styles.clicableCard}
        onPress={() => changeScreen("ConfigLocalizacao")}
      >
        <View style={styles.iconContainer}>
          <Ionicons name="location-outline" size={26} color="#FFFFFF" />
        </View>

        <View style={styles.cardContent}>
          <Text style={styles.titleCard}>Localização</Text>
          <Text style={styles.descriptionCard}>
            Compartilhamento, permissões e controle de localização.
          </Text>
        </View>

        <Ionicons name="chevron-forward" size={20} color="#A5A2B8" />
      </Pressable>

      {/* Notificações */}
      <Pressable
        style={styles.clicableCard}
        onPress={() => changeScreen("ConfigNotificacao")}
      >
        <View style={styles.iconContainer}>
          <Ionicons name="notifications-outline" size={26} color="#FFFFFF" />
        </View>

        <View style={styles.cardContent}>
          <Text style={styles.titleCard}>Notificações</Text>
          <Text style={styles.descriptionCard}>
            Mensagens, solicitações, alertas de chegada e avisos.
          </Text>
        </View>

        <Ionicons name="chevron-forward" size={20} color="#A5A2B8" />
      </Pressable>

      {/* Privacidade e Segurança */}
      <Pressable
        style={styles.clicableCard}
        onPress={() => changeScreen("ConfigPrivESeguranca")}
      >
        <View style={styles.iconContainer}>
          <Ionicons name="shield-checkmark-outline" size={26} color="#FFFFFF" />
        </View>

        <View style={styles.cardContent}>
          <Text style={styles.titleCard}>Privacidade e segurança</Text>
          <Text style={styles.descriptionCard}>
            Contatos bloqueados, permissões e sessões ativas.
          </Text>
        </View>

        <Ionicons name="chevron-forward" size={20} color="#A5A2B8" />
      </Pressable>

      {/* Aparência */}
      <Pressable
        style={styles.clicableCard}
        onPress={() => changeScreen("ConfigAparencia")}
      >
        <View style={styles.iconContainer}>
          <Ionicons name="color-palette-outline" size={26} color="#FFFFFF" />
        </View>

        <View style={styles.cardContent}>
          <Text style={styles.titleCard}>Aparência</Text>
          <Text style={styles.descriptionCard}>
            Personalize o tema e a aparência do aplicativo.
          </Text>
        </View>

        <Ionicons name="chevron-forward" size={20} color="#A5A2B8" />
      </Pressable>

      {/* Ajuda e Suporte */}
      <Pressable
        style={styles.clicableCard}
        onPress={() => changeScreen("ConfigAjudaESuporte")}
      >
        <View style={styles.iconContainer}>
          <Ionicons name="help-circle-outline" size={26} color="#FFFFFF" />
        </View>

        <View style={styles.cardContent}>
          <Text style={styles.titleCard}>Ajuda e suporte</Text>
          <Text style={styles.descriptionCard}>
            Perguntas frequentes, suporte, termos e privacidade.
          </Text>
        </View>

        <Ionicons name="chevron-forward" size={20} color="#A5A2B8" />
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
    backgroundColor: "#17142B",
  },

  container: {
    paddingHorizontal: 20,
    paddingTop: 35,
    paddingBottom: 40,
  },

  header: {
    marginBottom: 15,
  },

  title: {
    color: "#FFFFFF",
    fontSize: 27,
    fontWeight: "bold",
  },

  subtitle: {
    color: "#A5A2B8",
    fontSize: 14,
    marginTop: 8,
    lineHeight: 21,
  },

  clicableCard: {
    backgroundColor: "#25213D",
    padding: 15,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    marginTop: 14,
    borderWidth: 1,
    borderColor: "#292440",
  },

  iconContainer: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: "#8B7CFF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 13,
  },

  cardContent: {
    flex: 1,
    paddingRight: 8,
  },

  titleCard: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },

  descriptionCard: {
    color: "#A5A2B8",
    fontSize: 12,
    marginTop: 5,
    lineHeight: 18,
  },
});
