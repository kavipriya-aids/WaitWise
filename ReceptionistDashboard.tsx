import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import { QueueState, Patient, ClinicConfig } from '../types';
import { 
  Plus, 
  Users, 
  Smartphone, 
  Settings, 
  Clock, 
  Printer, 
  PhoneCall, 
  Play, 
  RotateCcw,
  CheckCircle, 
  AlertTriangle, 
  Trash2, 
  UserPlus, 
  FileText,
  Activity,
  UserCheck,
  Zap,
  Check,
  Sparkles,
  QrCode
} from 'lucide-react';

interface ReceptionistDashboardProps {
  queueState: QueueState;
  onAddPatient: (name: string, phone: string, symptoms: string) => Promise<Patient | null>;
  onCallNext: () => Promise<void>;
  onUpdateStatus: (id: string, status: Patient['status']) => Promise<void>;
  onUpdateConfig: (config: Partial<ClinicConfig>) => Promise<void>;
  onResetQueue: () => Promise<void>;
  onViewPatientTicket: (id: string) => void;
}

// Inline QR code component
function QRCodeRenderer({ url }: { url: string }) {
  const [qrSrc, setQrSrc] = useState<string>('');
  
  useEffect(() => {
    if (url) {
      QRCode.toDataURL(url, { width: 180, margin: 1, color: { dark: '#0f172a', light: '#ffffff' } }, (err, dataUrl) => {
        if (!err) {
          setQrSrc(dataUrl);
        } else {
          console.error(err);
        }
      });
    }
  }, [url]);

  if (!qrSrc) {
    return <div className="w-[180px] h-[180px] bg-slate-100 flex items-center justify-center rounded animate-pulse text-xs text-slate-400">Rendering QR...</div>;
  }

  return <img src={qrSrc} alt="Token Live QR Link" className="w-[180px] h-[180px] object-contain border border-slate-100 shadow-sm p-1 rounded bg-white" />;
}

