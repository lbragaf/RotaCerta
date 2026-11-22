
import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";

import { Race } from "../types/corrida";
import { getActiveRace } from "../services/corridasStorage";

export default function PaginaInicial({ navigation }: any) {
  const [activeRace, setActiveRace] = useState<Race | null>(null);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      async function loadActiveRace() {
        try {
          const race = await getActiveRace();

          if (isActive) {
            setActiveRace(race ?? null);
          }
        } catch (error) {
          console.error("Erro ao carregar corrida atual:", error);

          if (isActive) {
            setActiveRace(null);
          }
        }
      }

      loadActiveRace();

      return () => {
        isActive = false;
      };
    }, [])
  );

  const completedCheckpoints =
    activeRace?.checkpoints?.filter(
      (checkpoint) => checkpoint.completed === true
    ).length ?? 0;

  const totalCheckpoints = activeRace?.checkpoints?.length ?? 0;

  const progress =
    totalCheckpoints > 0
      ? Math.round((completedCheckpoints / totalCheckpoints) * 100)
      : 0;

  function formatArrival(date?: string) {
    if (!date) return "Não definida";

    const arrival = new Date(date);

    if (Number.isNaN(arrival.getTime())) {
      return "Não definida";
    }

    return arrival.toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function formatTransport(transport?: string) {
    const modes: Record<string, string> = {
      walking: "A pé",
      cycling: "Bicicleta",
      driving: "Carro",
      foot: "A pé",
      bike: "Bicicleta",
      car: "Carro",
    };

    if (!transport) return "Não informado";

    return modes[transport.toLowerCase()] ?? transport;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Bem-vindo(a)!</Text>
          <Text style={styles.subtitle}>
            Que bom ter você por aqui.
          </Text>
        </View>
      </View>

      {/* Frase do começo */}
      <View style={styles.banner}>
        <Text style={styles.title}>
          Sua jornada começa aqui.{"\n"}
        </Text>

        <Text style={styles.description}>
          Mais tranquilidade para cada caminho. Acompanhe seus trajetos e
          mantenha quem importa por perto.
        </Text>
      </View>

      {/* Card da corrida atual ou início de acompanhamento */}
      <View style={styles.startCard}>
        {activeRace ? (
          <>
            <View style={styles.activeHeader}>
              <View style={styles.activeIcon}>
                <Ionicons
                  name="navigate"
                  size={22}
                  color="#8B7CFF"
                />
              </View>

              <View style={styles.activeHeaderText}>
                <Text style={styles.cardTitle}>
                  Acompanhe sua corrida atual
                </Text>
                <Text style={styles.activeSubtitle}>
                  Sua jornada está em andamento
                </Text>
              </View>

              <View style={styles.activeIndicator} />
            </View>

            <View style={styles.raceInfo}>
              <View style={styles.infoRow}>
                <Ionicons
                  name="location-outline"
                  size={20}
                  color="#8B7CFF"
                />

                <View style={styles.infoTextContainer}>
                  <Text style={styles.infoLabel}>Destino</Text>
                  <Text style={styles.infoValue}>
                    {activeRace.destination || "Destino não informado"}
                  </Text>
                </View>
              </View>

              <View style={styles.infoRow}>
                <Ionicons
                  name="time-outline"
                  size={20}
                  color="#8B7CFF"
                />

                <View style={styles.infoTextContainer}>
                  <Text style={styles.infoLabel}>
                    Previsão de chegada
                  </Text>
                  <Text style={styles.infoValue}>
                    {formatArrival(activeRace.expectedArrival)}
                  </Text>
                </View>
              </View>

              <View style={styles.infoRow}>
                <Ionicons
                  name="car-outline"
                  size={20}
                  color="#8B7CFF"
                />

                <View style={styles.infoTextContainer}>
                  <Text style={styles.infoLabel}>
                    Meio de transporte
                  </Text>
                  <Text style={styles.infoValue}>
                    {formatTransport(activeRace.transport)}
                  </Text>
                </View>
              </View>
            </View>

            {/* Progresso da corrida */}
            <View style={styles.progressSection}>
              <View style={styles.progressHeader}>
                <Text style={styles.progressTitle}>
                  Progresso do trajeto
                </Text>

                <Text style={styles.progressPercentage}>
                  {progress}%
                </Text>
              </View>

              <View style={styles.progressBackground}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${progress}%` },
                  ]}
                />
              </View>

              <Text style={styles.progressDescription}>
                {completedCheckpoints} de {totalCheckpoints} checkpoints
                concluídos
              </Text>
            </View>

            <Pressable
              style={styles.startButton}
              onPress={() => navigation.navigate("Mapa")}
            >
              <Text style={styles.startButtonText}>
                Acompanhar corrida →
              </Text>
            </Pressable>
          </>
        ) : (
          <>
            <Text style={styles.cardTitle}>Vai sair agora?</Text>

            <Text style={styles.cardDescription}>
              Inicie um acompanhamento e compartilhe seu trajeto.
            </Text>

            <Pressable
              style={styles.startButton}
              onPress={() => navigation.navigate("Mapa")}
            >
              <Text style={styles.startButtonText}>
                Iniciar acompanhamento →
              </Text>
            </Pressable>
          </>
        )}
      </View>

      {/* Cards pequenos embaixo */}
      <View style={styles.quickSection}>
        <Text style={styles.sectionTitle}>Acesso rápido</Text>

        <View style={styles.quickActions}>
          <Pressable
            style={styles.quickCard}
            onPress={() => navigation.navigate("Social")}
          >
            <Ionicons
              name="people-outline"
              size={28}
              color="#8B7CFF"
            />
            <Text style={styles.quickText}>Social</Text>
          </Pressable>

          <Pressable
            style={styles.quickCard}
            onPress={() => navigation.navigate("Mapa")}
          >
            <Ionicons
              name="map-outline"
              size={28}
              color="#8B7CFF"
            />
            <Text style={styles.quickText}>Meu mapa</Text>
          </Pressable>

          <Pressable
            style={styles.quickCard}
            onPress={() => navigation.navigate("Historico")}
          >
            <Ionicons
              name="time-outline"
              size={28}
              color="#8B7CFF"
            />
            <Text style={styles.quickText}>Histórico</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#030013",
    padding: 20,
  },

  header: {
    marginTop: 50,
  },

  greeting: {
    color: "#FFFFFF",
    fontSize: 25,
    fontWeight: "bold",
  },

  subtitle: {
    color: "#A5A2B8",
    fontSize: 14,
    marginTop: 5,
  },

  banner: {
    marginTop: 55,
  },

  title: {
    color: "#FFFFFF",
    fontSize: 30,
    fontWeight: "bold",
  },

  description: {
    color: "#A5A2B8",
    fontSize: 15,
    marginTop: 0,
    lineHeight: 23,
  },

  startCard: {
    marginTop: 45,
    backgroundColor: "#17142B",
    padding: 22,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#292440",
  },

  cardTitle: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "bold",
    flexShrink: 1,
  },

  cardDescription: {
    color: "#A5A2B8",
    fontSize: 14,
    marginTop: 8,
    lineHeight: 21,
  },

  activeHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },

  activeIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: "#292344",
    alignItems: "center",
    justifyContent: "center",
  },

  activeHeaderText: {
    flex: 1,
  },

  activeSubtitle: {
    color: "#A5A2B8",
    fontSize: 12,
    marginTop: 4,
  },

  activeIndicator: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: "#55D69E",
  },

  raceInfo: {
    marginTop: 22,
    gap: 17,
  },

  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  infoTextContainer: {
    flex: 1,
  },

  infoLabel: {
    color: "#A5A2B8",
    fontSize: 12,
  },

  infoValue: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
    marginTop: 3,
  },

  progressSection: {
    marginTop: 24,
  },

  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },

  progressTitle: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },

  progressPercentage: {
    color: "#8B7CFF",
    fontSize: 16,
    fontWeight: "bold",
  },

  progressBackground: {
    height: 9,
    backgroundColor: "#302B49",
    borderRadius: 10,
    overflow: "hidden",
  },

  progressFill: {
    height: "100%",
    backgroundColor: "#8B7CFF",
    borderRadius: 10,
  },

  progressDescription: {
    color: "#A5A2B8",
    fontSize: 11,
    marginTop: 8,
  },

  startButton: {
    backgroundColor: "#8B7CFF",
    padding: 15,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 20,
  },

  startButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
  },

  quickSection: {
    marginTop: 35,
  },

  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 19,
    fontWeight: "bold",
    marginBottom: 15,
  },

  quickActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
  },

  quickCard: {
    flex: 1,
    backgroundColor: "#17142B",
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#292440",
    paddingVertical: 20,
    alignItems: "center",
    gap: 10,
  },

  quickText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
  },
});
