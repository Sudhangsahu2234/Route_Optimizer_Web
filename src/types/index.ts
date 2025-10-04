// User types
export interface User {
  _id: string;
  name: string;
  email: string;
  avatar?: string;
  role: 'user' | 'admin';
  preferences: {
    defaultTransportMode: 'driving' | 'walking' | 'bicycling' | 'transit';
    avoidTolls: boolean;
    avoidHighways: boolean;
    units: 'metric' | 'imperial';
  };
  isActive: boolean;
  lastLogin?: Date;
  emailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserPreferences {
  defaultTransportMode: 'driving' | 'walking' | 'bicycling' | 'transit';
  avoidTolls: boolean;
  avoidHighways: boolean;
  units: 'metric' | 'imperial';
}

// Route types
export interface Coordinates {
  lat: number;
  lng: number;
}

export interface RouteStep {
  instruction: string;
  distance: {
    value: number;
    text: string;
  };
  duration: {
    value: number;
    text: string;
  };
  startLocation: Coordinates;
  endLocation: Coordinates;
  polyline: string;
  travelMode: string;
}

export interface Route {
  _id: string;
  user: User;
  name: string;
  description?: string;
  origin: {
    address: string;
    coordinates: Coordinates;
    placeId?: string;
  };
  destination: {
    address: string;
    coordinates: Coordinates;
    placeId?: string;
  };
  waypoints: Array<{
    address: string;
    coordinates: Coordinates;
    placeId?: string;
    stopover: boolean;
  }>;
  transportMode: 'driving' | 'walking' | 'bicycling' | 'transit';
  routeOptions: {
    avoidTolls: boolean;
    avoidHighways: boolean;
    avoidFerries: boolean;
    optimizeWaypoints: boolean;
  };
  distance: {
    value: number;
    text: string;
    unit: 'km' | 'm' | 'miles';
  };
  duration: {
    value: number;
    text: string;
    unit: 'seconds' | 'minutes' | 'hours';
  };
  trafficDuration?: {
    value: number;
    text: string;
    unit: 'seconds' | 'minutes' | 'hours';
  };
  polyline: string;
  bounds: {
    northeast: Coordinates;
    southwest: Coordinates;
  };
  steps: RouteStep[];
  isPublic: boolean;
  tags: string[];
  rating?: number;
  totalRatings: number;
  createdAt: Date;
  updatedAt: Date;
}

// Traffic types
export interface TrafficData {
  _id: string;
  route: string;
  segment: {
    startPoint: Coordinates;
    endPoint: Coordinates;
  };
  trafficCondition: 'unknown' | 'no_traffic' | 'light_traffic' | 'moderate_traffic' | 'heavy_traffic' | 'severe_traffic';
  speed: {
    current: number;
    normal: number;
    unit: 'kmh' | 'mph';
  };
  delay: number;
  congestionLevel: number;
  lastUpdated: Date;
  source: 'google_maps' | 'waze' | 'here' | 'tomtom' | 'manual';
  metadata: {
    roadName?: string;
    roadType: 'highway' | 'arterial' | 'local' | 'unknown';
    direction?: string;
    weatherConditions?: string;
    incidentReports?: Array<{
      type: string;
      severity: 'minor' | 'moderate' | 'major' | 'severe';
      description: string;
      reportedAt: Date;
    }>;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface TrafficSummary {
  overallCondition: string;
  averageDelay: number;
  averageCongestion: number;
  lastUpdated: Date | null;
  dataPoints: number;
}

// API Response types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  pagination?: {
    currentPage: number;
    totalPages: number;
    totalRoutes: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

// Authentication types
export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

// Route calculation types
export interface RouteCalculationRequest {
  origin: string | Coordinates;
  destination: string | Coordinates;
  waypoints?: Array<string | Coordinates>;
  transportMode?: 'driving' | 'walking' | 'bicycling' | 'transit';
  routeOptions?: {
    avoidTolls?: boolean;
    avoidHighways?: boolean;
    avoidFerries?: boolean;
    optimizeWaypoints?: boolean;
  };
  name?: string;
  description?: string;
  isPublic?: boolean;
  tags?: string[];
}

export interface RouteCalculationResponse {
  route: Route;
  trafficSummary?: TrafficSummary;
}

// Map types
export interface MapOptions {
  center: Coordinates;
  zoom: number;
  mapTypeId: 'roadmap' | 'satellite' | 'hybrid' | 'terrain';
  disableDefaultUI?: boolean;
  zoomControl?: boolean;
  mapTypeControl?: boolean;
  scaleControl?: boolean;
  streetViewControl?: boolean;
  rotateControl?: boolean;
  fullscreenControl?: boolean;
}

export interface MarkerOptions {
  position: Coordinates;
  title?: string;
  label?: string;
  draggable?: boolean;
  icon?: string;
  animation?: 'DROP' | 'BOUNCE';
}

export interface PolylineOptions {
  path: Coordinates[];
  geodesic?: boolean;
  strokeColor?: string;
  strokeOpacity?: number;
  strokeWeight?: number;
  icons?: Array<{
    icon: {
      path: string;
      scale: number;
      strokeColor?: string;
      strokeOpacity?: number;
      strokeWeight?: number;
    };
    offset: string;
    repeat: string;
  }>;
}

// UI State types
export interface AppState {
  isLoading: boolean;
  error: string | null;
  user: User | null;
  isAuthenticated: boolean;
}

export interface RouteState {
  currentRoute: Route | null;
  routes: Route[];
  isCalculating: boolean;
  selectedRoute: Route | null;
  filters: {
    transportMode?: 'driving' | 'walking' | 'bicycling' | 'transit';
    showPublic: boolean;
    search: string;
  };
}

// Component Props types
export interface MapComponentProps {
  routes: Route[];
  onRouteSelect: (route: Route) => void;
  onRouteCalculated: (route: Route) => void;
  showTraffic: boolean;
  height?: string;
}

export interface RouteFormProps {
  onSubmit: (routeData: RouteCalculationRequest) => Promise<void>;
  isLoading: boolean;
  initialData?: Partial<RouteCalculationRequest>;
}

export interface RouteListProps {
  routes: Route[];
  onRouteSelect: (route: Route) => void;
  onRouteDelete: (routeId: string) => Promise<void>;
  isLoading: boolean;
  pagination?: {
    currentPage: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
  onPageChange: (page: number) => void;
}

// Error types
export interface AppError {
  message: string;
  code?: string;
  statusCode?: number;
  details?: any;
}

// Utility types
export type TransportMode = 'driving' | 'walking' | 'bicycling' | 'transit';
export type TrafficCondition = 'unknown' | 'no_traffic' | 'light_traffic' | 'moderate_traffic' | 'heavy_traffic' | 'severe_traffic';
export type UserRole = 'user' | 'admin';
export type Units = 'metric' | 'imperial';