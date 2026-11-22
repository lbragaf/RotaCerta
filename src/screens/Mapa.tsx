
import React, { useCallback, useEffect, useRef, useState } from "react";
import { StatusBar } from "expo-status-bar";
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import MapView, {
  Marker,
  Polyline,
  UrlTile,
  Region,
} from "react-native-maps";
import * as Location from "expo-location";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { Race, TransportMode } from "../types/corrida";
import { getActiveRace, saveRace } from "../services/corridasStorage";

const MAPTILER_KEY = process.env.EXPO_PUBLIC_MAPTILER_KEY;
const ORS_KEY = process.env.EXPO_PUBLIC_ORS_KEY;
const CHECKPOINT_RADIUS = 30;
const WHEEL_ITEM_HEIGHT = 48;

const DEFAULT_REGION: Region = {
  latitude: -23.5505,
  longitude: -46.6333,
  latitudeDelta: 0.01,
  longitudeDelta: 0.01,
};

const transportOptions: {
  value: TransportMode;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { value: "walking", label: "A pé", icon: "walk-outline" },
  { value: "bicycle", label: "Bicicleta", icon: "bicycle-outline" },
  { value: "car", label: "Carro", icon: "car-outline" },
  { value: "motorcycle", label: "Moto", icon: "bicycle-outline" },
  { value: "bus", label: "Ônibus", icon: "bus-outline" },
];

type PopupData = {
  title: string;
  message: string;
  icon: keyof typeof Ionicons.glyphMap;
  type?: "success" | "error" | "info";
};

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function formatAddress(
  parts: Location.LocationGeocodedAddress[] | null,
  fallback: string,
) {
  if (!parts?.length) return fallback;

  const item = parts[0];

  return (
    [item.street, item.name, item.district, item.city, item.region]
      .filter(Boolean)
      .filter((value, index, array) => array.indexOf(value) === index)
      .join(", ") || fallback
  );
}

function makeCheckpoints(
  coords: { latitude: number; longitude: number }[],
) {
  if (coords.length < 4) return [];

  const count = Math.min(5, Math.max(2, Math.floor(coords.length / 35)));
  const result = [];

  for (let i = 1; i <= count; i++) {
    const index = Math.min(
      coords.length - 2,
      Math.floor((i * (coords.length - 1)) / (count + 1)),
    );

    result.push({
      id: makeId(),
      latitude: coords[index].latitude,
      longitude: coords[index].longitude,
      label: `Checkpoint ${i}`,
      completed: false,
    });
  }

  return result;
}

function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
) {
  const earthRadius = 6371000;
  const toRadians = (value: number) => (value * Math.PI) / 180;

  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) ** 2;

  return earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatDuration(seconds?: number) {
  if (!seconds) return "Não disponível";

  const minutes = Math.round(seconds / 60);

  if (minutes < 60) return `${minutes} min`;

  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;

  return remaining > 0
    ? `${hours}h ${remaining}min`
    : `${hours}h`;
}

// Coluna rolável do seletor de tempo.
function TimeWheel({
  label,
  value,
  max,
  onChange,
}: {
  label: string;
  value: number;
  max: number;
  onChange: (value: number) => void;
}) {
  const listRef = useRef<FlatList<number>>(null);
  const values = Array.from({ length: max + 1 }, (_, index) => index);

  useEffect(() => {
    const timer = setTimeout(() => {
      listRef.current?.scrollToOffset({
        offset: value * WHEEL_ITEM_HEIGHT,
        animated: false,
      });
    }, 50);

    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.wheelColumn}>
      <Text style={styles.wheelLabel}>{label}</Text>

      <View style={styles.wheelWindow}>
        <FlatList
          ref={listRef}
          data={values}
          keyExtractor={(item) => String(item)}
          showsVerticalScrollIndicator={false}
          snapToInterval={WHEEL_ITEM_HEIGHT}
          decelerationRate="fast"
          initialScrollIndex={value}
          getItemLayout={(_, index) => ({
            length: WHEEL_ITEM_HEIGHT,
            offset: WHEEL_ITEM_HEIGHT * index,
            index,
          })}
          onMomentumScrollEnd={(event) => {
            const index = Math.round(
              event.nativeEvent.contentOffset.y / WHEEL_ITEM_HEIGHT,
            );

            onChange(Math.max(0, Math.min(max, index)));
          }}
          contentContainerStyle={{
            paddingVertical: WHEEL_ITEM_HEIGHT,
          }}
          renderItem={({ item }) => (
            <View
              style={[
                styles.wheelItem,
                { height: WHEEL_ITEM_HEIGHT },
              ]}
            >
              <Text
                style={[
                  styles.wheelNumber,
                  item === value && styles.wheelNumberSelected,
                ]}
              >
                {String(item).padStart(2, "0")}
              </Text>
            </View>
          )}
        />

        <View pointerEvents="none" style={styles.wheelSelection} />
      </View>
    </View>
  );
}

