export interface Platform {
  id: string;
  number: number;
  status: 'Available' | 'Occupied' | 'Maintenance';
  trainId?: string;
}

export interface Division {
  id: string;
  name: string;
  color: string;
  zone?: string;
}

export interface Station {
  id: string;
  name: string;
  code: string;
  x: number;
  y: number;
  divisionId: string;
  platforms: Platform[];
}

export interface TrackSegment {
  id: string;
  sourceId: string;
  targetId: string;
  name: string;
  status: 'Operational' | 'Maintenance' | 'Degraded';
  maintenanceRequired: boolean;
  maintenanceDurationMinutes: number;
  baseCapacity: number;
  currentLoad: number;
  maintenanceRisk: number; // 0-100 for predictive maintenance
  weatherRisk?: string;
}

export interface Train {
  id: string;
  name: string;
  type: 'Vande Bharat' | 'Rajdhani' | 'Superfast' | 'Freight';
  route: string[]; // Array of Station IDs
  currentSegmentId: string | null;
  currentStationId: string | null;
  currentPlatformId: string | null;
  progress: number; // 0 to 100 percentage on current segment
  scheduledDeparture: number; // Minutes from 00:00
  scheduledArrival: number;
  actualDeparture: number;
  predictedDelay: number;
  speed: number;
  aiAgentState: 'Routing' | 'Idle' | 'Delayed' | 'Optimized';
  delayPropagation?: number; // Estimated cascading delay caused to other trains
  direction: 'UP' | 'DN';
}

export interface AIConstraintData {
  name: string;
  weight: number;
  satisfaction: number;
}

export interface ScenarioComparison {
  name: string;
  delay: number;
  availability: number;
  score: number;
  isAiBest?: boolean;
}

export interface OptimizationResult {
  segmentId?: string;
  routePath?: string[];
  bestStartTime: number;
  bestEndTime: number;
  confidenceScore: number;
  affectedTrains: Train[];
  systemDelayReduction: number; // minutes saved compared to baseline
  constraints: AIConstraintData[];
  convergenceData: { iteration: number; loss: number }[];
  alternatives: {
    startTime: number;
    endTime: number;
    affectedCount: number;
    score: number;
  }[];
  xaiReasoning: string[]; // Explainable AI text
  multiObjectiveScores: {
    delayMinimization: number;
    assetAvailability: number;
    costEfficiency: number;
    trackUtilization: number;
  };
  scenarios: ScenarioComparison[];
}

export interface DashboardData {
  divisions: Division[];
  stations: Station[];
  segments: TrackSegment[];
  trains: Train[];
  simulationTime: number;
  networkHealth: number; // 0-100
  activeAlerts: number;
  weather: 'Clear' | 'Heavy Rain' | 'Dense Fog' | 'Heat Wave';
  assetKPIs: {
    network: number;
    tracks: number;
    trains: number;
    maintenance: number;
    infrastructure: number;
  };
}
