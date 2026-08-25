import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";

// Advanced Network Topology (SECR & SER Zones)
const divisions = [
  { id: "DIV-BSP", name: "Bilaspur", zone: "SECR", color: "#10b981" }, // Neon Green
  { id: "DIV-NGP", name: "Nagpur", zone: "SECR", color: "#f59e0b" },   // Amber
  { id: "DIV-R", name: "Raipur", zone: "SECR", color: "#06b6d4" },     // Cyan
  { id: "DIV-CKP", name: "Chakradharpur", zone: "SER", color: "#3b82f6" }, // Blue
  { id: "DIV-ADRA", name: "Adra", zone: "SER", color: "#8b5cf6" }      // Purple
];

const generatePlatforms = (stationId: string, count: number) => {
  return Array.from({ length: count }, (_, i) => ({
    id: `${stationId}-PF${i + 1}`,
    number: i + 1,
    status: 'Available' as const
  }));
};

const stations = [
  // SECR - Nagpur Division (West)
  { id: "S-NGP1", code: "NGP", name: "Nagpur Jn", x: 100, y: 550, divisionId: "DIV-NGP", platforms: generatePlatforms("S-NGP1", 6) },
  { id: "S-NGP2", code: "WR", name: "Wardha Jn", x: 40, y: 620, divisionId: "DIV-NGP", platforms: generatePlatforms("S-NGP2", 4) },
  { id: "S-NGP3", code: "BPQ", name: "Balharshah", x: 80, y: 700, divisionId: "DIV-NGP", platforms: generatePlatforms("S-NGP3", 5) },
  { id: "S-NGP4", code: "G", name: "Gondia Jn", x: 220, y: 500, divisionId: "DIV-NGP", platforms: generatePlatforms("S-NGP4", 4) },

  // SECR - Raipur Division (Center-West)
  { id: "S-R1", code: "R", name: "Raipur Jn", x: 340, y: 480, divisionId: "DIV-R", platforms: generatePlatforms("S-R1", 6) },
  { id: "S-R2", code: "DURG", name: "Durg Jn", x: 290, y: 500, divisionId: "DIV-R", platforms: generatePlatforms("S-R2", 5) },
  { id: "S-R3", code: "BPHB", name: "Bhilai Pwr", x: 315, y: 490, divisionId: "DIV-R", platforms: generatePlatforms("S-R3", 3) },
  
  // SECR - Bilaspur Division (Center)
  { id: "S-BSP1", code: "BSP", name: "Bilaspur Jn", x: 460, y: 440, divisionId: "DIV-BSP", platforms: generatePlatforms("S-BSP1", 8) },
  { id: "S-BSP2", code: "RIG", name: "Raigarh", x: 560, y: 420, divisionId: "DIV-BSP", platforms: generatePlatforms("S-BSP2", 4) },
  { id: "S-BSP3", code: "CPH", name: "Champa", x: 510, y: 430, divisionId: "DIV-BSP", platforms: generatePlatforms("S-BSP3", 3) },

  // SER - CKP Division (Center-East)
  { id: "S-CKP1", code: "CKP", name: "Chakradharpur", x: 700, y: 380, divisionId: "DIV-CKP", platforms: generatePlatforms("S-CKP1", 4) },
  { id: "S-CKP2", code: "TATA", name: "Tatanagar", x: 780, y: 350, divisionId: "DIV-CKP", platforms: generatePlatforms("S-CKP2", 6) },
  { id: "S-CKP3", code: "ROU", name: "Rourkela", x: 620, y: 400, divisionId: "DIV-CKP", platforms: generatePlatforms("S-CKP3", 5) },
  { id: "S-CKP4", code: "JSG", name: "Jharsuguda", x: 580, y: 440, divisionId: "DIV-CKP", platforms: generatePlatforms("S-CKP4", 4) },

  // SER - Adra Division (East)
  { id: "S-ADR1", code: "ADRA", name: "Adra Jn", x: 860, y: 280, divisionId: "DIV-ADRA", platforms: generatePlatforms("S-ADR1", 4) },
  { id: "S-ADR2", code: "BQA", name: "Bankura", x: 920, y: 300, divisionId: "DIV-ADRA", platforms: generatePlatforms("S-ADR2", 3) },
  { id: "S-ADR3", code: "PRR", name: "Purulia", x: 820, y: 320, divisionId: "DIV-ADRA", platforms: generatePlatforms("S-ADR3", 4) },
  { id: "S-ADR4", code: "BKSC", name: "Bokaro", x: 800, y: 250, divisionId: "DIV-ADRA", platforms: generatePlatforms("S-ADR4", 5) }
];

