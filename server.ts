import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { fileURLToPath } from "url";
import { Patient, ClinicConfig, QueueState } from "./src/types.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_FILE = path.join(__dirname, "db_queue.json");

const app = express();
const PORT = 3000;

app.use(express.json());

// Main shared backend state
let clinicConfig: ClinicConfig = {
  name: "Arogya Wellness Clinic",
  doctorName: "Dr. Sandeep Deshmukh",
  averageConsultationMinutes: 10,
  roomNumber: "Room 102"
};
let patients: Patient[] = [];

// Load state from file if exists
function loadState() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, "utf-8");
      const parsed = JSON.parse(raw);
      if (parsed.clinicConfig && Array.isArray(parsed.patients)) {
        clinicConfig = parsed.clinicConfig;
        patients = parsed.patients;
        console.log(`Loaded ${patients.length} patients and clinic config from db_queue.json`);
        return;
      }
    }
  } catch (err) {
    console.error("Error loading queue state:", err);
  }
  
  // Default Seed Data to make the app demo instantly functional and impressive!
  patients = [
    {
      id: "p_1",
      tokenNumber: "101",
      name: "Ramesh Kumar",
      phone: "+91 98765 43210",
      status: "completed",
      addedAt: Date.now() - 3600000,
      calledAt: Date.now() - 3300000,
      completedAt: Date.now() - 2700000,
      symptoms: "Fever and cold"
    },
    {
      id: "p_2",
      tokenNumber: "102",
      name: "Sunita Sharma",
      phone: "+91 91234 56789",
      status: "completed",
      addedAt: Date.now() - 3000000,
      calledAt: Date.now() - 2700000,
      completedAt: Date.now() - 2100000,
      symptoms: "Routine checkup"
    },
    {
      id: "p_3",
      tokenNumber: "103",
      name: "Amit Patel",
      phone: "+91 93456 78901",
      status: "called",
      addedAt: Date.now() - 2400000,
      calledAt: Date.now() - 4800000 / 12, // ~7 mins ago
      symptoms: "Stomach ache"
    },
    {
      id: "p_4",
      tokenNumber: "104",
      name: "Pooja Gupta",
      phone: "+91 94567 12345",
      status: "waiting",
      addedAt: Date.now() - 1500000,
      symptoms: "Migraine"
    },
    {
      id: "p_5",
      tokenNumber: "105",
      name: "Vikram Singh",
      phone: "+91 95678 23456",
      status: "waiting",
      addedAt: Date.now() - 900000,
      symptoms: "Back pain"
    }
  ];
}

function saveState() {
  try {
    const data = { clinicConfig, patients };
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error("Error saving queue state:", err);
  }
}

loadState();

// Connected SSE clients
const sseClients = new Set<express.Response>();

function calculateStatsAndWaitTimes() {
  // Find completed patients to calculate real average interaction duration
  const completedPatients = patients.filter(
    p => p.status === 'completed' && p.calledAt && p.completedAt && p.completedAt > p.calledAt
  );

  let realAvgMinutes = clinicConfig.averageConsultationMinutes;
  
  if (completedPatients.length > 0) {
    const totalTime = completedPatients.reduce((sum, p) => {
      const diffMs = p.completedAt! - p.calledAt!;
      return sum + diffMs;
    }, 0);
    const avgMs = totalTime / completedPatients.length;
    const computedAvgMinutes = avgMs / 60000;
    
    // Smooth using weighted average (blend real completed history with manual baseline setting)
    // Blend: if we have 1 patient, it's 15% real / 83% config. If 5+ patients, ~75% real / 25% config.
    const realWeight = Math.min(completedPatients.length * 0.15, 0.75);
    realAvgMinutes = (realWeight * computedAvgMinutes) + ((1 - realWeight) * clinicConfig.averageConsultationMinutes);
    // Boundary checks
    realAvgMinutes = Math.max(2, Math.min(60, realAvgMinutes));
  }

  // Find currently called/active patient
  const activePatient = patients.find(p => p.status === 'called');
  
  // Calculate wait times for waiting list in added order
  const waitingPatients = patients.filter(p => p.status === 'waiting');
  
  let cumulativeWait = 0;
  if (activePatient && activePatient.calledAt) {
    const minSinceCalled = (Date.now() - activePatient.calledAt) / 60000;
    // Estimated remaining time for active patient is (realAvgMinutes - spent)
    const remainingActive = Math.max(1, realAvgMinutes - minSinceCalled);
    cumulativeWait = remainingActive;
  } else {
    // If no active patient is in room, the first waiting patient begins immediately
    cumulativeWait = 0;
  }

  // UpdateEstimated times for each patient based on queue position
  patients.forEach(p => {
    if (p.status === 'waiting') {
      p.estimatedWaitMinutes = Math.round(cumulativeWait);
      cumulativeWait += realAvgMinutes;
    } else if (p.status === 'called') {
      p.estimatedWaitMinutes = 0;
    } else {
      p.estimatedWaitMinutes = undefined;
    }
  });

  return {
    averageMinutesPerPatient: Math.round(realAvgMinutes * 10) / 10,
    totalCompletedToday: patients.filter(p => p.status === 'completed').length,
    totalWaiting: waitingPatients.length
  };
}