export default function Mapa() {
  const mapRef = useRef<MapView>(null);
  const processingCheckpoints = useRef<string[]>([]);
  const locationSubscription = useRef<Location.LocationSubscription | null>(
    null,
  );

  const [location, setLocation] =
    useState<Location.LocationObject | null>(null);

  const [activeRace, setActiveRace] = useState<Race | null>(null);

  const [settingRun, setSettingRun] = useState(false);
  const [trackingRun, setTrackingRun] = useState(false);
  const [selectingDestination, setSelectingDestination] = useState(false);
  const [timePickerVisible, setTimePickerVisible] = useState(false);

  const [inviteInput, setInviteInput] = useState("");
  const [invitedPeople, setInvitedPeople] = useState<string[]>([]);

  const [destination, setDestination] = useState<{
    latitude: number;
    longitude: number;
    address: string;
  } | null>(null);

  const [transport, setTransport] = useState<TransportMode>("walking");

  // Duração escolhida no temporizador.
  const [durationHours, setDurationHours] = useState(1);
  const [durationMinutes, setDurationMinutes] = useState(0);
  const [durationSeconds, setDurationSeconds] = useState(0);

  const [pickerRegion, setPickerRegion] = useState<Region>(DEFAULT_REGION);
  const [pickerAddress, setPickerAddress] = useState(
    "Mova o mapa para escolher o destino",
  );

  const [loadingAddress, setLoadingAddress] = useState(false);
  const [creatingRace, setCreatingRace] = useState(false);

  const [popup, setPopup] = useState<PopupData | null>(null);
  const [noticeModal, setNoticeModal] = useState(false);
  const [etaModal, setEtaModal] = useState(false);
  const [selectedNotice, setSelectedNotice] = useState("");
  const [etaChange, setEtaChange] = useState(0);

  const showPopup = (
    title: string,
    message: string,
    icon: keyof typeof Ionicons.glyphMap = "information-circle-outline",
    type: "success" | "error" | "info" = "info",
  ) => {
    setPopup({ title, message, icon, type });
  };

  const closePopup = () => setPopup(null);

  useEffect(() => {
    async function getLocation() {
      try {
        const { status } =
          await Location.requestForegroundPermissionsAsync();

        if (status !== "granted") {
          showPopup(
            "Localização necessária",
            "Permita o acesso à localização para utilizar as corridas.",
            "location-outline",
            "error",
          );
          return;
        }

        const current = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });

        setLocation(current);

        setPickerRegion({
          latitude: current.coords.latitude,
          longitude: current.coords.longitude,
          latitudeDelta: 0.008,
          longitudeDelta: 0.008,
        });
      } catch {
        showPopup(
          "Erro de localização",
          "Não foi possível obter sua localização.",
          "location-outline",
          "error",
        );
      }
    }

    getLocation();
  }, []);

  useFocusEffect(
    useCallback(() => {
      let mounted = true;

      getActiveRace()
        .then((race) => {
          if (mounted) {
            setActiveRace(race);

            if (race) {
              setTrackingRun(true);
            }
          }
        })
        .catch(() => {
          if (mounted) {
            showPopup(
              "Erro",
              "Não foi possível carregar sua corrida atual.",
              "alert-circle-outline",
              "error",
            );
          }
        });

      return () => {
        mounted = false;
      };
    }, []),
  );

  const updateRace = async (updatedRace: Race) => {
    setActiveRace(updatedRace);
    await saveRace(updatedRace);
  };

  // Monitora a localização e conclui checkpoints automaticamente.
  useEffect(() => {
    if (!activeRace || activeRace.status !== "active") {
      locationSubscription.current?.remove();
      locationSubscription.current = null;
      return;
    }

    let cancelled = false;

    async function startTracking() {
      try {
        const permission =
          await Location.requestForegroundPermissionsAsync();

        if (permission.status !== "granted" || cancelled) return;

        locationSubscription.current?.remove();

        locationSubscription.current = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.BestForNavigation,
            distanceInterval: 5,
            timeInterval: 3000,
          },
          async (currentLocation) => {
            if (cancelled) return;

            setLocation(currentLocation);

            const race = activeRace as any;
            const checkpoints = race.checkpoints || [];

            const updatedCheckpoints = [...checkpoints];
            let changed = false;

            for (let i = 0; i < updatedCheckpoints.length; i++) {
              const checkpoint = updatedCheckpoints[i];

              if (
                checkpoint.completed ||
                processingCheckpoints.current.includes(checkpoint.id)
              ) {
                continue;
              }

              const distance = calculateDistance(
                currentLocation.coords.latitude,
                currentLocation.coords.longitude,
                checkpoint.latitude,
                checkpoint.longitude,
              );

              if (distance <= CHECKPOINT_RADIUS) {
                processingCheckpoints.current.push(checkpoint.id);

                updatedCheckpoints[i] = {
                  ...checkpoint,
                  completed: true,
                  completedAt: new Date().toISOString(),
                };

                changed = true;
              }
            }

            if (changed) {
              const updatedRace = {
                ...race,
                checkpoints: updatedCheckpoints,
              } as Race;

              try {
                await saveRace(updatedRace);

                if (!cancelled) {
                  setActiveRace(updatedRace);

                  showPopup(
                    "Checkpoint concluído!",
                    "Você chegou ao ponto do percurso. Seu progresso foi atualizado.",
                    "checkmark-circle",
                    "success",
                  );
                }
              } catch {
                showPopup(
                  "Erro ao salvar",
                  "Não foi possível salvar o progresso do checkpoint.",
                  "alert-circle-outline",
                  "error",
                );
              }
            }
          },
        );
      } catch {
        if (!cancelled) {
          showPopup(
            "Localização",
            "Não foi possível iniciar o acompanhamento da localização.",
            "location-outline",
            "error",
          );
        }
      }
    }

    startTracking();

    return () => {
      cancelled = true;
      locationSubscription.current?.remove();
      locationSubscription.current = null;
    };
  }, [activeRace?.id, activeRace?.status]);

  // Enquadra o trajeto no mapa quando uma corrida é carregada.
  useEffect(() => {
    if (!activeRace?.routeCoordinates?.length) return;

    const timer = setTimeout(() => {
      mapRef.current?.fitToCoordinates(activeRace.routeCoordinates, {
        edgePadding: {
          top: 130,
          right: 55,
          bottom: 180,
          left: 55,
        },
        animated: true,
      });
    }, 500);

    return () => clearTimeout(timer);
  }, [activeRace?.id]);

  function openCreateModal() {
    if (!location) {
      showPopup(
        "Aguarde",
        "Ainda estamos obtendo sua localização.",
        "location-outline",
      );
      return;
    }

    setDestination(null);
    setInvitedPeople([]);
    setInviteInput("");

    // Duração inicial: uma hora.
    setDurationHours(1);
    setDurationMinutes(0);
    setDurationSeconds(0);

    setSettingRun(true);
  }

  function addPerson() {
    const person = inviteInput.trim();

    if (!person) return;

    if (
      invitedPeople.some(
        (item) => item.toLowerCase() === person.toLowerCase(),
      )
    ) {
      showPopup(
        "Convidado",
        "Essa pessoa já foi adicionada.",
        "people-outline",
      );
      return;
    }

    setInvitedPeople((previous) => [...previous, person]);
    setInviteInput("");
  }

  function closeCreateModal() {
    Keyboard.dismiss();
    setSettingRun(false);
    setSelectingDestination(false);
    setTimePickerVisible(false);
  }

  async function confirmDestination() {
    setLoadingAddress(true);

    try {
      const coordinate = {
        latitude: pickerRegion.latitude,
        longitude: pickerRegion.longitude,
      };

      const addresses =
        await Location.reverseGeocodeAsync(coordinate);

      const address = formatAddress(
        addresses,
        `${coordinate.latitude.toFixed(5)}, ${coordinate.longitude.toFixed(5)}`,
      );

      setDestination({ ...coordinate, address });
      setPickerAddress(address);
      setSelectingDestination(false);
    } catch {
      showPopup(
        "Endereço",
        "Não foi possível identificar o endereço. Tente novamente.",
        "location-outline",
        "error",
      );
    } finally {
      setLoadingAddress(false);
    }
  }

  async function createRun() {
    if (!location || !destination) {
      showPopup(
        "Dados incompletos",
        "Escolha o destino antes de criar a corrida.",
        "alert-circle-outline",
        "error",
      );
      return;
    }

    if (!ORS_KEY) {
      showPopup(
        "Configuração necessária",
        "A chave EXPO_PUBLIC_ORS_KEY não foi encontrada. Confira o arquivo .env e reinicie o Expo.",
        "settings-outline",
        "error",
      );
      return;
    }

    const totalDurationSeconds =
      durationHours * 3600 +
      durationMinutes * 60 +
      durationSeconds;

    if (totalDurationSeconds <= 0) {
      showPopup(
        "Duração inválida",
        "Escolha um tempo maior que zero.",
        "time-outline",
        "error",
      );
      return;
    }

    if (totalDurationSeconds > 24 * 60 * 60) {
      showPopup(
        "Duração inválida",
        "A duração máxima permitida é de 24 horas.",
        "time-outline",
        "error",
      );
      return;
    }

    setCreatingRace(true);

    try {
      const profile =
        transport === "walking"
          ? "foot-walking"
          : transport === "bicycle"
            ? "cycling-regular"
            : "driving-car";

      const response = await fetch(
        `https://api.openrouteservice.org/v2/directions/${profile}/geojson`,
        {
          method: "POST",
          headers: {
            Authorization: ORS_KEY,
            "Content-Type": "application/json",
            Accept: "application/geo+json, application/json",
          },
          body: JSON.stringify({
            coordinates: [
              [location.coords.longitude, location.coords.latitude],
              [destination.longitude, destination.latitude],
            ],
            instructions: false,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data?.error?.message ||
            data?.message ||
            "Não foi possível calcular a rota.",
        );
      }

      const feature = data?.features?.[0];
      const rawCoordinates = feature?.geometry?.coordinates;

      if (!Array.isArray(rawCoordinates) || rawCoordinates.length < 2) {
        throw new Error("A API não retornou uma rota válida.");
      }

      const routeCoordinates = rawCoordinates.map(
        (point: number[]) => ({
          latitude: point[1],
          longitude: point[0],
        }),
      );

      const summary = feature?.properties?.summary;

      const originAddresses =
        await Location.reverseGeocodeAsync({
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        });

      const originAddress = formatAddress(
        originAddresses,
        `${location.coords.latitude.toFixed(5)}, ${location.coords.longitude.toFixed(5)}`,
      );

      // Usa o mesmo instante como início e base para a previsão.
      const startedAt = new Date();
      const arrival = new Date(
        startedAt.getTime() + totalDurationSeconds * 1000,
      );

      const race: Race = {
        id: makeId(),
        status: "active",
        origin: originAddress,
        originLatitude: location.coords.latitude,
        originLongitude: location.coords.longitude,
        destination: destination.address,
        destinationLatitude: destination.latitude,
        destinationLongitude: destination.longitude,
        transport,
        routeCoordinates,
        checkpoints: makeCheckpoints(routeCoordinates),
        invitedPeople,
        createdAt: startedAt.toISOString(),
        expectedArrival: arrival.toISOString(),
        notices: [],
        distanceMeters: summary?.distance,
        durationSeconds: summary?.duration,
      } as Race;

      await saveRace(race);

      setActiveRace(race);
      setSettingRun(false);
      setTrackingRun(true);

      Keyboard.dismiss();

      setTimeout(() => {
        mapRef.current?.fitToCoordinates(routeCoordinates, {
          edgePadding: {
            top: 130,
            right: 55,
            bottom: 180,
            left: 55,
          },
          animated: true,
        });
      }, 400);

      showPopup(
        "Corrida iniciada!",
        "Sua corrida foi criada. O acompanhamento já está disponível no mapa.",
        "checkmark-circle",
        "success",
      );
    } catch (error: any) {
      showPopup(
        "Erro ao criar corrida",
        error?.message ||
          "Verifique sua conexão e tente novamente.",
        "alert-circle-outline",
        "error",
      );
    } finally {
      setCreatingRace(false);
    }
  }

  const quickNotices = [
    "Posso atrasar um pouco",
    "Posso chegar mais cedo",
    "Preciso adiar minha chegada",
    "Estou no horário previsto",
    "Estou fazendo uma parada rápida",
    "O trânsito está complicado",
    "Preciso mudar minha rota",
    "Tive um imprevisto",
    "Estou chegando!",
    "Podem me esperar um pouquinho?",
    "Já saí!",
    "Cheguei ao destino.",
  ];

  async function registerNotice(message: string) {
    if (!activeRace) return;

    try {
      const race = activeRace as any;

      const updatedRace = {
        ...race,
        notices: [
          ...(race.notices || []),
          {
            id: makeId(),
            message,
            createdAt: new Date().toISOString(),
          },
        ],
      } as Race;

      await updateRace(updatedRace);

      setNoticeModal(false);
      setSelectedNotice("");

      showPopup(
        "Aviso registrado",
        "Seu aviso foi registrado na corrida.",
        "checkmark-circle",
        "success",
      );
    } catch {
      showPopup(
        "Erro ao registrar",
        "Não foi possível salvar seu aviso.",
        "alert-circle-outline",
        "error",
      );
    }
  }

  async function confirmEtaChange() {
    if (!activeRace || etaChange === 0) return;

    try {
      const race = activeRace as any;
      const currentArrival = new Date(race.expectedArrival);
      currentArrival.setMinutes(
        currentArrival.getMinutes() + etaChange,
      );

      const updatedRace = {
        ...race,
        expectedArrival: currentArrival.toISOString(),
        notices: [
          ...(race.notices || []),
          {
            id: makeId(),
            message: `Previsão de chegada alterada em ${etaChange > 0 ? "+" : ""}${etaChange} minutos.`,
            createdAt: new Date().toISOString(),
          },
        ],
      } as Race;

      await updateRace(updatedRace);

      setEtaModal(false);
      setEtaChange(0);

      showPopup(
        "Previsão atualizada",
        "O novo horário previsto foi salvo na corrida.",
        "time",
        "success",
      );
    } catch {
      showPopup(
        "Erro",
        "Não foi possível atualizar o horário.",
        "alert-circle-outline",
        "error",
      );
    }
  }

  async function finishRace() {
    if (!activeRace) return;

    try {
      const race = activeRace as any;

      const completedRace = {
        ...race,
        status: "completed",
        actualArrival: new Date().toISOString(),
      } as Race;

      await saveRace(completedRace);

      locationSubscription.current?.remove();
      locationSubscription.current = null;

      setActiveRace(null);
      setTrackingRun(false);

      showPopup(
        "Corrida concluída!",
        "Sua corrida foi finalizada. Os dados foram enviados para o histórico.",
        "checkmark-circle",
        "success",
      );
    } catch {
      showPopup(
        "Erro ao concluir",
        "Não foi possível salvar a conclusão da corrida.",
        "alert-circle-outline",
        "error",
      );
    }
  }

  const initialRegion = location
    ? {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        latitudeDelta: 0.008,
        longitudeDelta: 0.008,
      }
    : DEFAULT_REGION;

  const checkpoints = (activeRace as any)?.checkpoints || [];

  const completedCount = checkpoints.filter(
    (checkpoint: any) => checkpoint.completed,
  ).length;

  const progress =
    checkpoints.length > 0
      ? completedCount / checkpoints.length
      : 0;

  const totalDurationSeconds =
    durationHours * 3600 +
    durationMinutes * 60 +
    durationSeconds;

  const estimatedArrival = new Date(
    Date.now() + totalDurationSeconds * 1000,
  );

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        mapType="none"
        initialRegion={initialRegion}
        showsUserLocation={!!location}
      >
        {MAPTILER_KEY ? (
          <UrlTile
            urlTemplate={`https://api.maptiler.com/maps/streets-v4/256/{z}/{x}/{y}.png?key=${MAPTILER_KEY}`}
            maximumZ={19}
            tileSize={256}
          />
        ) : null}

        {location && (
          <Marker
            coordinate={{
              latitude: location.coords.latitude,
              longitude: location.coords.longitude,
            }}
            title="Minha localização"
            description="Você está aqui"
          />
        )}

        {activeRace?.routeCoordinates?.length ? (
          <>
            <Polyline
              coordinates={activeRace.routeCoordinates}
              strokeColor="#8B7CFF"
              strokeWidth={5}
            />

            <Marker
              coordinate={{
                latitude: activeRace.destinationLatitude,
                longitude: activeRace.destinationLongitude,
              }}
              title="Destino"
              pinColor="#8B7CFF"
            />

            {checkpoints.map((checkpoint: any, index: number) => (
              <Marker
                key={checkpoint.id}
                coordinate={{
                  latitude: checkpoint.latitude,
                  longitude: checkpoint.longitude,
                }}
                title={checkpoint.label || `Checkpoint ${index + 1}`}
                description={
                  checkpoint.completed
                    ? "Checkpoint concluído"
                    : "Ponto de passagem"
                }
              >
                <View
                  style={[
                    styles.checkpointMarker,
                    checkpoint.completed &&
                      styles.checkpointCompleted,
                  ]}
                >
                  <Ionicons
                    name={
                      checkpoint.completed
                        ? "checkmark"
                        : "flag"
                    }
                    size={17}
                    color="#FFFFFF"
                  />
                </View>
              </Marker>
            ))}
          </>
        ) : null}
      </MapView>

      <View style={styles.info}>
        <Ionicons name="location" size={22} color="#8B7CFF" />
        <Text style={styles.infoText}>
          {location ? "Localização ativa" : "Obtendo localização..."}
        </Text>
      </View>

      {activeRace ? (
        <Pressable
          style={styles.startRunButton}
          onPress={() => setTrackingRun(true)}
        >
          <Ionicons name="navigate" size={22} color="#FFFFFF" />
          <Text style={styles.startRunButtonText}>
            Acompanhar corrida
          </Text>
        </Pressable>
      ) : (
        <Pressable
          style={styles.startRunButton}
          onPress={openCreateModal}
        >
          <Ionicons
            name="add-circle-outline"
            size={23}
            color="#FFFFFF"
          />
          <Text style={styles.startRunButtonText}>
            Adicionar corrida
          </Text>
        </Pressable>
      )}

      {/* POPUP DE CRIAÇÃO */}
      <Modal
        visible={settingRun}
        transparent
        animationType="fade"
        onRequestClose={closeCreateModal}
        statusBarTranslucent
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <ScrollView
            style={styles.modalScroll}
            contentContainerStyle={styles.modalScrollContent}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.modalContainer}>
              <View style={styles.modalHeader}>
                <Pressable
                  onPress={closeCreateModal}
                  style={styles.closeButton}
                >
                  <Ionicons name="close" size={25} color="#FFFFFF" />
                </Pressable>

                <Text style={styles.modalTitle}>Nova corrida</Text>
              </View>

              <Text style={styles.modalDescription}>
                Defina seu destino, o tempo estimado para chegar e quem
                poderá acompanhar sua jornada.
              </Text>

              <Text style={styles.sectionTitle}>
                Ponto de partida
              </Text>

              <View style={styles.readOnlyField}>
                <Ionicons
                  name="navigate-circle-outline"
                  size={21}
                  color="#8B7CFF"
                />
                <Text style={styles.fieldText}>
                  {location
                    ? "Sua localização atual"
                    : "Obtendo localização..."}
                </Text>
              </View>

              <Text style={styles.sectionTitle}>Destino</Text>

              <Pressable
                style={styles.destinationButton}
                onPress={() => {
                  const region = location
                    ? {
                        latitude: location.coords.latitude,
                        longitude: location.coords.longitude,
                        latitudeDelta: 0.008,
                        longitudeDelta: 0.008,
                      }
                    : DEFAULT_REGION;

                  setPickerRegion(
                    destination
                      ? {
                          ...region,
                          latitude: destination.latitude,
                          longitude: destination.longitude,
                        }
                      : region,
                  );

                  setSelectingDestination(true);
                }}
              >
                <Ionicons
                  name="map-outline"
                  size={21}
                  color="#8B7CFF"
                />

                <Text
                  style={[
                    styles.fieldText,
                    !destination && { color: "#85819B" },
                  ]}
                  numberOfLines={2}
                >
                  {destination?.address ||
                    "Escolher destino pelo mapa"}
                </Text>

                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color="#A5A2B8"
                />
              </Pressable>

              <Text style={styles.sectionTitle}>
                Meio de transporte
              </Text>

              <View style={styles.transportGrid}>
                {transportOptions.map((option) => (
                  <Pressable
                    key={option.value}
                    onPress={() => setTransport(option.value)}
                    style={[
                      styles.transportOption,
                      transport === option.value &&
                        styles.transportSelected,
                    ]}
                  >
                    <Ionicons
                      name={option.icon}
                      size={20}
                      color={
                        transport === option.value
                          ? "#FFFFFF"
                          : "#A5A2B8"
                      }
                    />

                    <Text
                      style={[
                        styles.transportText,
                        transport === option.value && {
                          color: "#FFFFFF",
                        },
                      ]}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {(transport === "motorcycle" ||
                transport === "bus") && (
                <Text style={styles.helperText}>
                  {transport === "motorcycle"
                    ? "A moto utilizará o perfil de rota de carro como aproximação."
                    : "Ônibus ainda não possui cálculo de transporte público; será usada uma rota de carro como referência."}
                </Text>
              )}

              {/* SELETOR DE DURAÇÃO */}
              <Text style={styles.sectionTitle}>
                Tempo estimado para chegar
              </Text>

              <Pressable
                style={styles.durationButton}
                onPress={() => setTimePickerVisible(true)}
              >
                <Ionicons
                  name="timer-outline"
                  size={25}
                  color="#8B7CFF"
                />

                <View style={{ flex: 1 }}>
                  <Text style={styles.durationButtonTitle}>
                    Duração do trajeto
                  </Text>

                  <Text style={styles.durationButtonValue}>
                    {String(durationHours).padStart(2, "0")}:
                    {String(durationMinutes).padStart(2, "0")}:
                    {String(durationSeconds).padStart(2, "0")}
                  </Text>
                </View>

                <Ionicons
                  name="chevron-forward"
                  size={21}
                  color="#A5A2B8"
                />
              </Pressable>

              <View style={styles.arrivalPreview}>
                <Ionicons
                  name="flag-outline"
                  size={22}
                  color="#8B7CFF"
                />

                <View style={{ flex: 1 }}>
                  <Text style={styles.arrivalPreviewTitle}>
                    Previsão de chegada
                  </Text>

                  <Text style={styles.arrivalPreviewText}>
                    {estimatedArrival.toLocaleTimeString("pt-BR", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </Text>

                  <Text style={styles.helperText}>
                    Calculada a partir do início da corrida
                  </Text>
                </View>
              </View>

              <View style={styles.inviteSection}>
                <Text style={styles.sectionTitle}>
                  Adicionar pessoas
                </Text>

                <Text style={styles.inputDescription}>
                  Digite o nome ou ID de usuário da pessoa.
                </Text>

                <View style={styles.inputContainer}>
                  <TextInput
                    style={styles.input}
                    placeholder="Nome ou ID de usuário"
                    placeholderTextColor="#85819B"
                    value={inviteInput}
                    onChangeText={setInviteInput}
                    autoCapitalize="none"
                    returnKeyType="done"
                    onSubmitEditing={addPerson}
                  />

                  <Pressable
                    style={styles.addButton}
                    onPress={addPerson}
                  >
                    <Ionicons
                      name="add"
                      size={25}
                      color="#FFFFFF"
                    />
                  </Pressable>
                </View>
              </View>

              <View style={styles.peopleSection}>
                <Text style={styles.sectionTitle}>
                  Pessoas convidadas ({invitedPeople.length})
                </Text>

                {invitedPeople.length === 0 ? (
                  <View style={styles.emptyContainer}>
                    <Ionicons
                      name="people-outline"
                      size={30}
                      color="#85819B"
                    />
                    <Text style={styles.emptyText}>
                      Nenhuma pessoa adicionada ainda.
                    </Text>
                  </View>
                ) : (
                  <View style={styles.peopleList}>
                    {invitedPeople.map((person) => (
                      <View key={person} style={styles.personCard}>
                        <View style={styles.personInfo}>
                          <Ionicons
                            name="person-circle-outline"
                            size={28}
                            color="#8B7CFF"
                          />
                          <Text style={styles.personName}>
                            {person}
                          </Text>
                        </View>

                        <Pressable
                          onPress={() =>
                            setInvitedPeople((previous) =>
                              previous.filter(
                                (item) => item !== person,
                              ),
                            )
                          }
                        >
                          <Ionicons
                            name="close-circle-outline"
                            size={23}
                            color="#A5A2B8"
                          />
                        </Pressable>
                      </View>
                    ))}
                  </View>
                )}
              </View>

              <Pressable
                style={[
                  styles.createRunButton,
                  creatingRace && { opacity: 0.65 },
                ]}
                disabled={creatingRace}
                onPress={createRun}
              >
                {creatingRace ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Ionicons
                    name="people"
                    size={20}
                    color="#FFFFFF"
                  />
                )}

                <Text style={styles.createRunButtonText}>
                  {creatingRace
                    ? "Calculando rota..."
                    : "Criar corrida"}
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>

      {/* POPUP DO TEMPORIZADOR */}
      <Modal
        visible={timePickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setTimePickerVisible(false)}
        statusBarTranslucent
      >
        <View style={styles.modalOverlay}>
          <View style={styles.timePickerModal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                Definir duração
              </Text>

              <Pressable
                onPress={() => setTimePickerVisible(false)}
                style={styles.closeButton}
              >
                <Ionicons
                  name="close"
                  size={23}
                  color="#FFFFFF"
                />
              </Pressable>
            </View>

            <Text style={styles.modalDescription}>
              Quanto tempo você estima para chegar ao destino?
            </Text>

            <View style={styles.wheelsContainer}>
              <TimeWheel
                label="Horas"
                value={durationHours}
                max={24}
                onChange={setDurationHours}
              />

              <Text style={styles.wheelSeparator}>:</Text>

              <TimeWheel
                label="Minutos"
                value={durationMinutes}
                max={59}
                onChange={setDurationMinutes}
              />

              <Text style={styles.wheelSeparator}>:</Text>

              <TimeWheel
                label="Segundos"
                value={durationSeconds}
                max={59}
                onChange={setDurationSeconds}
              />
            </View>

            <View style={styles.selectedDurationPreview}>
              <Ionicons
                name="time-outline"
                size={20}
                color="#8B7CFF"
              />

              <Text style={styles.selectedDurationText}>
                {String(durationHours).padStart(2, "0")}:
                {String(durationMinutes).padStart(2, "0")}:
                {String(durationSeconds).padStart(2, "0")}
              </Text>
            </View>

            <Pressable
              style={styles.createRunButton}
              onPress={() => setTimePickerVisible(false)}
            >
              <Ionicons
                name="checkmark"
                size={20}
                color="#FFFFFF"
              />
              <Text style={styles.createRunButtonText}>
                Confirmar duração
              </Text>
            </Pressable>

            <Pressable
              style={styles.cancelTimeButton}
              onPress={() => setTimePickerVisible(false)}
            >
              <Text style={styles.cancelTimeText}>Cancelar</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* SELETOR DE DESTINO */}
      <Modal
        visible={selectingDestination}
        animationType="slide"
        onRequestClose={() => setSelectingDestination(false)}
      >
        <View style={styles.pickerContainer}>
          <MapView
            style={StyleSheet.absoluteFill}
            mapType="none"
            initialRegion={pickerRegion}
            onRegionChangeComplete={setPickerRegion}
          >
            {MAPTILER_KEY ? (
              <UrlTile
                urlTemplate={`https://api.maptiler.com/maps/streets-v4/256/{z}/{x}/{y}.png?key=${MAPTILER_KEY}`}
                maximumZ={19}
                tileSize={256}
              />
            ) : null}
          </MapView>

          <View pointerEvents="none" style={styles.centerPin}>
            <Ionicons
              name="location"
              size={43}
              color="#8B7CFF"
            />
          </View>

          <View style={styles.pickerTop}>
            <Pressable
              style={styles.pickerBack}
              onPress={() => setSelectingDestination(false)}
            >
              <Ionicons
                name="arrow-back"
                size={23}
                color="#FFFFFF"
              />
            </Pressable>

            <Text style={styles.pickerTitle}>
              Escolha o destino
            </Text>
          </View>

          <View style={styles.pickerBottom}>
            <Text style={styles.pickerHint}>
              Arraste o mapa até o pino ficar sobre o destino desejado.
            </Text>

            <Pressable
              style={styles.confirmDestination}
              onPress={confirmDestination}
              disabled={loadingAddress}
            >
              {loadingAddress ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Ionicons
                  name="checkmark"
                  size={21}
                  color="#FFFFFF"
                />
              )}

              <Text style={styles.createRunButtonText}>
                {loadingAddress
                  ? "Identificando endereço..."
                  : "Confirmar destino"}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* POPUP DE ACOMPANHAMENTO */}
      <Modal
        visible={trackingRun}
        transparent
        animationType="fade"
        onRequestClose={() => setTrackingRun(false)}
        statusBarTranslucent
      >
        <View style={styles.modalOverlay}>
          <View style={styles.trackingContainer}>
            <View style={styles.modalHeader}>
              <Pressable
                onPress={() => setTrackingRun(false)}
                style={styles.closeButton}
              >
                <Ionicons
                  name="close"
                  size={25}
                  color="#FFFFFF"
                />
              </Pressable>

              <Text style={styles.modalTitle}>
                Acompanhar corrida
              </Text>
            </View>

            {activeRace && (
              <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 12 }}
              >
                <View style={styles.activeBadge}>
                  <View style={styles.activeDot} />
                  <Text style={styles.activeBadgeText}>
                    Corrida em andamento
                  </Text>
                </View>

                <Text style={styles.sectionTitle}>
                  Seu destino
                </Text>

                <View style={styles.readOnlyField}>
                  <Ionicons
                    name="location"
                    size={21}
                    color="#8B7CFF"
                  />
                  <Text style={styles.fieldText}>
                    {activeRace.destination}
                  </Text>
                </View>

                <Text style={styles.sectionTitle}>
                  Progresso dos checkpoints
                </Text>

                <View style={styles.progressBackground}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${progress * 100}%` },
                    ]}
                  />
                </View>

                <Text style={styles.progressText}>
                  {completedCount} de {checkpoints.length} checkpoints concluídos
                </Text>

                {checkpoints.map(
                  (checkpoint: any, index: number) => (
                    <View
                      key={checkpoint.id}
                      style={styles.checkpointRow}
                    >
                      <View
                        style={[
                          styles.checkpointIcon,
                          checkpoint.completed &&
                            styles.checkpointIconDone,
                        ]}
                      >
                        <Ionicons
                          name={
                            checkpoint.completed
                              ? "checkmark"
                              : "flag-outline"
                          }
                          size={18}
                          color="#FFFFFF"
                        />
                      </View>

                      <View style={{ flex: 1 }}>
                        <Text style={styles.checkpointTitle}>
                          {checkpoint.label ||
                            `Checkpoint ${index + 1}`}
                        </Text>

                        <Text style={styles.checkpointSubtitle}>
                          {checkpoint.completed
                            ? "Concluído automaticamente"
                            : "Será concluído ao chegar a 30 metros"}
                        </Text>
                      </View>

                      {checkpoint.completed && (
                        <Ionicons
                          name="checkmark-circle"
                          size={21}
                          color="#65D6A5"
                        />
                      )}
                    </View>
                  ),
                )}

                <Text style={styles.sectionTitle}>
                  Informações da rota
                </Text>

                <View style={styles.routeInfo}>
                  <View style={styles.routeInfoItem}>
                    <Ionicons
                      name="navigate-outline"
                      size={20}
                      color="#8B7CFF"
                    />
                    <Text style={styles.routeInfoText}>
                      {activeRace.distanceMeters
                        ? `${(activeRace.distanceMeters / 1000).toFixed(1)} km`
                        : "Distância indisponível"}
                    </Text>
                  </View>

                  <View style={styles.routeInfoItem}>
                    <Ionicons
                      name="time-outline"
                      size={20}
                      color="#8B7CFF"
                    />
                    <Text style={styles.routeInfoText}>
                      {formatDuration(activeRace.durationSeconds)}
                    </Text>
                  </View>
                </View>

                <Text style={styles.sectionTitle}>
                  Avisos rápidos
                </Text>

                <Pressable
                  style={styles.secondaryButton}
                  onPress={() => setNoticeModal(true)}
                >
                  <Ionicons
                    name="chatbubble-ellipses-outline"
                    size={20}
                    color="#FFFFFF"
                  />
                  <Text style={styles.secondaryButtonText}>
                    Registrar um aviso
                  </Text>
                </Pressable>

                <Pressable
                  style={styles.secondaryButton}
                  onPress={() => setEtaModal(true)}
                >
                  <Ionicons
                    name="time-outline"
                    size={20}
                    color="#FFFFFF"
                  />
                  <Text style={styles.secondaryButtonText}>
                    Alterar previsão de chegada
                  </Text>
                </Pressable>

                <Pressable
                  style={styles.finishButton}
                  onPress={finishRace}
                >
                  <Ionicons
                    name="flag"
                    size={20}
                    color="#FFFFFF"
                  />
                  <Text style={styles.createRunButtonText}>
                    Concluir corrida
                  </Text>
                </Pressable>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* POPUP DE AVISOS */}
      <Modal
        visible={noticeModal}
        transparent
        animationType="fade"
        onRequestClose={() => setNoticeModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.smallModal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                Registrar aviso
              </Text>

              <Pressable
                onPress={() => setNoticeModal(false)}
                style={styles.closeButton}
              >
                <Ionicons
                  name="close"
                  size={23}
                  color="#FFFFFF"
                />
              </Pressable>
            </View>

            <ScrollView
              style={{ maxHeight: 380 }}
              showsVerticalScrollIndicator={false}
            >
              {quickNotices.map((notice) => (
                <Pressable
                  key={notice}
                  style={[
                    styles.noticeOption,
                    selectedNotice === notice &&
                      styles.noticeOptionSelected,
                  ]}
                  onPress={() => setSelectedNotice(notice)}
                >
                  <Text style={styles.noticeOptionText}>
                    {notice}
                  </Text>

                  {selectedNotice === notice && (
                    <Ionicons
                      name="checkmark-circle"
                      size={20}
                      color="#8B7CFF"
                    />
                  )}
                </Pressable>
              ))}
            </ScrollView>

            <Pressable
              style={[
                styles.createRunButton,
                !selectedNotice && { opacity: 0.5 },
              ]}
              disabled={!selectedNotice}
              onPress={() => registerNotice(selectedNotice)}
            >
              <Text style={styles.createRunButtonText}>
                Enviar aviso
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* POPUP DE ALTERAÇÃO DE HORÁRIO */}
      <Modal
        visible={etaModal}
        transparent
        animationType="fade"
        onRequestClose={() => setEtaModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.smallModal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                Alterar previsão
              </Text>

              <Pressable
                onPress={() => setEtaModal(false)}
                style={styles.closeButton}
              >
                <Ionicons
                  name="close"
                  size={23}
                  color="#FFFFFF"
                />
              </Pressable>
            </View>

            <Text style={styles.modalDescription}>
              Escolha quantos minutos deseja acrescentar ou retirar
              da previsão de chegada.
            </Text>

            <View style={styles.etaOptions}>
              {[-60, -30, -15, -10, -5, 5, 10, 15, 30, 60].map(
                (minutes) => (
                  <Pressable
                    key={minutes}
                    onPress={() => setEtaChange(minutes)}
                    style={[
                      styles.etaOption,
                      etaChange === minutes &&
                        styles.etaOptionSelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.etaOptionText,
                        etaChange === minutes && {
                          color: "#FFFFFF",
                        },
                      ]}
                    >
                      {minutes > 0 ? "+" : ""}
                      {minutes} min
                    </Text>
                  </Pressable>
                ),
              )}
            </View>

            <Pressable
              style={[
                styles.createRunButton,
                etaChange === 0 && { opacity: 0.5 },
              ]}
              disabled={etaChange === 0}
              onPress={confirmEtaChange}
            >
              <Text style={styles.createRunButtonText}>
                Confirmar alteração
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* POPUP PERSONALIZADO DE CONFIRMAÇÃO E ERRO */}
      <Modal
        visible={!!popup}
        transparent
        animationType="fade"
        onRequestClose={closePopup}
        statusBarTranslucent
      >
        <View style={styles.modalOverlay}>
          <View style={styles.alertContainer}>
            <View
              style={[
                styles.alertIcon,
                popup?.type === "success" &&
                  styles.alertIconSuccess,
                popup?.type === "error" &&
                  styles.alertIconError,
              ]}
            >
              <Ionicons
                name={popup?.icon || "information-circle-outline"}
                size={34}
                color="#FFFFFF"
              />
            </View>

            <Text style={styles.alertTitle}>
              {popup?.title}
            </Text>

            <Text style={styles.alertMessage}>
              {popup?.message}
            </Text>

            <Pressable
              style={styles.alertButton}
              onPress={closePopup}
            >
              <Text style={styles.createRunButtonText}>
                Entendi
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <StatusBar style="light" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#17142B",
  },
  map: {
    flex: 1,
  },
  info: {
    position: "absolute",
    top: 45,
    alignSelf: "center",
    backgroundColor: "#25213D",
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 12,
    elevation: 5,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    borderWidth: 1,
    borderColor: "#393451",
  },
  infoText: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  startRunButton: {
    position: "absolute",
    bottom: 35,
    alignSelf: "center",
    backgroundColor: "#8B7CFF",
    paddingVertical: 16,
    paddingHorizontal: 28,
    borderRadius: 15,
    elevation: 5,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  startRunButtonText: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.72)",
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
  },
  modalScroll: {
    flex: 1,
    width: "100%",
  },
  modalScrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 20,
  },
  modalContainer: {
    width: "100%",
    maxWidth: 460,
    backgroundColor: "#17142B",
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: "#393451",
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
    justifyContent: "space-between",
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "#25213D",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  modalTitle: {
    flex: 1,
    fontSize: 21,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  modalDescription: {
    fontSize: 14,
    lineHeight: 21,
    color: "#A5A2B8",
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginBottom: 9,
    marginTop: 13,
  },
  readOnlyField: {
    backgroundColor: "#25213D",
    borderRadius: 12,
    padding: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  fieldText: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: 14,
  },
  destinationButton: {
    backgroundColor: "#25213D",
    borderRadius: 12,
    padding: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 50,
  },
  transportGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  transportOption: {
    minWidth: "30%",
    flexGrow: 1,
    backgroundColor: "#25213D",
    borderRadius: 11,
    borderWidth: 1,
    borderColor: "#393451",
    paddingVertical: 11,
    alignItems: "center",
    gap: 5,
  },
  transportSelected: {
    backgroundColor: "#6F60E8",
    borderColor: "#8B7CFF",
  },
  transportText: {
    color: "#C3C0D2",
    fontSize: 12,
    fontWeight: "600",
  },
  helperText: {
    color: "#A5A2B8",
    fontSize: 11,
    marginTop: 7,
    lineHeight: 16,
  },

  // Seletor de duração no estilo do temporizador Android.
  durationButton: {
    backgroundColor: "#25213D",
    borderRadius: 13,
    padding: 15,
    borderWidth: 1,
    borderColor: "#393451",
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
  },
  durationButtonTitle: {
    color: "#A5A2B8",
    fontSize: 12,
  },
  durationButtonValue: {
    color: "#FFFFFF",
    fontSize: 23,
    fontWeight: "bold",
    marginTop: 3,
    fontVariant: ["tabular-nums"],
  },
  arrivalPreview: {
    backgroundColor: "#25213D",
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#393451",
    padding: 15,
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  arrivalPreviewTitle: {
    color: "#A5A2B8",
    fontSize: 12,
  },
  arrivalPreviewText: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "bold",
    marginTop: 3,
  },
  timePickerModal: {
    width: "100%",
    maxWidth: 390,
    backgroundColor: "#17142B",
    borderRadius: 20,
    padding: 22,
    borderWidth: 1,
    borderColor: "#393451",
  },
  wheelsContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 20,
  },
  wheelColumn: {
    flex: 1,
    alignItems: "center",
  },
  wheelLabel: {
    color: "#A5A2B8",
    fontSize: 12,
    marginBottom: 12,
  },
  wheelWindow: {
    height: 144,
    width: "100%",
    overflow: "hidden",
    position: "relative",
  },
  wheelItem: {
    justifyContent: "center",
    alignItems: "center",
  },
  wheelNumber: {
    color: "#77738D",
    fontSize: 23,
    fontWeight: "500",
    fontVariant: ["tabular-nums"],
  },
  wheelNumberSelected: {
    color: "#FFFFFF",
    fontSize: 30,
    fontWeight: "bold",
  },
  wheelSelection: {
    position: "absolute",
    top: 48,
    left: 3,
    right: 3,
    height: 48,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#8B7CFF",
    backgroundColor: "rgba(139,124,255,0.10)",
  },
  wheelSeparator: {
    color: "#8B7CFF",
    fontSize: 27,
    fontWeight: "bold",
    marginTop: 24,
  },
  selectedDurationPreview: {
    backgroundColor: "#25213D",
    borderRadius: 12,
    padding: 13,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
  },
  selectedDurationText: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "bold",
    fontVariant: ["tabular-nums"],
  },
  cancelTimeButton: {
    padding: 12,
    alignItems: "center",
  },
  cancelTimeText: {
    color: "#A5A2B8",
    fontSize: 14,
    fontWeight: "600",
  },

  inviteSection: {
    marginTop: 8,
  },
  inputDescription: {
    fontSize: 12,
    color: "#A5A2B8",
    marginBottom: 10,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  input: {
    flex: 1,
    backgroundColor: "#25213D",
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 13,
    color: "#FFFFFF",
    fontSize: 14,
    borderWidth: 1,
    borderColor: "#393451",
  },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#8B7CFF",
    alignItems: "center",
    justifyContent: "center",
  },
  peopleSection: {
    marginTop: 8,
    marginBottom: 18,
  },
  emptyContainer: {
    backgroundColor: "#25213D",
    borderRadius: 12,
    padding: 17,
    alignItems: "center",
    gap: 8,
  },
  emptyText: {
    color: "#A5A2B8",
    fontSize: 12,
  },
  peopleList: {
    maxHeight: 145,
  },
  personCard: {
    backgroundColor: "#25213D",
    borderRadius: 10,
    padding: 10,
    marginTop: 7,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  personInfo: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginRight: 10,
  },
  personName: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: 13,
  },
  createRunButton: {
    backgroundColor: "#8B7CFF",
    borderRadius: 12,
    padding: 15,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
    marginTop: 12,
  },
  createRunButtonText: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  pickerContainer: {
    flex: 1,
    backgroundColor: "#17142B",
  },
  centerPin: {
    position: "absolute",
    top: "50%",
    left: "50%",
    marginLeft: -21,
    marginTop: -43,
    alignItems: "center",
  },
  pickerTop: {
    position: "absolute",
    top: Platform.OS === "ios" ? 55 : 35,
    left: 18,
    right: 18,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#17142B",
    borderRadius: 14,
    padding: 10,
    gap: 13,
  },
  pickerBack: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: "#302B4C",
    alignItems: "center",
    justifyContent: "center",
  },
  pickerTitle: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 17,
  },
  pickerBottom: {
    position: "absolute",
    left: 18,
    right: 18,
    bottom: 28,
    backgroundColor: "#17142B",
    borderRadius: 16,
    padding: 15,
    gap: 12,
    borderWidth: 1,
    borderColor: "#393451",
  },
  pickerHint: {
    color: "#D1CEE0",
    fontSize: 13,
    lineHeight: 19,
  },
  confirmDestination: {
    backgroundColor: "#8B7CFF",
    borderRadius: 12,
    padding: 14,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  trackingContainer: {
    width: "100%",
    maxWidth: 460,
    maxHeight: "85%",
    backgroundColor: "#17142B",
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: "#393451",
  },
  activeBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#203B39",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 8,
  },
  activeDot: {
    width: 8,
    height: 8,
    borderRadius: 5,
    backgroundColor: "#65D6A5",
  },
  activeBadgeText: {
    color: "#65D6A5",
    fontSize: 12,
    fontWeight: "bold",
  },
  progressBackground: {
    height: 9,
    borderRadius: 10,
    backgroundColor: "#302B4C",
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#8B7CFF",
    borderRadius: 10,
  },
  progressText: {
    color: "#A5A2B8",
    fontSize: 12,
    marginTop: 8,
    marginBottom: 7,
  },
  checkpointMarker: {
    width: 31,
    height: 31,
    borderRadius: 17,
    backgroundColor: "#8B7CFF",
    borderWidth: 2,
    borderColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
  },
  checkpointCompleted: {
    backgroundColor: "#2FA879",
  },
  checkpointRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#25213D",
    borderRadius: 12,
    padding: 11,
    marginTop: 8,
    gap: 10,
  },
  checkpointIcon: {
    width: 34,
    height: 34,
    borderRadius: 18,
    backgroundColor: "#6F60E8",
    justifyContent: "center",
    alignItems: "center",
  },
  checkpointIconDone: {
    backgroundColor: "#2FA879",
  },
  checkpointTitle: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 13,
  },
  checkpointSubtitle: {
    color: "#A5A2B8",
    fontSize: 11,
    marginTop: 3,
  },
  routeInfo: {
    flexDirection: "row",
    gap: 10,
  },
  routeInfoItem: {
    flex: 1,
    backgroundColor: "#25213D",
    borderRadius: 12,
    padding: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  routeInfoText: {
    color: "#FFFFFF",
    fontSize: 12,
    flexShrink: 1,
  },
  secondaryButton: {
    backgroundColor: "#302B4C",
    borderRadius: 12,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 8,
  },
  secondaryButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 13,
  },
  finishButton: {
    backgroundColor: "#B94E68",
    borderRadius: 12,
    padding: 15,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
    marginTop: 16,
  },
  smallModal: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: "#17142B",
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: "#393451",
  },
  noticeOption: {
    backgroundColor: "#25213D",
    borderRadius: 11,
    borderWidth: 1,
    borderColor: "#393451",
    padding: 13,
    marginBottom: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  noticeOptionSelected: {
    borderColor: "#8B7CFF",
    backgroundColor: "#302B4C",
  },
  noticeOptionText: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: 13,
    marginRight: 8,
  },
  etaOptions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 10,
  },
  etaOption: {
    width: "18%",
    flexGrow: 1,
    backgroundColor: "#25213D",
    borderWidth: 1,
    borderColor: "#393451",
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  etaOptionSelected: {
    backgroundColor: "#6F60E8",
    borderColor: "#8B7CFF",
  },
  etaOptionText: {
    color: "#C3C0D2",
    fontSize: 12,
    fontWeight: "bold",
  },
  alertContainer: {
    width: "100%",
    maxWidth: 350,
    backgroundColor: "#17142B",
    borderRadius: 22,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#393451",
    elevation: 12,
  },
  alertIcon: {
    width: 66,
    height: 66,
    borderRadius: 35,
    backgroundColor: "#6F60E8",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  alertIconSuccess: {
    backgroundColor: "#278B68",
  },
  alertIconError: {
    backgroundColor: "#B94E68",
  },
  alertTitle: {
    color: "#FFFFFF",
    fontSize: 19,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 9,
  },
  alertMessage: {
    color: "#B8B4CA",
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
    marginBottom: 21,
  },
  alertButton: {
    width: "100%",
    backgroundColor: "#8B7CFF",
    borderRadius: 12,
    padding: 14,
    alignItems: "center",
  },
});
