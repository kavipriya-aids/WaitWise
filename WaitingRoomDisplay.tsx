import { useState, useEffect, useRef } from 'react';
import { QueueState } from '../types';
import { announceToken } from './AudioAnnouncer';
import { 
  Tv, 
  Volume2, 
  VolumeX, 
  Sparkles, 
  Clock, 
  Users, 
  CheckCircle2, 
  ChevronRight, 
  ArrowRight,
  Activity
} from 'lucide-react';

interface WaitingRoomDisplayProps {
  queueState: QueueState;
}

export default function WaitingRoomDisplay({ queueState }: WaitingRoomDisplayProps) {
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [isFlashing, setIsFlashing] = useState(false);
  
  const { patients, clinicConfig, stats } = queueState;

  // Active called patient
  const activePatient = patients.find(p => p.status === 'called');
  
  // Waiting list
  const waitingPatients = patients.filter(p => p.status === 'waiting');

  // Track patient ID of the active patient to detect when it changes and trigger voice/visual announcements
  const prevActiveIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (activePatient) {
      const currentActiveId = activePatient.id;
      if (prevActiveIdRef.current && prevActiveIdRef.current !== currentActiveId) {
        // Trigger visual flash
        setIsFlashing(true);
        const flashTimeout = setTimeout(() => setIsFlashing(false), 8000);

        // Speech synthesis announce
        if (audioEnabled) {
          announceToken(activePatient.tokenNumber, activePatient.name, clinicConfig.roomNumber);
        }

        return () => clearTimeout(flashTimeout);
      }
      
      // Initialize ref on first load
      if (prevActiveIdRef.current === null) {
        prevActiveIdRef.current = currentActiveId;
      } else {
        prevActiveIdRef.current = currentActiveId;
      }
    } else {
      prevActiveIdRef.current = null;
    }
  }, [activePatient, audioEnabled, clinicConfig.roomNumber]);

  // Handle forcing manually triggered speech synthesis
  const triggerManualCall = () => {
    if (activePatient) {
      announceToken(activePatient.tokenNumber, activePatient.name, clinicConfig.roomNumber);
      setIsFlashing(true);
      setTimeout(() => setIsFlashing(false), 5000);
    }
  };

  return (
    <div className="bg-natural-dark text-white min-h-[85vh] rounded-[40px] overflow-hidden shadow-2xl border border-[#2D302E] flex flex-col font-sans" id="waiting-room-display-root">
      {/* Kiosk Monitor Header */}
      <div className="bg-[#1e201f] border-b border-white/15 px-8 py-5 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-4">
          <div className="bg-natural-primary-light/10 p-3 rounded-2xl border border-natural-primary-light/20 text-natural-accent">
            <Tv className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-white flex items-center gap-2">
              <span>{clinicConfig.name}</span>
            </h1>
            <p className="text-xs text-natural-muted font-bold tracking-wider font-mono uppercase mt-0.5">
              LOBBY MONITOR VIEW • {clinicConfig.doctorName} ({clinicConfig.roomNumber})
            </p>
          </div>
        </div>

        {/* Audio Control Switches */}
        <div className="flex items-center gap-4">
          <button
            onClick={() => {
              setAudioEnabled(!audioEnabled);
              // Trigger initial unlock of web audio
              if (!audioEnabled && activePatient) {
                announceToken(activePatient.tokenNumber, activePatient.name, clinicConfig.roomNumber);
              }
            }}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border font-bold text-xs transition-all tracking-wider ${
              audioEnabled 
                ? 'bg-natural-primary hover:bg-natural-primary/95 border-natural-primary text-white shadow-md' 
                : 'bg-white/10 hover:bg-white/15 border-white/10 text-slate-300'
            }`}
            id="toggle-voice-announcements-btn"
          >
            {audioEnabled ? <Volume2 className="w-4 h-4 animate-bounce" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
            <span>VOICE RECALL: {audioEnabled ? 'ENABLED' : 'MUTED'}</span>
          </button>
          
          {activePatient && (
            <button
              onClick={triggerManualCall}
              className="bg-white/10 hover:bg-white/15 hover:text-natural-accent border border-white/10 p-2.5 rounded-xl transition-all"
              title="Repeat Speech Announcement"
              id="repeat-audio-call-btn"
            >
              <Volume2 className="w-5 h-5" />
            </button>
          )}

          <div className="flex items-center gap-2 bg-natural-primary-light/10 px-4 py-2.5 rounded-xl border border-natural-primary-light/20">
            <span className="w-2.5 h-2.5 rounded-full bg-natural-accent animate-pulse"></span>
            <span className="text-[10px] font-mono font-bold tracking-wider text-natural-accent">LIVE CONNECTION ACTIVE</span>
          </div>
        </div>
      </div>

      {/* Main Screen Layout split screen */}
      <div className="flex-1 grid grid-cols-12 gap-8 p-8 overflow-hidden">
        
        {/* Left Side: CURRENT PATIENT / DOCTOR'S CABIN (Huge Callout) */}
        <div className="col-span-12 lg:col-span-7 flex flex-col justify-between space-y-6">
          <div className="flex-1 flex flex-col justify-center">
            
            <div className="mb-4">
              <span className="text-white/90 font-black tracking-widest text-xs uppercase bg-natural-primary border border-natural-primary/25 px-4 py-1.5 rounded-full inline-block">
                NOW CONSULTING IN CABIN
              </span>
            </div>

            {activePatient ? (
              <div className={`relative transition-all duration-700 rounded-3xl p-10 flex flex-col justify-between min-h-[360px] bordershadow-2xl ${
                isFlashing 
                  ? 'bg-white/10 border-2 border-natural-accent scale-[1.01] shadow-natural-accent/10 ring-4 ring-natural-accent/20' 
                  : 'bg-white/5 border border-white/10 shadow-slate-950/20'
              }`}>
                {isFlashing && (
                  <div className="absolute top-4 right-4 bg-natural-accent text-natural-dark font-black text-xs px-3.5 py-1 rounded-full animate-bounce flex items-center gap-1.5 border border-white/20">
                    <Sparkles className="w-3.5 h-3.5 fill-natural-dark text-natural-dark" />
                    <span>NEW TOKEN CALLED</span>
                  </div>
                )}

                <div className="space-y-4">
                  <div className="flex items-center gap-1.5 text-[#8A8D8A] font-bold text-sm tracking-wide">
                    <Activity className="w-4 h-4 text-[#B4C6A6] animate-pulse" />
                    <span>DOCTOR'S CABIN — {clinicConfig.roomNumber}</span>
                  </div>
                  <h2 className="text-4xl md:text-5xl font-black text-[#B4C6A6] tracking-tight leading-tight">
                    {activePatient.name}
                  </h2>
                  <p className="text-sm font-semibold font-mono text-[#8A8D8A]">
                    {activePatient.symptoms ? `Symptoms: ${activePatient.symptoms}` : 'Routine Examination'}
                  </p>
                </div>

                {/* GIANT TOKEN DISPLAY */}
                <div className="mt-8 flex items-center justify-between border-t border-white/10 pt-6">
                  <div>
                    <span className="text-[10px] text-[#8A8D8A] font-extrabold uppercase tracking-widest">SHOW THIS TOKEN SLIP</span>
                    <div className="flex items-baseline gap-1 mt-1">
                      <span className="text-7xl md:text-8xl font-black text-white font-mono tracking-tight leading-none">
                        {activePatient.tokenNumber}
                      </span>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] text-[#8A8D8A] font-extrabold uppercase tracking-widest">DOCTOR IN CHARGE</span>
                    <p className="text-lg font-extrabold text-[#B4C6A6] mt-1">{clinicConfig.doctorName}</p>
                    <p className="text-xs text-[#8A8D8A]">{clinicConfig.roomNumber}</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white/5 border-2 border-dashed border-white/10 rounded-3xl p-16 flex flex-col justify-center items-center text-center min-h-[350px]">
                <Clock className="w-16 h-16 text-white/20 animate-pulse mb-4" />
                <h3 className="text-2xl font-black text-[#8A8D8A] tracking-tight">The Doctor's Cabin is Open</h3>
                <p className="text-sm text-[#8A8D8A]/70 mt-1 max-w-sm">
                  Waiting for the receptionist desk to click "Call Next" and route the first patient.
                </p>
              </div>
            )}
          </div>

          {/* Real Data Calculated Metrics */}
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex items-center gap-4 shadow-sm">
              <div className="p-3 bg-natural-primary-light/10 text-natural-accent rounded-xl border border-white/5">
                <Clock className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[9px] text-[#8A8D8A] font-black uppercase tracking-wider block">Real-Avg Consult</span>
                <span className="text-lg font-black text-[#B4C6A6] font-mono block mt-0.5">
                  {stats.averageMinutesPerPatient}m
                </span>
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex items-center gap-4 shadow-sm">
              <div className="p-3 bg-amber-500/10 text-amber-400 rounded-xl border border-white/5">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[9px] text-[#8A8D8A] font-black uppercase tracking-wider block">In Lobby Lounge</span>
                <span className="text-lg font-black text-amber-400 font-mono block mt-0.5">
                  {stats.totalWaiting}
                </span>
              </div>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex items-center gap-4 shadow-sm">
              <div className="p-3 bg-white/10 text-white rounded-xl border border-white/5">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[9px] text-[#8A8D8A] font-black uppercase tracking-wider block">Consulted Today</span>
                <span className="text-lg font-black text-white font-mono block mt-0.5">
                  {stats.totalCompletedToday}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: NEXT UP WAITING LIST (Scrollable, Giant Queue) */}
        <div className="col-span-12 lg:col-span-5 flex flex-col justify-between border-l border-white/10 lg:pl-8 space-y-4">
          <div className="flex-1 flex flex-col min-h-0">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-white/10">
              <span className="text-xs font-black tracking-widest text-[#B4C6A6] uppercase block">
                Up Next In Line
              </span>
              <span className="text-xs font-mono font-bold text-[#8A8D8A] uppercase bg-white/5 px-2.5 py-1 rounded-md border border-white/5">
                Lounge Queue ({waitingPatients.length})
              </span>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3.5 pr-1 max-h-[420px]">
              {waitingPatients.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full py-10 text-center opacity-40">
                  <CheckCircle2 className="w-12 h-12 text-[#8A8D8A] mb-2" />
                  <p className="text-sm font-semibold text-[#8A8D8A]">Queue is completely empty.</p>
                  <p className="text-xs text-[#8A8D8A]/70 mt-0.5">New patients will appear here instantly.</p>
                </div>
              ) : (
                waitingPatients.slice(0, 5).map((p, index) => {
                  return (
                    <div 
                      key={p.id}
                      className={`flex items-center justify-between p-4 rounded-2xl border transition-all ${
                        index === 0 
                          ? 'bg-white/10 border-natural-accent/40 shadow-md shadow-[#B4C6A6]/5 ring-1 ring-natural-accent/15' 
                          : 'bg-white/5 border-white/5 hover:border-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        {/* Token Circle */}
                        <div className={`w-12 h-12 rounded-full font-mono font-black text-base flex items-center justify-center ${
                          index === 0 
                            ? 'bg-natural-primary text-white shadow-md' 
                            : 'bg-white/10 text-slate-300'
                        }`}>
                          #{p.tokenNumber}
                        </div>

                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-white text-base">{p.name}</span>
                            {index === 0 && (
                              <span className="text-[9px] font-black tracking-wider text-[#B4C6A6] bg-natural-primary/20 border border-natural-primary/30 px-2 py-0.5 rounded-full uppercase block">
                                Preparing
                              </span>
                            )}
                          </div>
                          <span className="text-xs font-medium text-[#8A8D8A] mt-0.5 block">
                            {p.symptoms ? p.symptoms : 'Consultation'}
                          </span>
                        </div>
                      </div>

                      {/* Wait Clock */}
                      <div className="text-right flex items-center gap-2">
                        <div className="text-right">
                          <span className="text-[9px] font-extrabold text-[#8A8D8A] uppercase block tracking-wider">Wait Time</span>
                          <span className="text-base font-black text-slate-300 font-mono">
                            ~{p.estimatedWaitMinutes} mins
                          </span>
                        </div>
                        <ChevronRight className="w-5 h-5 text-[#8A8D8A]" />
                      </div>
                    </div>
                  );
                })
              )}
              
              {waitingPatients.length > 5 && (
                <div className="p-3 bg-white/5 border border-white/10 rounded-xl text-center text-xs font-extrabold text-[#8A8D8A] uppercase tracking-wider">
                  + {waitingPatients.length - 5} More Patients In Lobby Queue
                </div>
              )}
            </div>
          </div>

          {/* Quick instructions Footer */}
          <div className="bg-white/5 border border-white/10 p-3 px-4 rounded-xl flex items-center justify-between text-xs font-bold text-[#8A8D8A]">
            <span>💡 LOBBY ADVISORY</span>
            <div className="flex items-center gap-1 text-[#8A8D8A]">
              <span>Scan QR code on your token slip to track on your phone outdoors!</span>
              <ArrowRight className="w-4 h-4 text-[#B4C6A6] inline animate-pulse" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