function getQueueState(): QueueState {
  const stats = calculateStatsAndWaitTimes();
  return {
    clinicConfig,
    patients,
    stats
  };
}

function broadcastUpdate() {
  const state = getQueueState();
  const data = JSON.stringify(state);
  for (const res of sseClients) {
    res.write(`data: ${data}\n\n`);
  }
}

// REST API routes
app.get("/api/queue", (req, res) => {
  res.json(getQueueState());
});

app.post("/api/queue/add", (req, res) => {
  const { name, phone, symptoms } = req.body;
  if (!name || typeof name !== "string") {
    res.status(400).json({ error: "Patient name is required and must be a string." });
    return;
  }

  // Auto-generate Token sequential number starting at 101 for the day
  // To keep matches clean across resets, find max token number previously assigned today and add 1
  let tokenNumInt = 101;
  if (patients.length > 0) {
    const maxToken = Math.max(...patients.map(p => {
      const num = parseInt(p.tokenNumber, 10);
      return isNaN(num) ? 0 : num;
    }));
    tokenNumInt = Math.max(tokenNumInt, maxToken + 1);
  }

  const newPatient: Patient = {
    id: `p_${Date.now()}`,
    tokenNumber: String(tokenNumInt),
    name: name.trim(),
    phone: phone ? phone.trim() : undefined,
    symptoms: symptoms ? symptoms.trim() : undefined,
    status: "waiting",
    addedAt: Date.now()
  };

  patients.push(newPatient);
  saveState();
  broadcastUpdate();

  res.status(201).json(newPatient);
});

app.post("/api/queue/call-next", (req, res) => {
  // 1. Move active patient to completed
  const activeIdx = patients.findIndex(p => p.status === 'called');
  if (activeIdx !== -1) {
    patients[activeIdx].status = 'completed';
    patients[activeIdx].completedAt = Date.now();
  }

  // 2. Call next waiting patient
  const nextIdx = patients.findIndex(p => p.status === 'waiting');
  let calledPatientId = null;
  if (nextIdx !== -1) {
    patients[nextIdx].status = 'called';
    patients[nextIdx].calledAt = Date.now();
    calledPatientId = patients[nextIdx].id;
  }

  saveState();
  broadcastUpdate();

  res.json({
    success: true,
    calledPatientId,
    state: getQueueState()
  });
});

app.post("/api/queue/update-status", (req, res) => {
  const { id, status } = req.body;
  if (!id || !status) {
    res.status(400).json({ error: "Patient ID and status are required." });
    return;
  }

  const idx = patients.findIndex(p => p.id === id);
  if (idx === -1) {
    res.status(404).json({ error: "Patient not found." });
    return;
  }

  const oldStatus = patients[idx].status;
  patients[idx].status = status;

  if (status === 'called') {
    patients[idx].calledAt = Date.now();
    // Also, if someone else was 'called', complete them
    patients.forEach((p, i) => {
      if (p.status === 'called' && i !== idx) {
        p.status = 'completed';
        p.completedAt = Date.now();
      }
    });
  } else if (status === 'completed') {
    if (!patients[idx].calledAt) {
      patients[idx].calledAt = Date.now() - 5 * 60 * 1000; // fallback to 5 mins ago
    }
    patients[idx].completedAt = Date.now();
  } else if (status === 'no_show') {
    patients[idx].noShowAt = Date.now();
  }

  saveState();
  broadcastUpdate();

  res.json({ success: true, patient: patients[idx] });
});

app.post("/api/queue/config", (req, res) => {
  const { name, doctorName, averageConsultationMinutes, roomNumber } = req.body;

  if (name !== undefined) clinicConfig.name = name;
  if (doctorName !== undefined) clinicConfig.doctorName = doctorName;
  if (roomNumber !== undefined) clinicConfig.roomNumber = roomNumber;
  if (averageConsultationMinutes !== undefined) {
    const minVal = parseInt(averageConsultationMinutes, 10);
    if (!isNaN(minVal) && minVal >= 1) {
      clinicConfig.averageConsultationMinutes = minVal;
    }
  }

  saveState();
  broadcastUpdate();

  res.json({ success: true, clinicConfig });
});

app.post("/api/queue/reset", (req, res) => {
  patients = [];
  saveState();
  broadcastUpdate();
  res.json({ success: true, message: "Queue reset successfully" });
});

// SSE Stream Endpoint for instantaneous live synchronization
app.get("/api/queue/stream", (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  // Add client to broadcast list
  sseClients.add(res);

  // Send initial load
  res.write(`data: ${JSON.stringify(getQueueState())}\n\n`);

  // Simple heartbeat ticker to prevent socket closure in proxies like Cloud Run
  const heartbeat = setInterval(() => {
    res.write(': heartbeat\n\n');
  }, 15000);

  req.on('close', () => {
    clearInterval(heartbeat);
    sseClients.delete(res);
  });
});

// Serve frontend assets in production or Vite server in dev
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`WaitWise Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
