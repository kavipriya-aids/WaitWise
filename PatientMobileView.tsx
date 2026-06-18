import React, { useState, useEffect } from 'react';
import { Patient, QueueState } from '../types';
import { 
  Users, 
  Clock, 
  RefreshCw, 
  CheckCircle, 
  Activity, 
  AlertCircle, 
  Smartphone, 
  ArrowLeft,
  Flame,
  Search,
  Bell,
  MapPin,
  Sparkles
} from 'lucide-react';

interface PatientMobileViewProps {
  queueState: QueueState;
  selectedPatientId?: string | null;
  onBackToApp?: () => void;
  onSearchPatient?: (id: string) => void;
}

export default function PatientMobileView({
  queueState,
  selectedPatientId,
  onBackToApp,
  onSearchPatient
}: PatientMobileViewProps) {
  const [ticketIdInput, setTicketIdInput] = useState('');
  const [searchError, setSearchError] = useState('');
  const [notifiedOnThree, setNotifiedOnThree] = useState(false);
  const [notifiedOnOne, setNotifiedOnOne] = useState(false);

  const { patients, clinicConfig, stats } = queueState;

  // Find the requested patient
  const patient = selectedPatientId ? patients.find(p => p.id === selectedPatientId) : null;

  // Find active patient in room
  const activePatient = patients.find(p => p.status === 'called');

  // Calculate wait queue position and stats for this specific patient
  const computePatientSpecificStats = (targetPatient: Patient) => {
    if (targetPatient.status === 'completed') {
      return { position: 0, waitTime: 0, statusText: 'Completed' };
    }
    if (targetPatient.status === 'called') {
      return { position: 0, waitTime: 0, statusText: 'Now Consulting' };
    }
    if (targetPatient.status === 'no_show') {
      return { position: 0, waitTime: 0, statusText: 'Missed' };
    }

    // It is 'waiting'
    const waitingPatients = patients.filter(p => p.status === 'waiting');
    const myIndex = waitingPatients.findIndex(p => p.id === targetPatient.id);
    
    const position = myIndex !== -1 ? myIndex + 1 : 1;
    const waitTime = targetPatient.estimatedWaitMinutes ?? (position * clinicConfig.averageConsultationMinutes);

    return {
      position,
      waitTime,
      statusText: `${position} ${position === 1 ? 'patient' : 'patients'} ahead of you`
    };
  };

  const myStats = patient ? computePatientSpecificStats(patient) : null;

  // Notification simulation effects
  useEffect(() => {
    if (myStats && myStats.position === 3 && !notifiedOnThree) {
      setNotifiedOnThree(true);
      if ('vibrate' in navigator) {
        navigator.vibrate([200, 100, 200]);
      }
    }
    if (myStats && myStats.position === 1 && !notifiedOnOne) {
      setNotifiedOnOne(true);
      if ('vibrate' in navigator) {
        navigator.vibrate([500, 200, 500]);
      }
    }
  }, [myStats, notifiedOnThree, notifiedOnOne]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchError('');
    if (!ticketIdInput.trim()) return;

    // Search by Token Number or Name
    const found = patients.find(p => 
      p.tokenNumber === ticketIdInput.trim() || 
      p.name.toLowerCase().includes(ticketIdInput.toLowerCase().trim())
    );

    if (found) {
      onSearchPatient?.(found.id);
      setTicketIdInput('');
    } else {
      setSearchError('No active ticket found with that token number or name.');
    }
  };

  return (
    <div className="min-h-screen bg-natural-bg font-sans text-natural-text pb-12" id="patient-mobile-root">
      {/* Top Mobile Bar Simulator */}
      <div className="bg-gradient-to-r from-natural-dark to-[#1d1f1e] text-white px-4 py-3 flex items-center justify-between shadow-sm sticky top-0 z-50">
        <div className="flex items-center gap-2">
          {onBackToApp && (
            <button 
              onClick={onBackToApp} 
              className="p-1 hover:bg-[#3d423f] rounded-full text-white/80 hover:text-white transition-colors"
              title="Return to Device Split Screen"
              id="back-to-dashboard-btn"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <div>
            <h1 className="font-bold flex items-center gap-1.5 tracking-tight text-natural-accent">
              <Sparkles className="w-5 h-5 text-natural-accent fill-natural-accent" />
              <span>WaitWise</span>
            </h1>
            <p className="text-[10px] text-[#A6A8A4] tracking-wider font-mono">LIVE PATIENT PASSPORT</p>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-natural-primary/30 text-[#B4C6A6] border border-natural-primary/40 text-xs font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-natural-primary animate-pulse inline-block"></span>
            <span className="font-mono text-[10px] uppercase">Synced</span>
          </div>
        </div>
      </div>

      <div className="max-w-md mx-auto px-4 mt-4">
        {/* If no patient is selected, show general search or check-in view */}
        {!patient ? (
          <div className="space-y-6">
            {/* Header Welcomer */}
            <div className="bg-white p-5 rounded-[32px] border border-natural-border shadow-sm text-center">
              <div className="w-12 h-12 bg-natural-primary-light text-natural-primary rounded-full flex items-center justify-center mx-auto mb-3">
                <Smartphone className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold text-natural-dark">{clinicConfig.name}</h2>
              <p className="text-sm text-natural-muted mt-1">{clinicConfig.doctorName} • {clinicConfig.roomNumber}</p>
              
              <div className="mt-4 pt-4 border-t border-natural-border grid grid-cols-2 gap-4">
                <div className="bg-natural-input p-3 rounded-xl text-center">
                  <span className="text-[10px] text-natural-muted font-bold block uppercase tracking-wider">Now Consulting</span>
                  <span className="text-2xl font-black text-natural-primary font-mono mt-1 block">
                    {activePatient ? `#${activePatient.tokenNumber}` : 'None'}
                  </span>
                </div>
                <div className="bg-natural-input p-3 rounded-xl text-center">
                  <span className="text-[10px] text-natural-muted font-bold block uppercase tracking-wider">Waiting List</span>
                  <span className="text-2xl font-black text-natural-text font-mono mt-1 block">
                    {stats.totalWaiting}
                  </span>
                </div>
              </div>
            </div>

            {/* Find Ticket Input */}
            <div className="bg-white p-5 rounded-[32px] border border-natural-border shadow-sm">
              <h3 className="font-bold text-natural-dark flex items-center gap-2">
                <Search className="w-4 h-4 text-natural-muted" />
                <span>Track Your Token Slip</span>
              </h3>
              <p className="text-xs text-natural-muted mt-1">
                Enter your Token Number or Patient Name to open your real-time waiting countdown passport.
              </p>

              <form onSubmit={handleSearchSubmit} className="mt-4 flex gap-2">
                <input 
                  type="text" 
                  value={ticketIdInput}
                  onChange={(e) => setTicketIdInput(e.target.value)}
                  placeholder="e.g. 104"
                  className="bg-natural-input border border-natural-border rounded-xl px-4 py-2.5 text-base font-mono focus:outline-none focus:ring-2 focus:ring-natural-primary/15 focus:border-natural-primary flex-grow text-natural-text"
                  id="search-token-input"
                />
                <button 
                  type="submit"
                  className="bg-natural-primary hover:bg-[#405937] active:scale-95 text-white rounded-xl px-5 font-semibold text-sm transition-all shadow-sm"
                  id="search-token-submit-btn"
                >
                  Track Slot
                </button>
              </form>

              {searchError && (
                <div className="mt-3 flex items-center gap-1.5 text-rose-600 text-xs font-semibold bg-rose-50/60 p-2 rounded-lg" id="search-token-error">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>{searchError}</span>
                </div>
              )}
            </div>

            {/* Board Summary */}
            <div className="bg-white p-5 rounded-[32px] border border-natural-border shadow-sm">
              <div className="flex items-center justify-between mb-3 border-b border-natural-border pb-3">
                <h3 className="font-bold text-natural-dark flex items-center gap-2">
                  <Activity className="w-4 h-4 text-natural-primary" />
                  <span>Today's Live Queue Board</span>
                </h3>
                <span className="text-xs font-mono bg-natural-input text-natural-muted px-2 py-0.5 rounded-full font-medium">
                  {patients.length} Total
                </span>
              </div>

              <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                {patients.length === 0 ? (
                  <p className="text-center text-sm text-[#8A8D8A] py-6">The clinic has no active tokens right now.</p>
                ) : (
                  patients.map((p) => {
                    const isNowActive = p.status === 'called';
                    return (
                      <div 
                        key={p.id}
                        onClick={() => onSearchPatient?.(p.id)}
                        className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${
                          isNowActive 
                            ? 'bg-natural-primary-light/40 border-natural-primary/20 shadow-sm' 
                            : p.status === 'completed'
                            ? 'bg-[#F5F5F0]/60 border-natural-border opacity-60'
                            : 'bg-white border-natural-border hover:border-[#D6D6D1]'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center font-mono font-black text-sm ${
                            isNowActive 
                              ? 'bg-natural-primary text-white shadow-sm' 
                              : p.status === 'completed'
                              ? 'bg-natural-input text-natural-muted'
                              : 'bg-natural-input text-natural-text'
                          }`}>
                            #{p.tokenNumber}
                          </div>
                          <div>
                            <span className="font-bold text-natural-dark text-sm block">{p.name}</span>
                            <span className="text-[10px] font-medium text-natural-muted">
                              {p.symptoms ? p.symptoms : 'General Consultation'}
                            </span>
                          </div>
                        </div>

                        <div>
                          {isNowActive ? (
                            <span className="text-[10px] font-bold text-natural-primary bg-natural-primary-light px-2.5 py-1 rounded-full uppercase tracking-wider block text-center animate-pulse-subtle">
                              Doctor's Cabin
                            </span>
                          ) : p.status === 'completed' ? (
                            <span className="text-[10px] font-medium text-natural-muted flex items-center gap-1">
                              <CheckCircle className="w-3 h-3 text-natural-muted" /> Done
                            </span>
                          ) : p.status === 'no_show' ? (
                            <span className="text-[10px] font-medium text-rose-500">
                              Skipped
                            </span>
                          ) : (
                            <span className="text-[10px] font-medium text-[#2D302E] font-mono">
                              Est: {p.estimatedWaitMinutes ?? 0}m Wait
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        ) : (
          /* Live Ticket view for specific patient */
          <div className="space-y-5">
            {/* Back button */}
            <button 
              onClick={() => onSearchPatient?.('')}
              className="flex items-center gap-1 text-natural-muted font-semibold text-xs py-1 px-2.5 hover:bg-natural-input rounded-lg transition-all"
              id="close-ticket-btn"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Search / Board
            </button>

            {/* Giant Live Wait Board Card */}
            <div className={`relative overflow-hidden bg-white rounded-[32px] border border-natural-border shadow-md ${
              patient.status === 'called' ? 'ring-2 ring-natural-primary ring-offset-2' : ''
            }`}>
              {/* Card Accent Top */}
              <div className={`h-2.5 w-full ${
                patient.status === 'called' 
                  ? 'bg-natural-primary animate-pulse' 
                  : patient.status === 'completed'
                  ? 'bg-[#A6A8A4]'
                  : patient.status === 'no_show'
                  ? 'bg-rose-500'
                  : 'bg-gradient-to-r from-natural-primary to-natural-accent'
              }`} />

              <div className="p-6">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] font-extrabold uppercase text-[#8A8D8A] tracking-wider">WAITWISE DIGITAL TOKEN</span>
                    <h2 className="text-2xl font-black text-natural-dark tracking-tight mt-0.5">{patient.name}</h2>
                    <p className="text-xs text-[#8A8D8A] font-semibold font-mono mt-0.5">{patient.phone || 'No phone recorded'}</p>
                  </div>
                  
                  <div className="bg-natural-input px-3.5 py-1.5 rounded-2xl border border-natural-border text-center">
                    <span className="text-[9px] font-bold text-natural-muted uppercase tracking-widest block leading-3">TOKEN</span>
                    <span className="text-2xl font-black text-natural-primary font-mono tracking-tight text-center block">
                      #{patient.tokenNumber}
                    </span>
                  </div>
                </div>

                {/* Main countdown metric display */}
                <div className="mt-6 py-6 border-y border-dashed border-natural-border flex flex-col items-center justify-center">
                  {patient.status === 'waiting' && myStats ? (
                    <>
                      <div className="text-[10px] font-bold tracking-widest uppercase text-natural-muted flex items-center gap-1.5 mb-1 bg-[#E5E5E1] px-3 py-1 rounded-full">
                        <Clock className="w-3 h-3 text-natural-primary" />
                        <span>ESTIMATED WAITING TIME</span>
                      </div>
                      
                      <div className="flex items-baseline justify-center gap-1 mt-1">
                        <span className="text-6xl font-black text-[#2D302E] font-mono tracking-tight">
                          {myStats.waitTime}
                        </span>
                        <span className="text-xl font-bold text-natural-muted tracking-wide font-mono">MINS</span>
                      </div>

                      {/* Line Progress Ring / Indicator */}
                      <div className="mt-5 text-center bg-[#E8F0E5] hover:bg-[#D6D6D1] transition-colors px-4 py-2.5 rounded-2xl border border-natural-primary/20 flex items-center justify-center gap-2">
                        <Users className="w-4 h-4 text-natural-primary" />
                        <span className="text-xs font-bold text-natural-primary">
                          {myStats.position === 1 ? 'Next on Queue' : `${myStats.position} Active Steps Ahead`}
                        </span>
                      </div>
                    </>
                  ) : patient.status === 'called' ? (
                    <div className="text-center py-4 space-y-3">
                      <div className="inline-flex p-3 bg-natural-primary-light text-natural-primary rounded-full animate-bounce">
                        <Activity className="w-8 h-8" />
                      </div>
                      <div>
                        <h3 className="text-xl font-extrabold text-[#4A6741] tracking-tight">IT'S YOUR TURN!</h3>
                        <p className="text-sm text-natural-muted mt-1 max-w-xs mx-auto">
                          Please enter <strong className="text-natural-primary">{clinicConfig.roomNumber}</strong> now for your consultation with <strong className="text-[#2D302E]">{clinicConfig.doctorName}</strong>.
                        </p>
                      </div>
                    </div>
                  ) : patient.status === 'completed' ? (
                    <div className="text-center py-4 space-y-2">
                      <div className="inline-flex p-3 bg-natural-primary-light text-natural-primary rounded-full">
                        <CheckCircle className="w-8 h-8" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-natural-primary">Consultation Finished</h3>
                        <p className="text-xs text-natural-muted mt-0.5">Thank you for visiting! Safe travels home.</p>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-4 space-y-2">
                      <div className="inline-flex p-3 bg-rose-50/60 text-rose-600 rounded-full border border-rose-200">
                        <AlertCircle className="w-8 h-8" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-rose-500">Missed Call Announcement</h3>
                        <p className="text-xs text-[#8A8D8A] max-w-xs">
                          You were called but weren't present. Please report to the receptionist counter immediately to restore your spot.
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Sub info about current room */}
                <div className="mt-5 space-y-3 text-sm">
                  <div className="flex items-center justify-between text-xs font-medium text-natural-text bg-[#F5F5F0]/60 px-3 py-2 rounded-xl border border-natural-border">
                    <span className="text-natural-muted uppercase tracking-wide">Doctor</span>
                    <span className="text-natural-dark font-bold">{clinicConfig.doctorName}</span>
                  </div>

                  <div className="flex items-center justify-between text-xs font-medium text-natural-text bg-[#F5F5F0]/60 px-3 py-2 rounded-xl border border-natural-border">
                    <span className="text-natural-muted uppercase tracking-wide">Cabin</span>
                    <span className="text-natural-dark font-bold">{clinicConfig.roomNumber}</span>
                  </div>

                  <div className="flex items-center justify-between text-xs font-medium text-natural-text bg-[#F5F5F0]/60 px-3 py-2 rounded-xl border border-natural-border">
                    <span className="text-natural-muted uppercase tracking-wide">Current Turn inside Room</span>
                    <span className="text-natural-primary font-extrabold font-mono text-sm leading-none">
                      {activePatient ? `Token #${activePatient.tokenNumber}` : 'Empty / Break'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Smart patient advisory card */}
            {patient.status === 'waiting' && myStats && (
              <div className="bg-gradient-to-br from-natural-primary to-[#5b7a51] text-white rounded-[32px] p-5 shadow-sm space-y-3 relative overflow-hidden">
                <div className="absolute right-0 bottom-0 opacity-10 pointer-events-none">
                  <Flame className="w-32 h-32" />
                </div>

                <h4 className="font-extrabold text-sm flex items-center gap-1">
                  <Sparkles className="w-4 h-4 text-natural-accent fill-natural-accent" />
                  <span>WaitWise Patient Advisory Passport</span>
                </h4>
                
                <p className="text-xs text-slate-100 leading-relaxed font-semibold">
                  {myStats.waitTime > 15 ? (
                    "🎉 You have plenty of time! Feel free to walk outside, visit the tea shop, or run local errands. This dashboard updates live minute-by-minute without refreshing, so you'll know exactly when to get back."
                  ) : (
                    "⚠️ Your turn is approaching relatively soon. We suggest staying within our vicinity or air-conditioned seating arena. Please hold prompt readiness!"
                  )}
                </p>

                <div className="pt-2 flex items-center gap-3 text-[10px] text-white/80 border-t border-white/20">
                  <div className="flex items-center gap-1">
                    <Clock className="w-3 h-3 text-natural-accent" />
                    <span>Avg Consult: {stats.averageMinutesPerPatient}m</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Users className="w-3 h-3 text-natural-accent" />
                    <span>In Lobby: {stats.totalWaiting} patients</span>
                  </div>
                </div>
              </div>
            )}

            {/* Clinic map / address */}
            <div className="bg-white p-4 rounded-[32px] border border-natural-border shadow-sm flex items-start gap-3">
              <div className="p-2 bg-natural-input text-natural-primary rounded-xl">
                <MapPin className="w-5 h-5 text-natural-primary" />
              </div>
              <div className="space-y-0.5">
                <h5 className="font-bold text-sm text-natural-dark">{clinicConfig.name}</h5>
                <p className="text-xs text-natural-muted font-medium">Main Market, Near Police Chowki, Karol Bagh, Delhi</p>
                <p className="text-[10px] text-natural-primary font-bold mt-1">📞 +91 11 4321 0987</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
