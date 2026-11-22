import AsyncStorage from "@react-native-async-storage/async-storage";
import { Race } from "../types/corrida";

const STORAGE_KEY = "@rotacerta:corridas:v1";

export async function getRaces(): Promise<Race[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Erro ao carregar corridas:", error);
    return [];
  }
}

export async function saveRaces(races: Race[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(races));
}

export async function saveRace(race: Race): Promise<void> {
  const races = await getRaces();
  const index = races.findIndex((item) => item.id === race.id);
  if (index >= 0) races[index] = race;
  else races.unshift(race);
  await saveRaces(races);
}

export async function getActiveRace(): Promise<Race | null> {
  const races = await getRaces();
  return races.find((race) => race.status === "active") ?? null;
}

export async function updateRace(updatedRace: Race): Promise<void> {
  const races = await getRaces();
  const index = races.findIndex((race) => race.id === updatedRace.id);
  if (index < 0) races.unshift(updatedRace);
  else races[index] = updatedRace;
  await saveRaces(races);
}
