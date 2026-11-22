export type TransportMode = "walking" | "bicycle" | "car" | "motorcycle" | "bus";

export type Checkpoint = {
  id: string;
  latitude: number;
  longitude: number;
  label: string;
  completed: boolean;
  completedAt?: string;
  incident?: string;
};

export type RaceNotice = {
  id: string;
  message: string;
  sender: string;
  createdAt: string;
  incident?: boolean;
};

export type Race = {
  id: string;
  status: "active" | "completed";
  origin: string;
  originLatitude: number;
  originLongitude: number;
  destination: string;
  destinationLatitude: number;
  destinationLongitude: number;
  transport: TransportMode;
  routeCoordinates: { latitude: number; longitude: number }[];
  checkpoints: Checkpoint[];
  invitedPeople: string[];
  createdAt: string;
  expectedArrival: string;
  actualArrival?: string;
  notices: RaceNotice[];
  distanceMeters?: number;
  durationSeconds?: number;
};

export const transportLabels: Record<TransportMode, string> = {
  walking: "A pé",
  bicycle: "Bicicleta",
  car: "Carro",
  motorcycle: "Moto",
  bus: "Ônibus",
};
