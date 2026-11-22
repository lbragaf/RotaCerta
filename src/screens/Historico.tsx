import React, { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { getRaces } from "../services/corridasStorage";
import { Race, transportLabels } from "../types/corrida";

export default function Historico() {
  const [races, setRaces] = useState<Race[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const all = await getRaces();
    setRaces(all.filter((race) => race.status === "completed").sort((a, b) =>
      new Date(b.actualArrival || b.createdAt).getTime() - new Date(a.actualArrival || a.createdAt).getTime(),
    ));
    setLoading(false);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  function renderRace({ item }: { item: Race }) {
    const arrival = item.actualArrival ? new Date(item.actualArrival) : null;
    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.iconCircle}><Ionicons name="flag" size={19} color="#8B7CFF" /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>{item.destination}</Text>
            <Text style={styles.dateText}>{arrival ? arrival.toLocaleString("pt-BR") : new Date(item.createdAt).toLocaleString("pt-BR")}</Text>
          </View>
          <View style={styles.completed}><Text style={styles.completedText}>Concluída</Text></View>
        </View>
        <View style={styles.separator} />
        <Text style={styles.label}>Origem</Text>
        <Text style={styles.value}>{item.origin}</Text>
        <Text style={styles.label}>Destino</Text>
        <Text style={styles.value}>{item.destination}</Text>
        <View style={styles.detailsRow}>
          <Text style={styles.detail}>{transportLabels[item.transport]}</Text>
          <Text style={styles.detail}>{item.distanceMeters ? `${(item.distanceMeters / 1000).toFixed(1)} km` : "Distância n/d"}</Text>
          <Text style={styles.detail}>{item.invitedPeople.length} convidado(s)</Text>
        </View>
        <Text style={styles.label}>Horários</Text>
        <Text style={styles.value}>Previsto: {new Date(item.expectedArrival).toLocaleString("pt-BR")}</Text>
        <Text style={styles.value}>Real: {arrival ? arrival.toLocaleString("pt-BR") : "Não registrado"}</Text>
        <Text style={styles.label}>Checkpoints</Text>
        <Text style={styles.value}>{item.checkpoints.filter((point) => point.completed).length} de {item.checkpoints.length} concluídos</Text>
        {item.invitedPeople.length > 0 && <Text style={styles.value}>Pessoas: {item.invitedPeople.join(", ")}</Text>}
        {item.notices.length > 0 && (
          <>
            <Text style={styles.label}>Avisos e ocorrências</Text>
            {item.notices.map((notice) => (
              <Text key={notice.id} style={[styles.notice, notice.incident && styles.incident]}>{new Date(notice.createdAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })} — {notice.message}</Text>
            ))}
          </>
        )}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Histórico de corridas</Text>
      <Text style={styles.subtitle}>Todas as suas corridas concluídas ficam registradas aqui.</Text>
      {loading ? <ActivityIndicator color="#8B7CFF" style={{ marginTop: 35 }} /> : (
        <FlatList
          data={races}
          keyExtractor={(item) => item.id}
          renderItem={renderRace}
          contentContainerStyle={races.length ? styles.list : styles.emptyList}
          ListEmptyComponent={<View style={styles.empty}><Ionicons name="time-outline" size={44} color="#85819B" /><Text style={styles.emptyTitle}>Nenhuma corrida concluída</Text><Text style={styles.subtitle}>Quando você finalizar uma corrida, ela aparecerá aqui.</Text></View>}
          showsVerticalScrollIndicator={false}
          onRefresh={load}
          refreshing={loading}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#030013", paddingTop: 58, paddingHorizontal: 18 },
  title: { color: "#FFFFFF", fontSize: 23, fontWeight: "bold" },
  subtitle: { color: "#A5A2B8", fontSize: 13, lineHeight: 19, marginTop: 7, marginBottom: 17 },
  list: { paddingBottom: 30 },
  emptyList: { flexGrow: 1, justifyContent: "center" },
  empty: { alignItems: "center", gap: 10, padding: 25 },
  emptyTitle: { color: "#FFFFFF", fontSize: 17, fontWeight: "bold" },
  card: { backgroundColor: "#17142B", borderColor: "#393451", borderWidth: 1, borderRadius: 16, padding: 15, marginBottom: 13 },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  iconCircle: { width: 39, height: 39, borderRadius: 12, backgroundColor: "#302B4C", alignItems: "center", justifyContent: "center" },
  cardTitle: { color: "#FFFFFF", fontSize: 15, fontWeight: "bold" },
  dateText: { color: "#A5A2B8", fontSize: 11, marginTop: 3 },
  completed: { backgroundColor: "#244A3A", paddingHorizontal: 9, paddingVertical: 6, borderRadius: 8 },
  completedText: { color: "#8BE0B3", fontSize: 10, fontWeight: "bold" },
  separator: { height: 1, backgroundColor: "#393451", marginVertical: 13 },
  label: { color: "#8B7CFF", fontSize: 11, fontWeight: "bold", marginTop: 9, marginBottom: 3 },
  value: { color: "#E3E0F0", fontSize: 12, lineHeight: 18 },
  detailsRow: { flexDirection: "row", flexWrap: "wrap", gap: 7, marginTop: 10 },
  detail: { color: "#D1CEE0", backgroundColor: "#25213D", paddingHorizontal: 9, paddingVertical: 6, borderRadius: 7, fontSize: 11 },
  notice: { color: "#D1CEE0", fontSize: 12, lineHeight: 18, marginTop: 4 },
  incident: { color: "#FF9A9A" },
});