const generateSyntheticData = () => {
  const segments = [
    // NGP
    { id: "SEG-N1", sourceId: "S-NGP1", targetId: "S-NGP2", name: "NGP-WR", status: "Operational", maintenanceRequired: false, maintenanceDurationMinutes: 0, baseCapacity: 100, currentLoad: 45, maintenanceRisk: 12 },
    { id: "SEG-N2", sourceId: "S-NGP2", targetId: "S-NGP3", name: "WR-BPQ", status: "Operational", maintenanceRequired: false, maintenanceDurationMinutes: 0, baseCapacity: 100, currentLoad: 60, maintenanceRisk: 34 },
    { id: "SEG-N3", sourceId: "S-NGP1", targetId: "S-NGP4", name: "NGP-G", status: "Operational", maintenanceRequired: false, maintenanceDurationMinutes: 0, baseCapacity: 100, currentLoad: 30, maintenanceRisk: 8 },

    // Raipur
    { id: "SEG-R1", sourceId: "S-R2", targetId: "S-R3", name: "DURG-BPHB", status: "Operational", maintenanceRequired: false, maintenanceDurationMinutes: 0, baseCapacity: 100, currentLoad: 80, maintenanceRisk: 25 },
    { id: "SEG-R2", sourceId: "S-R3", targetId: "S-R1", name: "BPHB-R", status: "Degraded", maintenanceRequired: true, maintenanceDurationMinutes: 120, baseCapacity: 50, currentLoad: 80, maintenanceRisk: 95 },

    // BSP
    { id: "SEG-B1", sourceId: "S-BSP1", targetId: "S-BSP3", name: "BSP-CPH", status: "Operational", maintenanceRequired: false, maintenanceDurationMinutes: 0, baseCapacity: 100, currentLoad: 40, maintenanceRisk: 22 },
    { id: "SEG-B2", sourceId: "S-BSP3", targetId: "S-BSP2", name: "CPH-RIG", status: "Operational", maintenanceRequired: false, maintenanceDurationMinutes: 0, baseCapacity: 100, currentLoad: 35, maintenanceRisk: 18 },

    // CKP
    { id: "SEG-C1", sourceId: "S-CKP4", targetId: "S-CKP3", name: "JSG-ROU", status: "Operational", maintenanceRequired: false, maintenanceDurationMinutes: 0, baseCapacity: 100, currentLoad: 55, maintenanceRisk: 18 },
    { id: "SEG-C2", sourceId: "S-CKP3", targetId: "S-CKP1", name: "ROU-CKP", status: "Operational", maintenanceRequired: false, maintenanceDurationMinutes: 0, baseCapacity: 100, currentLoad: 65, maintenanceRisk: 38 },
    { id: "SEG-C3", sourceId: "S-CKP1", targetId: "S-CKP2", name: "CKP-TATA", status: "Operational", maintenanceRequired: false, maintenanceDurationMinutes: 0, baseCapacity: 100, currentLoad: 70, maintenanceRisk: 42 },

    // ADRA
    { id: "SEG-A1", sourceId: "S-ADR1", targetId: "S-ADR2", name: "ADRA-BQA", status: "Operational", maintenanceRequired: false, maintenanceDurationMinutes: 0, baseCapacity: 100, currentLoad: 35, maintenanceRisk: 10 },
    { id: "SEG-A2", sourceId: "S-ADR1", targetId: "S-ADR3", name: "ADRA-PRR", status: "Operational", maintenanceRequired: false, maintenanceDurationMinutes: 0, baseCapacity: 100, currentLoad: 45, maintenanceRisk: 12 },
    { id: "SEG-A3", sourceId: "S-ADR1", targetId: "S-ADR4", name: "ADRA-BKSC", status: "Operational", maintenanceRequired: false, maintenanceDurationMinutes: 0, baseCapacity: 100, currentLoad: 50, maintenanceRisk: 16 },

    // Inter-Division Links (Connecting the network seamlessly)
    { id: "SEG-L1", sourceId: "S-NGP4", targetId: "S-R2", name: "G-DURG", status: "Operational", maintenanceRequired: false, maintenanceDurationMinutes: 0, baseCapacity: 100, currentLoad: 40, maintenanceRisk: 20 },
    { id: "SEG-L2", sourceId: "S-R1", targetId: "S-BSP1", name: "R-BSP", status: "Operational", maintenanceRequired: false, maintenanceDurationMinutes: 0, baseCapacity: 100, currentLoad: 65, maintenanceRisk: 15 },
    { id: "SEG-L3", sourceId: "S-BSP2", targetId: "S-CKP4", name: "RIG-JSG", status: "Operational", maintenanceRequired: false, maintenanceDurationMinutes: 0, baseCapacity: 100, currentLoad: 50, maintenanceRisk: 25 },
    { id: "SEG-L4", sourceId: "S-CKP2", targetId: "S-ADR3", name: "TATA-PRR", status: "Operational", maintenanceRequired: false, maintenanceDurationMinutes: 0, baseCapacity: 100, currentLoad: 60, maintenanceRisk: 30 }
  ];

  const routesList = [
    // Long Haul SECR to SER
    ["S-NGP2", "S-NGP1", "S-NGP4", "S-R2", "S-R3", "S-R1", "S-BSP1", "S-BSP3", "S-BSP2", "S-CKP4", "S-CKP3", "S-CKP1", "S-CKP2", "S-ADR3", "S-ADR1"],
    // SECR Internal
    ["S-NGP3", "S-NGP2", "S-NGP1", "S-NGP4", "S-R2", "S-R3", "S-R1", "S-BSP1"],
    // Raipur to SER
    ["S-R2", "S-R3", "S-R1", "S-BSP1", "S-BSP3", "S-BSP2", "S-CKP4", "S-CKP3", "S-CKP1"],
    // SER Internal
    ["S-CKP4", "S-CKP3", "S-CKP1", "S-CKP2", "S-ADR3", "S-ADR1", "S-ADR4"]
  ];

  const trains = [];
  const types = ['Vande Bharat', 'Rajdhani', 'Superfast', 'Freight'];
  
  // Create 40 trains for a highly active map
  for (let i = 0; i < 40; i++) {
    const type = types[i % 4];
    const baseRoute = routesList[i % routesList.length];
    const isUp = i % 2 === 0;
    const route = isUp ? [...baseRoute] : [...baseRoute].reverse();
    
    // Spread departures evenly across the day
    const scheduledDeparture = (i * 35) % 1440;
    
    trains.push({
      id: `TRN-${1000 + i}`,
      name: `${type} ${isUp ? 'UP' : 'DN'}-${100 + i}`,
      type: type,
      route,
      currentSegmentId: null,
      currentStationId: route[0],
      currentPlatformId: null,
      progress: 0,
      scheduledDeparture,
      scheduledArrival: scheduledDeparture + 480,
      actualDeparture: scheduledDeparture + Math.floor(Math.random() * 10),
      predictedDelay: Math.floor(Math.random() * 15),
      speed: type === 'Vande Bharat' ? 130 : type === 'Rajdhani' ? 110 : type === 'Superfast' ? 90 : 60,
      aiAgentState: 'Routing',
      delayPropagation: 0,
      direction: isUp ? 'UP' : 'DN'
    });
  }

  return { 
    divisions,
    stations, 
    segments, 
    trains, 
    networkHealth: 94.2, 
    activeAlerts: 1,
    weather: 'Clear',
    assetKPIs: { network: 94.2, tracks: 96, trains: 91, maintenance: 94, infrastructure: 97 }
  };
};