export default function ReceptionistDashboard({
  queueState,
  onAddPatient,
  onCallNext,
  onUpdateStatus,
  onUpdateConfig,
  onResetQueue,
  onViewPatientTicket
}: ReceptionistDashboardProps) {
  // Config state
  const [clinicName, setClinicName] = useState(queueState.clinicConfig.name);
  const [doctorName, setDoctorName] = useState(queueState.clinicConfig.doctorName);
  const [roomNumber, setRoomNumber] = useState(queueState.clinicConfig.roomNumber);
  const [baselineMinutes, setBaselineMinutes] = useState(queueState.clinicConfig.averageConsultationMinutes);
  const [isSavingConfig, setIsSavingConfig] = useState(false);

  // New patient form fields
  const [pName, setPName] = useState('');
  const [pPhone, setPPhone] = useState('');
  const [pSymptoms, setPSymptoms] = useState('');
  const [formError, setFormError] = useState('');
  
  // Highlighting key elements
  const [recentAddedPatient, setRecentAddedPatient] = useState<Patient | null>(null);
  const [showSlipModal, setShowSlipModal] = useState(false);
  const [showConfigPanel, setShowConfigPanel] = useState(false);
  const [autoCloseTimer, setAutoCloseTimer] = useState<number | null>(null);

  // Quick symptom pre-fills
  const prefillSymptoms = [
    "Fever & Cough", "Joint/Muscle Pain", "Blood Pressure Sync", 
    "Migraine / Headaches", "Acid Reflux", "Pediatrics Routine", "Diabetes Consultation"
  ];

  const nameInputRef = useRef<HTMLInputElement>(null);

  // Sync component internal config states if server state is edited elsewhere
  useEffect(() => {
    setClinicName(queueState.clinicConfig.name);
    setDoctorName(queueState.clinicConfig.doctorName);
    setRoomNumber(queueState.clinicConfig.roomNumber);
    setBaselineMinutes(queueState.clinicConfig.averageConsultationMinutes);
  }, [queueState.clinicConfig]);

  // Handle immediate Focus and keyboard submission
  useEffect(() => {
    if (nameInputRef.current && !showSlipModal) {
      nameInputRef.current.focus();
    }
  }, [showSlipModal]);

  // Handle auto close timer for confirmation modal
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (showSlipModal && autoCloseTimer !== null && autoCloseTimer > 0) {
      interval = setInterval(() => {
        setAutoCloseTimer(prev => {
          if (prev !== null && prev <= 1) {
            setShowSlipModal(false);
            return null;
          }
          return prev !== null ? prev - 1 : null;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [showSlipModal, autoCloseTimer]);

  const handleCreatePatientSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!pName.trim()) {
      setFormError('Patient Name is strictly required.');
      return;
    }

    try {
      // Create patient state on server
      const patient = await onAddPatient(pName.trim(), pPhone.trim(), pSymptoms.trim());
      
      if (patient) {
        setRecentAddedPatient(patient);
        setShowSlipModal(true);
        setAutoCloseTimer(10); // Start 10 seconds auto-dismiss timer

        // Reset quick input
        setPName('');
        setPPhone('');
        setPSymptoms('');
      }
    } catch (err) {
      setFormError('Error connecting to the queue processor.');
    }
  };

  const handleSaveConfigSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingConfig(true);
    await onUpdateConfig({
      name: clinicName,
      doctorName,
      roomNumber,
      averageConsultationMinutes: baselineMinutes
    });
    setIsSavingConfig(false);
    setShowConfigPanel(false);
  };

  // Generate public scan passport link URL
  const getSimulatedMobileUrl = (patientId: string) => {
    // We construct absolute APP_URL or fallbacks
    const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
    return `${baseUrl}?patientId=${patientId}`;
  };

  const activePatient = queueState.patients.find(p => p.status === 'called');
  const waitingPatients = queueState.patients.filter(p => p.status === 'waiting');

  return (
    <div className="font-sans text-[#2D302E] space-y-6" id="staff-dashboard-root">
      
      {/* Top action row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-[32px] border border-natural-border shadow-sm">
        <div>
          <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#8A8D8A]">Logged on Reception Desk</span>
          <h2 className="text-xl font-bold text-[#2D302E] tracking-tight mt-0.5">{queueState.clinicConfig.name} Counter Desk</h2>
          <p className="text-xs text-[#8A8D8A] mt-0.5 font-medium">Reconciling Doctor: <strong className="text-natural-primary">{queueState.clinicConfig.doctorName} ({queueState.clinicConfig.roomNumber})</strong></p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setShowConfigPanel(!showConfigPanel)}
            className={`flex items-center gap-1.5 px-3.5 py-2 border rounded-xl text-xs font-bold transition-all ${
              showConfigPanel 
                ? 'bg-natural-input text-natural-text border-natural-border' 
                : 'bg-white hover:bg-natural-input/50 text-natural-text/80 border-natural-border hover:border-natural-muted'
            }`}
            id="toggle-config-panel"
          >
            <Settings className="w-4 h-4 text-[#8A8D8A]" />
            <span>Cabin Settings</span>
          </button>

          <button
            onClick={async () => {
              if (confirm("Are you sure you want to flush and reset today's active patient list? This clears all logs.")) {
                await onResetQueue();
              }
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 border border-natural-border hover:border-rose-200 hover:bg-rose-50/60 rounded-xl text-xs font-bold text-natural-text/70 hover:text-rose-600 transition-all"
            title="Reset queue for next shift"
            id="reset-queue-btn"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Format Clinic Queue</span>
          </button>
        </div>
      </div>

      {/* Main Grid View */}
      <div className="grid grid-cols-12 gap-6">
        
        {/* Left Aspect: 10-Second Patient Intake Card */}
        <div className="col-span-12 lg:col-span-5 space-y-6">
          
          {/* Intake form */}
          <div className="bg-white rounded-[32px] border border-natural-border shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-natural-border">
              <h3 className="text-lg font-bold text-[#2D302E] flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-natural-primary" />
                <span>10s Patient Registration</span>
              </h3>
              <span className="text-[10px] font-mono tracking-wider font-extrabold uppercase bg-natural-primary-light text-natural-primary px-2 py-1 rounded-md flex items-center gap-1 border border-natural-primary/10">
                <Zap className="w-3.5 h-3.5 text-natural-primary fill-natural-primary" /> Superfast
              </span>
            </div>

            <form onSubmit={handleCreatePatientSubmit} className="space-y-4">
              
              <div>
                <label className="text-xs font-bold text-[#8A8D8A] uppercase tracking-wide block mb-1">Patient Full Name *</label>
                <input
                  ref={nameInputRef}
                  type="text"
                  required
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  placeholder="e.g. Ramesh Kumar"
                  className="w-full bg-natural-input/80 border border-natural-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-natural-primary/10 focus:border-natural-primary"
                  id="patient-name-input"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-[#8A8D8A] uppercase tracking-wide block mb-1">Mobile No (SMS Link)</label>
                  <input
                    type="tel"
                    value={pPhone}
                    onChange={(e) => setPPhone(e.target.value)}
                    placeholder="e.g. +91 98765 43210"
                    className="w-full bg-natural-input/80 border border-natural-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-natural-primary/10 focus:border-natural-primary"
                    id="patient-phone-input"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#8A8D8A] uppercase tracking-wide block mb-1">Clinical Reason / Complaint</label>
                  <input
                    type="text"
                    value={pSymptoms}
                    onChange={(e) => setPSymptoms(e.target.value)}
                    placeholder="e.g. Severe headache"
                    className="w-full bg-natural-input/80 border border-natural-border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-natural-primary/10 focus:border-natural-primary"
                    id="patient-complaint-input"
                  />
                </div>
              </div>

              {/* Symptom Quicktags for <1s Fill! */}
              <div>
                <span className="text-[10px] font-bold text-[#8A8D8A] uppercase tracking-wide block mb-1.5">Quick Symptoms Fillers</span>
                <div className="flex flex-wrap gap-1.5">
                  {prefillSymptoms.map((symptom) => (
                    <button
                      key={symptom}
                      type="button"
                      onClick={() => setPSymptoms(symptom)}
                      className={`text-[10px] font-semibold px-2 px-2.5 py-1 rounded-lg border transition-all ${
                        pSymptoms === symptom 
                          ? 'bg-[#E8F0E5] text-natural-primary border-natural-primary/40' 
                          : 'bg-natural-input/80 hover:bg-[#E5E5E1] text-natural-text border-natural-border'
                      }`}
                    >
                      + {symptom}
                    </button>
                  ))}
                </div>
              </div>

              {formError && (
                <div className="text-rose-500 text-xs font-semibold flex items-center gap-1.5 mt-2 bg-rose-50 p-2.5 rounded-lg border border-rose-100" id="registration-error">
                  <AlertTriangle className="w-4 h-4" />
                  <span>{formError}</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full bg-natural-primary hover:bg-[#405937] active:scale-[0.98] text-white py-3 px-4 rounded-xl font-bold text-sm shadow-md shadow-natural-primary/10 flex items-center justify-center gap-2 transition-all mt-4"
                id="submit-patient-btn"
              >
                <Plus className="w-5 h-5 text-white stroke-[2.5]" />
                <span>Issue Token Slip (Enter)</span>
              </button>
            </form>
          </div>

          {/* Quick Stats Summary */}
          <div className="bg-white rounded-[32px] border border-natural-border shadow-sm p-5 grid grid-cols-2 gap-4">
            <div className="col-span-2 pb-2 border-b border-natural-border">
              <p className="text-xs font-bold text-[#8A8D8A] uppercase tracking-wider">Estimated Queue Timing Baseline</p>
            </div>
            
            <div className="p-3 bg-natural-input/50 rounded-2xl flex flex-col justify-between">
              <span className="text-[10px] text-[#8A8D8A] font-bold block uppercase tracking-wider">Consult Pace (Real Data)</span>
              <div className="flex items-baseline gap-1 mt-1.5">
                <span className="text-3xl font-black text-natural-text font-mono">
                  {queueState.stats.averageMinutesPerPatient}
                </span>
                <span className="text-xs font-bold font-mono text-[#8A8D8A]">mins/p</span>
              </div>
            </div>

            <div className="p-3 bg-natural-input/50 rounded-2xl flex flex-col justify-between">
              <span className="text-[10px] text-[#8A8D8A] font-bold block uppercase tracking-wider">Lobby Waiting List</span>
              <div className="flex items-baseline gap-1 mt-1.5">
                <span className="text-3xl font-black text-[#4A6741] font-mono">
                  {queueState.stats.totalWaiting}
                </span>
                <span className="text-xs font-bold text-[#8A8D8A]">patients</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Aspect: Real-Time Active Queue Table Controls */}
        <div className="col-span-12 lg:col-span-7 space-y-6">
          
          {/* Active Call controls header card */}
          <div className="bg-gradient-to-br from-natural-dark to-[#1d1f1e] text-white rounded-[32px] border border-natural-border shadow-lg p-6 relative overflow-hidden">
            
            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <span className="text-[9px] font-black uppercase text-natural-accent tracking-widest bg-natural-primary/20 border border-natural-primary-light/25 px-2.5 py-1 rounded-full">
                  ACTIVE CLINIC SWITCHBOARD
                </span>
                
                <div className="mt-3.5 space-y-1">
                  <span className="text-xs text-[#8A8D8A] font-semibold block leading-none">CURRENTLY WITH DOCTOR</span>
                  <p className="text-xl font-black text-[#B4C6A6] tracking-tight">
                    {activePatient ? `${activePatient.name} (Token #${activePatient.tokenNumber})` : 'Counsel cabin is empty'}
                  </p>
                </div>
              </div>

              <div>
                <button
                  onClick={onCallNext}
                  className={`flex items-center gap-2 px-6 py-4 rounded-2xl font-black text-sm tracking-wide shadow-lg transition-all active:scale-[0.98] ${
                    waitingPatients.length > 0
                      ? 'bg-natural-primary hover:bg-[#405937] text-white shadow-natural-primary/10 ring-4 ring-natural-primary/15 animate-bounce'
                      : 'bg-white/10 text-white/30 border border-white/5 cursor-not-allowed'
                  }`}
                  disabled={waitingPatients.length === 0}
                  id="call-next-btn"
                >
                  <PhoneCall className="w-5 h-5 animate-pulse" />
                  <span>CALL NEXT IN QUEUE</span>
                </button>
              </div>
            </div>
          </div>

          {/* Configuration panel (collapsible drawer) */}
          {showConfigPanel && (
            <div className="bg-white rounded-[32px] border-2 border-natural-border shadow-xl p-6 transition-all animate-bounce-subtle" id="cabin-settings-panel">
              <h3 className="font-extrabold text-[#2D302E] flex items-center gap-2 border-b border-natural-border pb-3">
                <Settings className="w-5 h-5 text-natural-[#8A8D8A]" />
                <span>Adjust Doctor Cabin Settings</span>
              </h3>
              
              <form onSubmit={handleSaveConfigSubmit} className="mt-4 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-[#8A8D8A] block mb-1">Clinic Name</label>
                    <input
                      type="text"
                      value={clinicName}
                      onChange={(e) => setClinicName(e.target.value)}
                      className="w-full bg-natural-input border border-natural-border rounded-xl px-3.5 py-2 text-sm focus:outline-none"
                      id="config-clinic-name font-sans font-medium text-natural-text"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-[#8A8D8A] block mb-1">Doctor Name</label>
                    <input
                      type="text"
                      value={doctorName}
                      onChange={(e) => setDoctorName(e.target.value)}
                      className="w-full bg-natural-input border border-natural-border rounded-xl px-3.5 py-2 text-sm focus:outline-none"
                      id="config-doctor-name font-sans font-medium text-natural-text"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-[#8A8D8A] block mb-1">Consultation Room / Cabin</label>
                    <input
                      type="text"
                      value={roomNumber}
                      onChange={(e) => setRoomNumber(e.target.value)}
                      className="w-full bg-natural-input border border-natural-border rounded-xl px-3.5 py-2 text-sm focus:outline-none"
                      id="config-room-num font-sans font-medium text-natural-text"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-[#8A8D8A] block mb-1">Baseline Consultation Est ({baselineMinutes} mins)</label>
                    <input
                      type="range"
                      min="2"
                      max="30"
                      value={baselineMinutes}
                      onChange={(e) => setBaselineMinutes(parseInt(e.target.value, 10))}
                      className="w-full accent-natural-primary mt-2"
                      id="config-baseline-minutes"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2.5 pt-3 border-t border-natural-border">
                  <button
                    type="button"
                    onClick={() => setShowConfigPanel(false)}
                    className="px-4 py-2 text-xs font-bold bg-natural-input hover:bg-[#E5E5E1] text-[#2D302E] rounded-xl font-sans"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-bold bg-natural-primary hover:bg-[#405937] text-white rounded-xl flex items-center gap-1.5 shadow"
                    id="save-config-btn"
                  >
                    {isSavingConfig ? 'Saving...' : 'Apply Changes'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Patients Queue Grid List */}
          <div className="bg-white rounded-[32px] border border-natural-border shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-natural-border pb-3">
              <h3 className="text-base font-bold text-[#2D302E] flex items-center gap-2">
                <Users className="w-5 h-5 text-[#8A8D8A]" />
                <span>Active Ledger ({queueState.patients.length} patients today)</span>
              </h3>
            </div>

            <div className="overflow-x-auto min-h-[300px]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-natural-border text-[10px] font-bold text-[#8A8D8A] uppercase tracking-wider">
                    <th className="pb-3 text-center w-14">Token</th>
                    <th className="pb-3 pl-2">Patient Details</th>
                    <th className="pb-3 text-center">In Lobby Est Wait</th>
                    <th className="pb-3 text-center">Status</th>
                    <th className="pb-3 text-right">Ledger Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-natural-border/50">
                  {queueState.patients.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-sm font-semibold text-[#8A8D8A]">
                        No patient slots allocated yet today.
                      </td>
                    </tr>
                  ) : (
                    queueState.patients.map((p) => {
                      const estWait = p.estimatedWaitMinutes;
                      return (
                        <tr key={p.id} className={`hover:bg-natural-input/20 transition-all ${
                          p.status === 'called' ? 'bg-natural-primary-light/40' : ''
                        }`}>
                          <td className="py-3 text-center">
                            <span className={`w-9 h-9 rounded-full inline-flex items-center justify-center font-mono font-black text-xs ${
                              p.status === 'called' 
                                ? 'bg-natural-primary text-white shadow-sm' 
                                : p.status === 'completed'
                                ? 'bg-natural-input text-natural-muted'
                                : 'bg-natural-input text-[#2D302E]'
                            }`}>
                              {p.tokenNumber}
                            </span>
                          </td>
                          <td className="py-3 pl-2 max-w-xs">
                            <span className="font-bold text-[#2D302E] text-sm block leading-none">{p.name}</span>
                            <span className="text-[10px] text-[#8A8D8A] font-medium font-mono block mt-1">
                              {p.phone || 'No phone'} • {p.symptoms ? p.symptoms : 'General consult'}
                            </span>
                          </td>
                          <td className="py-3 text-center">
                            {p.status === 'waiting' ? (
                              <span className="text-sm font-mono font-extrabold text-natural-text bg-natural-input px-2.5 py-1 rounded-lg">
                                ~{estWait} mins
                              </span>
                            ) : p.status === 'called' ? (
                              <span className="text-xs font-bold text-natural-primary">
                                Consulting
                              </span>
                            ) : (
                              <span className="text-xs text-[#8A8D8A] font-medium">-</span>
                            )}
                          </td>
                          <td className="py-3 text-center">
                            {p.status === 'called' ? (
                              <span className="text-[9px] font-black text-natural-primary bg-natural-primary-light px-2.5 py-1 rounded-full uppercase tracking-wider block text-center max-w-[90px] mx-auto animate-pulse-subtle">
                                In Cabin
                              </span>
                            ) : p.status === 'waiting' ? (
                              <span className="text-[9px] font-black text-natural-text bg-natural-input px-2.5 py-1 rounded-full uppercase tracking-wider block text-center max-w-[90px] mx-auto">
                                Waiting
                              </span>
                            ) : p.status === 'completed' ? (
                              <span className="text-[9px] font-bold text-[#8A8D8A] bg-natural-input px-2.5 py-1 rounded-full uppercase tracking-wider block text-center max-w-[90px] mx-auto">
                                Completed
                              </span>
                            ) : (
                              <span className="text-[9px] font-semibold text-rose-600 bg-rose-50/60 px-2.5 py-1 rounded-full uppercase tracking-wider block text-center max-w-[90px] mx-auto">
                                Skipped
                              </span>
                            )}
                          </td>
                          <td className="py-3 text-right">
                            <div className="flex justify-end gap-1.5 font-sans">
                              {p.status === 'waiting' && (
                                <>
                                  <button
                                    onClick={() => onUpdateStatus(p.id, 'called')}
                                    className="p-1 px-2.5 bg-[#E8F0E5] hover:bg-[#D6D6D1] text-natural-primary text-[10px] font-bold uppercase rounded-lg border border-natural-primary/20 tracking-wide transition-all"
                                    title="Call directly inside cabin"
                                  >
                                    Call
                                  </button>
                                  <button
                                    onClick={() => onUpdateStatus(p.id, 'no_show')}
                                    className="p-1 px-2 bg-natural-input hover:bg-natural-border text-natural-muted text-[10px] font-bold uppercase rounded-lg border border-natural-border tracking-wide transition-all"
                                    title="Mark missed / skipped no show"
                                  >
                                    Skip
                                  </button>
                                </>
                              )}

                              {p.status === 'called' && (
                                <button
                                  onClick={() => onUpdateStatus(p.id, 'completed')}
                                  className="p-1 px-2.5 bg-[#E8F0E5] hover:bg-[#D6D6D1] text-natural-primary text-[10px] font-bold uppercase rounded-lg border border-natural-primary/30 tracking-wide transition-all flex items-center gap-1"
                                >
                                  <UserCheck className="w-3.5 h-3.5" /> Close
                                </button>
                              )}

                              {p.status === 'no_show' && (
                                <button
                                  onClick={() => onUpdateStatus(p.id, 'waiting')}
                                  className="p-1 px-2 bg-amber-50/60 hover:bg-amber-100/60 text-amber-800 text-[10px] font-semibold uppercase rounded-lg border border-amber-200 transition-all"
                                  title="Add back to wait sequence"
                                >
                                  Recall
                                </button>
                              )}

                              <button
                                onClick={() => {
                                  setRecentAddedPatient(p);
                                  setShowSlipModal(true);
                                  setAutoCloseTimer(null); // No auto-closing when view manual
                                }}
                                className="p-1.5 hover:bg-natural-input text-[#8A8D8A] hover:text-natural-text rounded-lg transition-all"
                                title="View Ticket / Scan QR"
                                id={`view-ticket-btn-${p.tokenNumber}`}
                              >
                                <QrCode className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Slip Print Confirmation Modal with live QR Link */}
      {showSlipModal && recentAddedPatient && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#2D302E]/60 backdrop-blur-sm p-4" id="slips-confirmation-modal">
          <div className="bg-white rounded-[32px] max-w-sm w-full shadow-2xl overflow-hidden border border-natural-border flex flex-col items-center">
            
            {/* Header branding slip */}
            <div className="bg-natural-primary text-white w-full py-4 px-6 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Printer className="w-5 h-5 text-natural-accent" />
                <span className="font-extrabold text-sm tracking-widest uppercase">Token Slip Generated</span>
              </div>
              <button 
                onClick={() => setShowSlipModal(false)}
                className="text-white/80 hover:text-white font-black text-sm p-1 hover:bg-[#405937] rounded-full leading-none transition-all"
              >
                ✕
              </button>
            </div>

            <div className="p-6 text-center space-y-4 w-full">
              
              <div>
                <span className="text-[10px] font-bold text-[#8A8D8A] tracking-wider block uppercase">Token Number</span>
                <span className="text-5xl font-black font-mono text-natural-primary inline-block mt-0.5">
                  #{recentAddedPatient.tokenNumber}
                </span>
              </div>

              <div>
                <h4 className="font-black text-[#2D302E] text-lg">{recentAddedPatient.name}</h4>
                <p className="text-xs text-[#8A8D8A] font-semibold font-mono">{recentAddedPatient.phone || 'No mobile logged'}</p>
                <p className="text-xs text-natural-text font-medium inline-block bg-natural-input px-3 py-1 mt-1 rounded-md border border-natural-border">
                  {recentAddedPatient.symptoms || 'General consult'}
                </p>
              </div>

              {/* LIVE PASS QR CODE POINTING TO SPECIFIC TICKET STATUS */}
              <div className="flex flex-col items-center py-2.5">
                <QRCodeRenderer url={getSimulatedMobileUrl(recentAddedPatient.id)} />
                <button
                  type="button"
                  onClick={() => onViewPatientTicket(recentAddedPatient.id)}
                  className="mt-3.5 flex items-center gap-1.5 text-xs text-natural-primary hover:text-[#405937] bg-natural-primary-light hover:bg-[#D6D6D1] px-3 py-1.5 rounded-full font-bold transition-all border border-natural-primary-light"
                  title="Open live ticket preview"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Open simulated phone dashboard</span>
                </button>
              </div>

              {/* Informative timing count */}
              <div className="bg-natural-input border border-natural-border rounded-2xl p-3 flex justify-between items-center text-xs">
                <span className="text-[#8A8D8A] text-left font-semibold">Active Patients Ahead: <strong className="text-natural-text leading-none">
                  {waitingPatients.filter(w => w.addedAt < recentAddedPatient.addedAt).length}
                </strong></span>
                <span className="text-[#8A8D8A] font-mono text-right font-semibold">Est Wait: <strong className="text-natural-primary font-mono leading-none">
                  ~{recentAddedPatient.status === 'waiting' && recentAddedPatient.estimatedWaitMinutes !== undefined ? recentAddedPatient.estimatedWaitMinutes : 0}m
                </strong></span>
              </div>

              {/* Simulated printer status */}
              <div className="pt-2 flex justify-between gap-2.5 w-full">
                <button
                  onClick={() => {
                    alert('Command sent. Receipt token matching #'+recentAddedPatient.tokenNumber+' issued successfully to Bluetooth printer!');
                    setShowSlipModal(false);
                  }}
                  className="flex-1 bg-natural-primary hover:bg-[#405937] text-white font-bold text-xs py-2.5 rounded-xl flex items-center justify-center gap-1.5 shadow"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Slip</span>
                </button>
                
                <button
                  onClick={() => {
                    alert('Fake SMS request sent with link: '+ getSimulatedMobileUrl(recentAddedPatient.id));
                    setShowSlipModal(false);
                  }}
                  className="flex-1 bg-white hover:bg-natural-input border border-natural-border text-natural-text font-bold text-xs py-2.5 rounded-xl flex items-center justify-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5 text-[#8A8D8A]" />
                  <span>Send Link SMS</span>
                </button>
              </div>

              {autoCloseTimer !== null && (
                <div className="text-[10px] text-[#8A8D8A] mt-2 font-medium">
                  Auto-closing in {autoCloseTimer} seconds...
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
