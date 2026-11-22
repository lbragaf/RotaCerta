import React, { useCallback, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View, ActivityIndicator } from "react-native";
import { StatusBar } from "expo-status-bar";
import MapView, { Marker, Polyline, UrlTile } from "react-native-maps";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { getActiveRace, updateRace } from "../services/corridasStorage";
import { Race, RaceNotice, transportLabels } from "../types/corrida";

const MAPTILER_KEY = process.env.EXPO_PUBLIC_MAPTILER_KEY;

const quickNotices = [
  "Estou no horário previsto",
  "Estou fazendo uma parada rápida",
  "O trânsito está complicado",
  "Preciso mudar minha rota",
  "Tive um imprevisto",
  "Estou chegando!",
  "Podem me esperar um pouquinho?",
  "Já saí!",
];

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function CorridaAtual({ navigation }: any) {
  const [race, setRace] = useState<Race | null>(null);
  const [loading, setLoading] = useState(true);

  const loadRace = useCallback(async () => {
    setLoading(true);
    const current = await getActiveRace();
    setRace(current);
    setLoading(false);
  }, []);

  useFocusEffect(useCallback(() => {
    loadRace();
  }, [loadRace]));

  async function persist(updated: Race) {
    setRace(updated);
    await updateRace(updated);
  }

  async function sendNotice(message: string, incident = false, expectedArrival?: string) {
    if (!race) return;
    const notice: RaceNotice = {
      id: makeId(),
      message,
      sender: "Você",
      createdAt: new Date().toISOString(),
      incident,
    };
    const updated: Race = {
      ...race,
      ...(expectedArrival ? { expectedArrival } : {}),
      notices: [notice, ...race.notices],
    };
    await persist(updated);
    Alert.alert("Aviso registrado", "O aviso foi salvo nesta corrida. Para enviar a outros celulares, será necessário integrar um servidor.");
  }

  function adjustArrival(minutes: number) {
    if (!race) return;
    const next = new Date(new Date(race.expectedArrival).getTime() + minutes * 60000);
    const formatted = next.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
    Alert.alert(
      "Alterar previsão?",
      `A nova previsão será ${formatted}.`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Confirmar",
          onPress: () => {
            void sendNotice(
              `Minha previsão de chegada mudou em ${minutes > 0 ? "+" : ""}${minutes} minutos.`,
              false,
              next.toISOString(),
            );
          },
        },
      ],
    );
  }

  async function completeCheckpoint(checkpointId: string) {
    if (!race) return;
    const updated = {
      ...race,
      checkpoints: race.checkpoints.map((item) =>
        item.id === checkpointId ? { ...item, completed: true, completedAt: new Date().toISOString() } : item,
      ),
    };
    await persist(updated);
  }

  async function reportCheckpointIncident(checkpointId: string) {
    if (!race) return;
    const point = race.checkpoints.find((item) => item.id === checkpointId);
    if (!point) return;

    Alert.alert(
      "Registrar imprevisto",
      `Deseja registrar um imprevisto em ${point.label}?`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Registrar",
          style: "destructive",
          onPress: async () => {
            const description = "Imprevisto informado pelo participante";
            const notice: RaceNotice = {
              id: makeId(),
              message: `Imprevisto em ${point.label}: ${description}`,
              sender: "Você",
              createdAt: new Date().toISOString(),
              incident: true,
            };
            const updated: Race = {
              ...race,
              checkpoints: race.checkpoints.map((item) =>
                item.id === checkpointId ? { ...item, incident: description } : item,
              ),
              notices: [notice, ...race.notices],
            };
            await persist(updated);
          },
        },
      ],
    );
  }

  function finishRace() {
    if (!race) return;
    Alert.alert("Concluir corrida", "Deseja marcar esta corrida como concluída?", [
      { text: "Continuar", style: "cancel" },
      {
        text: "Concluir",
        onPress: async () => {
          await updateRace({ ...race, status: "completed", actualArrival: new Date().toISOString() });
          setRace(null);
          Alert.alert("Corrida concluída", "A corrida foi salva no histórico.");
          navigation.goBack();
        },
      },
    ]);
  }

  if (loading) {
    return <View style={styles.center}><ActivityIndicator color="#8B7CFF" /><Text style={styles.muted}>Carregando corrida...</Text></View>;
  }

  if (!race) {
    return <View style={styles.center}><Ionicons name="map-outline" size={45} color="#8B7CFF" /><Text style={styles.title}>Nenhuma corrida ativa</Text><Pressable style={styles.primaryButton} onPress={() => navigation.goBack()}><Text style={styles.buttonText}>Voltar ao mapa</Text></Pressable></View>;
  }

  const completed = race.checkpoints.filter((item) => item.completed).length;
  const region = {
    latitude: (race.originLatitude + race.destinationLatitude) / 2,
    longitude: (race.originLongitude + race.destinationLongitude) / 2,
    latitudeDelta: Math.max(Math.abs(race.originLatitude - race.destinationLatitude) * 1.8, 0.01),
    longitudeDelta: Math.max(Math.abs(race.originLongitude - race.destinationLongitude) * 1.8, 0.01),
  };

  return (
    <View style={styles.container}>
      <MapView style={styles.map} mapType="none" initialRegion={region}>
        {MAPTILER_KEY ? <UrlTile urlTemplate={`https://api.maptiler.com/maps/streets-v4/256/{z}/{x}/{y}.png?key=${MAPTILER_KEY}`} maximumZ={19} tileSize={256} /> : null}
        <Polyline coordinates={race.routeCoordinates} strokeColor="#8B7CFF" strokeWidth={5} />
        <Marker coordinate={{ latitude: race.originLatitude, longitude: race.originLongitude }} title="Partida" pinColor="green" />
        <Marker coordinate={{ latitude: race.destinationLatitude, longitude: race.destinationLongitude }} title="Destino" pinColor="red" />
        {race.checkpoints.map((point) => (
          <Marker key={point.id} coordinate={{ latitude: point.latitude, longitude: point.longitude }} title={point.label} pinColor={point.completed ? "green" : "orange"} />
        ))}
      </MapView>

      <Pressable style={styles.backButton} onPress={() => navigation.goBack()}><Ionicons name="arrow-back" size={23} color="#FFFFFF" /></Pressable>

      <ScrollView style={styles.panel} contentContainerStyle={{ paddingBottom: 30 }}>
        <Text style={styles.title}>Corrida atual</Text>
        <Text style={styles.routeText}>{race.origin}</Text>
        <Ionicons name="arrow-down" size={18} color="#8B7CFF" />
        <Text style={styles.routeText}>{race.destination}</Text>
        <View style={styles.metaRow}>
          <Text style={styles.meta}> {transportLabels[race.transport]}</Text>
          <Text style={styles.meta}>{race.distanceMeters ? `${(race.distanceMeters / 1000).toFixed(1)} km` : "Distância indisponível"}</Text>
          <Text style={styles.meta}>Chegada: {new Date(race.expectedArrival).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</Text>
        </View>

        <Text style={styles.sectionTitle}>Checkpoints ({completed}/{race.checkpoints.length})</Text>
        {race.checkpoints.length === 0 ? <Text style={styles.muted}>Não foram encontrados pontos intermediários suficientes nesta rota.</Text> : race.checkpoints.map((point) => (
          <View key={point.id} style={styles.checkpointCard}>
            <View style={{ flex: 1 }}>
              <Text style={styles.checkpointTitle}>{point.label} {point.completed ? "✓" : ""}</Text>
              <Text style={styles.muted}>{point.completed ? `Concluído às ${new Date(point.completedAt || "").toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}` : point.incident || "Ponto do trajeto"}</Text>
            </View>
            {!point.completed && (
              <View style={{ flexDirection: "row", gap: 6 }}>
                <Pressable style={styles.smallButton} onPress={() => completeCheckpoint(point.id)}><Text style={styles.buttonText}>Concluir</Text></Pressable>
                <Pressable style={[styles.smallButton, { backgroundColor: "#8D4657" }]} onPress={() => reportCheckpointIncident(point.id)}><Text style={styles.buttonText}>Imprevisto</Text></Pressable>
              </View>
            )}
          </View>
        ))}

        <Text style={styles.sectionTitle}>Avisos rápidos</Text>
        <View style={styles.noticeGrid}>
          {quickNotices.map((notice) => (
            <Pressable key={notice} style={styles.noticeButton} onPress={() => sendNotice(notice, notice.toLowerCase().includes("imprevisto"))}>
              <Text style={styles.noticeText}>{notice}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Ajustar previsão de chegada</Text>
        <View style={styles.metaRow}>
          {[-30, -15, -5, 5, 10, 15, 30, 60].map((minutes) => (
            <Pressable key={minutes} style={styles.offsetButton} onPress={() => adjustArrival(minutes)}>
              <Text style={styles.offsetText}>{minutes > 0 ? "+" : ""}{minutes} min</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Últimos avisos</Text>
        {race.notices.length === 0 ? <Text style={styles.muted}>Nenhum aviso registrado.</Text> : race.notices.slice(0, 8).map((notice) => (
          <View key={notice.id} style={[styles.noticeCard, notice.incident && styles.incidentCard]}>
            <Text style={styles.noticeCardText}>{notice.message}</Text>
            <Text style={styles.muted}>{notice.sender} • {new Date(notice.createdAt).toLocaleString("pt-BR")}</Text>
          </View>
        ))}

        <Pressable style={styles.finishButton} onPress={finishRace}><Ionicons name="flag" size={19} color="#FFFFFF" /><Text style={styles.buttonText}>Concluir corrida</Text></Pressable>
      </ScrollView>
      <StatusBar style="light" />
    </View>
  );
}


const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#17142B" },
  map: { height: 300 },
  backButton: { position: "absolute", top: 45, left: 16, backgroundColor: "#17142B", borderRadius: 12, padding: 11 },
  panel: { flex: 1, backgroundColor: "#17142B", borderTopLeftRadius: 20, borderTopRightRadius: 20, marginTop: -16, paddingHorizontal: 18, paddingTop: 18 },
  center: { flex: 1, backgroundColor: "#17142B", alignItems: "center", justifyContent: "center", gap: 14, padding: 25 },
  title: { color: "#FFFFFF", fontSize: 22, fontWeight: "bold", marginBottom: 10 },
  routeText: { color: "#FFFFFF", fontSize: 14, lineHeight: 20 },
  metaRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12, alignItems: "center" },
  meta: { color: "#D1CEE0", backgroundColor: "#25213D", padding: 8, borderRadius: 9, fontSize: 12 },
  sectionTitle: { color: "#FFFFFF", fontSize: 16, fontWeight: "bold", marginTop: 22, marginBottom: 10 },
  muted: { color: "#A5A2B8", fontSize: 12, lineHeight: 18 },
  checkpointCard: { backgroundColor: "#25213D", borderRadius: 12, padding: 12, marginBottom: 8, flexDirection: "row", alignItems: "center", gap: 10 },
  checkpointTitle: { color: "#FFFFFF", fontWeight: "bold", fontSize: 14, marginBottom: 4 },
  smallButton: { backgroundColor: "#6F60E8", paddingHorizontal: 12, paddingVertical: 9, borderRadius: 9 },
  buttonText: { color: "#FFFFFF", fontWeight: "bold", fontSize: 13 },
  noticeGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  noticeButton: { backgroundColor: "#25213D", borderColor: "#393451", borderWidth: 1, borderRadius: 10, padding: 10, maxWidth: "100%" },
  noticeText: { color: "#FFFFFF", fontSize: 12 },
  offsetButton: { backgroundColor: "#302B4C", padding: 9, borderRadius: 9 },
  offsetText: { color: "#FFFFFF", fontSize: 12 },
  noticeCard: { backgroundColor: "#25213D", borderRadius: 10, padding: 11, marginBottom: 8 },
  incidentCard: { borderColor: "#E36A6A", borderWidth: 1 },
  noticeCardText: { color: "#FFFFFF", fontSize: 13, marginBottom: 5 },
  finishButton: { marginTop: 22, marginBottom: 20, backgroundColor: "#B84D65", borderRadius: 12, padding: 15, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 9 },
  primaryButton: { backgroundColor: "#8B7CFF", borderRadius: 12, padding: 13 },
});
