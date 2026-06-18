export interface Patient {
  id: string;
  tokenNumber: string;
  name: string;
  phone?: string;
  status: 'waiting' | 'called' | 'completed' | 'no_show';
  addedAt: number;     // Timestamp
  calledAt?: number;    // Timestamp when doctor called them
  completedAt?: number; // Timestamp when consultation finished
  noShowAt?: number;    // Timestamp if skipped
  symptoms?: string;    // Brief note
  estimatedWaitMinutes?: number;
}

export interface ClinicConfig {
  name: string;
  doctorName: string;
  averageConsultationMinutes: number; // The manual baseline configured by the receptionist
  roomNumber: string;
}

export interface QueueState {
  clinicConfig: ClinicConfig;
  patients: Patient[];
  stats: {
    averageMinutesPerPatient: number; // Real data analytics
    totalCompletedToday: number;
    totalWaiting: number;
  };
}