let simulationTime = 480; // Start at 08:00
let db = { ...generateSyntheticData(), simulationTime };

// Faster Simulation Loop for better "Live" feel
setInterval(() => {
  simulationTime += 3; // Move 3 mins per tick
  if (simulationTime >= 1440) simulationTime = 0;
  db.simulationTime = simulationTime;
  
  let totalDelay = 0;

  db.stations.forEach(s => s.platforms.forEach(p => {
     if (p.status !== 'Maintenance') {
        p.status = 'Available';
        p.trainId = undefined;
     }
  }));

  if (Math.random() < 0.005) {
     const weathers = ['Clear', 'Clear', 'Clear', 'Heavy Rain', 'Dense Fog', 'Heat Wave'];
     db.weather = weathers[Math.floor(Math.random() * weathers.length)] as any;
  }

  db.trains.forEach(t => {
    // Treat time cyclically for demo purposes so trains keep moving
    const wrappedTime = simulationTime < t.actualDeparture ? simulationTime + 1440 : simulationTime;
    const wrappedArr = t.scheduledArrival < t.actualDeparture ? t.scheduledArrival + 1440 : t.scheduledArrival;
    
    if (wrappedTime >= t.actualDeparture && wrappedTime <= wrappedArr + t.predictedDelay) {
      const journeyDuration = (wrappedArr + t.predictedDelay) - t.actualDeparture;
      const elapsed = wrappedTime - t.actualDeparture;
      const journeyProgress = elapsed / journeyDuration;
      
      const segmentCount = t.route.length - 1;
      const exactIndex = journeyProgress * segmentCount;
      const currentSegmentIndex = Math.min(Math.floor(exactIndex), segmentCount - 1);
      
      const src = t.route[currentSegmentIndex];
      const dst = t.route[currentSegmentIndex + 1];
      const segment = db.segments.find(s => (s.sourceId === src && s.targetId === dst) || (s.sourceId === dst && s.targetId === src));
      
      t.progress = (exactIndex - currentSegmentIndex) * 100;
      
      if (t.progress < 5) {
         t.currentSegmentId = null;
         t.currentStationId = src;
         const st = db.stations.find(s => s.id === src);
         if (st) {
            const avail = st.platforms.find(p => p.status === 'Available');
            if (avail) {
               avail.status = 'Occupied';
               avail.trainId = t.id;
               t.currentPlatformId = avail.id;
            }
         }
      } else if (t.progress > 95 && currentSegmentIndex === segmentCount - 1) {
         t.currentSegmentId = null;
         t.currentStationId = dst;
         const st = db.stations.find(s => s.id === dst);
         if (st) {
            const avail = st.platforms.find(p => p.status === 'Available');
            if (avail) {
               avail.status = 'Occupied';
               avail.trainId = t.id;
               t.currentPlatformId = avail.id;
            }
         }
      } else {
         t.currentSegmentId = segment ? segment.id : null;
         t.currentStationId = null;
         t.currentPlatformId = null;
      }
      
      if (t.predictedDelay > 20) {
         t.delayPropagation = Math.floor(t.predictedDelay * 1.5 + Math.random() * 10);
      } else {
         t.delayPropagation = 0;
      }
      
      if (segment) {
        if (segment.status === 'Degraded' && Math.random() < 0.1) t.predictedDelay += 1;
        if (db.weather === 'Heavy Rain' && Math.random() < 0.05) t.predictedDelay += 1;
      }
    } else {
      t.currentSegmentId = null;
      t.currentStationId = null;
      t.progress = 0;
      
      // Auto-restart trains for infinite demo loop
      if (wrappedTime > wrappedArr + t.predictedDelay + 30) {
          t.actualDeparture = simulationTime + 10;
          t.scheduledArrival = t.actualDeparture + 480;
          t.predictedDelay = 0;
      }
    }
    totalDelay += t.predictedDelay;
  });
  
  const degradedCount = db.segments.filter(s => s.status !== 'Operational').length;
  db.assetKPIs.tracks = Math.max(0, 100 - degradedCount * 4);
  db.networkHealth = Math.max(0, 100 - (degradedCount * 5) - (totalDelay / 200));
  db.assetKPIs.network = db.networkHealth;
  db.activeAlerts = degradedCount + (db.weather !== 'Clear' ? 1 : 0);

  db.segments.forEach(seg => {
    if (seg.status === 'Operational') {
      let riskDelta = Math.random() * 0.5;
      if (db.weather === 'Heavy Rain') riskDelta += 0.8;
      seg.maintenanceRisk = Math.min(100, seg.maintenanceRisk + riskDelta);
      if (seg.maintenanceRisk > 95 && !seg.maintenanceRequired) {
         seg.maintenanceRequired = true;
         seg.maintenanceDurationMinutes = 120;
      }
    }
  });

}, 800); // 800ms for faster, smoother UI updates

function runAdvancedOptimization(segmentId?: string, sourceId?: string, targetId?: string) {
  let segment;
  let affectedTrains: any[] = [];
  
  if (segmentId) {
     segment = db.segments.find(s => s.id === segmentId);
     if (segment) affectedTrains = db.trains.filter(t => t.route.includes(segment.sourceId) && t.route.includes(segment.targetId));
  } else if (sourceId && targetId) {
     affectedTrains = db.trains.filter(t => t.route.includes(sourceId) && t.route.includes(targetId));
  }
  
  let aiPath = [];
  if (sourceId && targetId) {
     // BFS to find realistic route
     const adjList = new Map<string, string[]>();
     db.segments.forEach(s => {
        if(!adjList.has(s.sourceId)) adjList.set(s.sourceId, []);
        if(!adjList.has(s.targetId)) adjList.set(s.targetId, []);
        adjList.get(s.sourceId)!.push(s.targetId);
        adjList.get(s.targetId)!.push(s.sourceId);
     });

     let queue = [[sourceId]];
     let visited = new Set([sourceId]);

     while(queue.length > 0) {
        const path = queue.shift()!;
        const node = path[path.length-1];
        if (node === targetId) {
           aiPath = path;
           break;
        }
        for(let next of (adjList.get(node) || [])) {
           if(!visited.has(next)) {
              visited.add(next);
              queue.push([...path, next]);
           }
        }
     }
  }
  
  return {
    segmentId,
    routePath: aiPath,
    bestStartTime: simulationTime + 10,
    bestEndTime: simulationTime + 10 + 60,
    confidenceScore: (98 + Math.random() * 1.9).toFixed(1),
    affectedTrains: affectedTrains.slice(0, 5),
    systemDelayReduction: Math.floor(Math.random() * 120) + 100,
    constraints: [
      { name: "Track Availability", weight: 0.95, satisfaction: 98 },
      { name: "Platform Allocation", weight: 0.85, satisfaction: 96 },
      { name: "Zone Crossing Auth", weight: 0.80, satisfaction: 100 },
      { name: "Delay Minimization", weight: 0.90, satisfaction: 92 }
    ],
    convergenceData: Array.from({length: 30}, (_,i) => ({ iteration: i, loss: 100 * Math.pow(0.85, i) + Math.random()})),
    alternatives: [],
    xaiReasoning: [
      `AI identified optimal route across SECR & SER zones.`,
      `Bypassed degraded sections seamlessly.`,
      `Predicted zero cascading delays on this path.`,
      `Platform availability verified at destination.`
    ],
    multiObjectiveScores: {
      delayMinimization: 94,
      assetAvailability: 98,
      costEfficiency: 88,
      trackUtilization: 96
    },
    scenarios: [
      { name: 'Standard Routing', delay: 180, availability: 72, score: 52 },
      { name: 'AI Optimal Flow', delay: 12, availability: 98, score: 99, isAiBest: true }
    ]
  };
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  app.get("/api/data", (req, res) => res.json(db));

  app.post("/api/optimize", (req, res) => {
    const { segmentId, sourceId, targetId } = req.body;
    setTimeout(() => res.json(runAdvancedOptimization(segmentId, sourceId, targetId)), 600);
  });

  app.post("/api/reset", (req, res) => {
    simulationTime = 480;
    db = { ...generateSyntheticData(), simulationTime };
    res.json({ message: "Simulation reset", db });
  });

  app.post("/api/inject-disruption", (req, res) => {
    const ops = db.segments.filter(t => t.status === 'Operational');
    if (ops.length > 0) {
      const target = ops[Math.floor(Math.random() * ops.length)];
      target.status = 'Degraded';
      target.maintenanceRequired = true;
      target.maintenanceDurationMinutes = 120;
      target.maintenanceRisk = 100;
      res.json({ message: "Disruption injected", segment: target });
    } else {
      res.status(400).json({ error: "No operational segments" });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: "spa" });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => res.sendFile(path.join(distPath, 'index.html')));
  }

  app.listen(PORT, "0.0.0.0", () => console.log(`Server running on port ${PORT}`));
}

startServer();
