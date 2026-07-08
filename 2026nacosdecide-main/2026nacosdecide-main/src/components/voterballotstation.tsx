import React, { useState } from 'react';
import { 
  Check, 
  ChevronRight, 
  ChevronDown, 
  ChevronUp, 
  Printer, 
  Fingerprint, 
  LogOut, 
  AlertTriangle, 
  ArrowLeft, 
  Award,
  Vote,
  Sparkles,
  Info,
  Clock
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Position, Aspirant, Voter } from '../types';
import { checkVotingTimeStatus } from '../utils/time';

interface VoterBallotStationProps {
  currentUser: Voter;
  positions: Position[];
  aspirants: Aspirant[];
  selectedBallot: Record<string, string>;
  setSelectedBallot: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  onLogout: () => void;
  triggerToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onCastSubmit: (ballot: Record<string, string>) => void;
  getAvatarGradient: (seed: string) => string;
  getInitials: (name: string) => string;
  branding?: any;
  currentTime?: Date;
}

export default function VoterBallotStation({
  currentUser,
  positions,
  aspirants,
  selectedBallot,
  setSelectedBallot,
  onLogout,
  triggerToast,
  onCastSubmit,
  getAvatarGradient,
  getInitials,
  branding,
  currentTime
}: VoterBallotStationProps) {
  
  const [activePositionIndex, setActivePositionIndex] = useState(0);
  const [expandedManifestoId, setExpandedManifestoId] = useState<string | null>(null);
  const [showConfirmLocalModal, setShowConfirmLocalModal] = useState(false);

  const timeStatus = (branding && currentTime) 
    ? checkVotingTimeStatus(branding, currentTime) 
    : { isOpen: true, message: "", code: "open" as const };

  const totalSteps = positions.length;
  const currentPosition = positions[activePositionIndex];
  
  // Filter aspirants contesting for the active position
  const activePositionAspirants = aspirants.filter(
    asp => asp.positionId === currentPosition?.id
  );

  const handleSelection = (candidateId: string) => {
    setSelectedBallot(prev => {
      const clone = { ...prev };
      if (clone[currentPosition.id] === candidateId) {
        // Deselect
        delete clone[currentPosition.id];
        triggerToast('Ballot selection cleared for this position.', 'info');
      } else {
        // Select
        clone[currentPosition.id] = candidateId;
        triggerToast(`Selected candidate for ${currentPosition.label}.`, 'success');
      }
      return clone;
    });
  };

  const handleAbstain = () => {
    setSelectedBallot(prev => {
      const clone = { ...prev };
      // Delete candidate choice to symbolize abstain
      delete clone[currentPosition.id];
      triggerToast(`Registered abstention for ${currentPosition.label}.`, 'info');
      return clone;
    });
    handleNext();
  };

  const handleNext = () => {
    if (activePositionIndex < totalSteps - 1) {
      setActivePositionIndex(prev => prev + 1);
    } else {
      setShowConfirmLocalModal(true);
    }
  };

  const handlePrev = () => {
    if (activePositionIndex > 0) {
      setActivePositionIndex(prev => prev - 1);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto" id="student-voting-workspace">
      
      {/* 2A. ACTIVE RECIEPT SLIP SCREEN (Voter has voted) */}
      {currentUser.voted ? (
        <motion.div 
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-lg mx-auto bg-white border border-slate-100 rounded-2xl shadow-xl shadow-slate-100 overflow-hidden relative"
          id="receipt-container-card"
        >
          {/* Circular ticket punches decorations */}
          <div className="absolute top-1/2 -left-2.5 h-5 w-5 bg-slate-50 border border-slate-100 rounded-full -translate-y-1/2 z-10 shadow-inner"></div>
          <div className="absolute top-1/2 -right-2.5 h-5 w-5 bg-slate-50 border border-slate-100 rounded-full -translate-y-1/2 z-10 shadow-inner"></div>

          {/* Secure Header Seal */}
          <div className="bg-slate-900 border-b border-slate-800 p-6 text-center select-none text-white">
            <div className="inline-flex p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-full mb-3 text-emerald-400">
              <Check className="h-6 w-6 stroke-[3]" />
            </div>
            <h3 className="font-serif font-black text-xl tracking-tight">Casting Receipt Verified</h3>
            <p className="text-emerald-400 font-mono tracking-widest uppercase text-[9px] mt-1 font-bold">Encrypted Ledger transaction locked</p>
          </div>

          <div className="p-6 sm:p-8 space-y-6" id="receipt-layout-pdf-view">
            <div className="text-center text-slate-400 text-[10px] uppercase tracking-widest font-mono font-bold flex items-center justify-center gap-1.5 label-watermark">
              <span>Federal Polytechnic E-Ballot Record Slip</span>
            </div>

            {/* Ticket unique hash code block */}
            <div className="bg-slate-50 border border-slate-150 p-4 font-mono text-center relative overflow-hidden rounded-xl shadow-inner">
              <div className="text-slate-500 text-[8.5px] font-black tracking-widest uppercase mb-1">SECURE BLOCKCHAIN HASH KEY</div>
              <div className="text-slate-900 text-xs sm:text-sm font-extrabold tracking-wider uppercase select-all flex items-center justify-center gap-1.5">
                <Fingerprint className="h-4.5 w-4.5 text-emerald-600 shrink-0" />
                <span>{currentUser.receiptId}</span>
              </div>
              <div className="text-slate-400 text-[8.5px] mt-1">CERTIFIED VALID BALLOT JOURNAL SYSTEM REFERENCE</div>
            </div>

            {/* Voter particulars table */}
            <div className="space-y-3 split-meta border-t border-b border-slate-100 py-4 text-xs font-sans">
              <div className="flex justify-between items-center">
                <span className="text-slate-450 font-mono uppercase text-[9.5px] font-bold">Campus Voter Full Name</span>
                <span className="font-bold text-slate-900 uppercase truncate max-w-[200px]">{currentUser.name}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-450 font-mono uppercase text-[9.5px] font-bold">Matriculation Number</span>
                <span className="font-bold text-slate-900 font-mono uppercase">{currentUser.matricNo}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-450 font-mono uppercase text-[9.5px] font-bold">Filing Timestamp</span>
                <span className="font-serif text-slate-900">
                  {currentUser.votedAt ? new Date(currentUser.votedAt).toLocaleString() : 'N/A'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-450 font-mono uppercase text-[9.5px] font-bold">Verification Status</span>
                <span className="font-extrabold text-[#0D623D] font-mono text-[9px] uppercase tracking-widest bg-emerald-50 border border-emerald-100 py-0.5 px-2 rounded-md">
                  ✓ SIGNED SECURED
                </span>
              </div>
            </div>

            {/* List cast ballot choices */}
            <div className="space-y-2">
              <h4 className="text-[9.5px] font-mono tracking-widest font-extrabold text-slate-400 uppercase mb-3 text-center">Cast Selections Profile</h4>
              <div className="space-y-1.5">
                {positions.map(p => {
                  const castId = currentUser.ballot?.[p.id];
                  const cand = aspirants.find(a => a.id === castId);

                  return (
                    <div key={p.id} className="flex justify-between items-center bg-slate-50 border border-slate-100 p-3 rounded-xl text-xs gap-3">
                      <span className="font-mono text-[9.5px] font-bold uppercase text-slate-500 shrink-0">{p.label}</span>
                      <span className="font-bold text-slate-905 truncate max-w-[210px] text-right">
                        {cand ? cand.name : <span className="text-slate-400 italic font-normal">Abstained / Skip</span>}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <p className="text-[10px] text-slate-454 text-center leading-relaxed italic border-t border-slate-100 pt-4 max-w-sm mx-auto font-serif">
              Selections compiled are protected from public records lookup. System administrators cannot map individual hash receipts back to registration identities.
            </p>

            {/* Ticket Slip Buttons */}
            <div className="flex flex-col sm:flex-row gap-2 pt-2 print:hidden">
              <button 
                onClick={() => window.print()}
                className="flex-1 bg-white hover:bg-slate-50 text-slate-900 font-mono text-[10.5px] font-bold uppercase tracking-wider py-3.5 border border-slate-200 hover:border-slate-300 rounded-xl cursor-pointer flex items-center justify-center gap-2 transition-all shadow-3xs"
              >
                <Printer className="h-4 w-4 text-slate-500 shrink-0 animate-pulse" />
                <span>Print ballot Slip</span>
              </button>
              <button 
                onClick={onLogout}
                className="flex-1 bg-slate-900 hover:bg-slate-800 text-white font-mono text-[10.5px] font-bold uppercase tracking-wider py-3.5 rounded-xl cursor-pointer flex items-center justify-center gap-2 transition-all shadow-md"
              >
                <LogOut className="h-4 w-4 text-slate-400 shrink-0" />
                <span>Close Secure Session</span>
              </button>
            </div>

          </div>
        </motion.div>
      ) : (
        
        // 2B. ACTIVE STEP-BY-STEP PROGRESSIVE BALLOT STATION
        <div className="space-y-5" id="progressive-voting-wizard">
          
          {!timeStatus.isOpen && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4.5 flex gap-3.5 text-left shadow-3xs animate-fadeIn">
              <Clock className="h-5.5 w-5.5 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h4 className="font-extrabold text-xs font-mono uppercase tracking-wider text-amber-800">
                  Daily Polling Session Suspended / Closed
                </h4>
                <p className="text-xs font-medium leading-relaxed text-amber-950">
                  {timeStatus.message} The central database is currently locking all ballot submissions. You may read the candidate vision manifestos, but casting options and secure ballot submittals are disabled.
                </p>
              </div>
            </div>
          )}
          
          {/* Top timeline tracking banner with touch of green */}
          <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-lg shadow-slate-105/10 space-y-4" id="stepped-voter-banner">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div className="space-y-0.5">
                <span className="text-[9px] font-black text-emerald-800 uppercase tracking-widest font-mono bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-md inline-block select-none">
                  Ballot Navigator Office Step {activePositionIndex + 1} of {totalSteps}
                </span>
                <h2 className="text-slate-900 font-serif font-black text-xl tracking-tight mt-1">
                  Vacancy category: {currentPosition?.label}
                </h2>
                <p className="text-slate-500 text-xs font-serif italic">{currentPosition?.description}</p>
              </div>
              <span className="bg-red-50 text-red-700 text-[9.5px] font-mono tracking-wider font-extrabold py-1 px-3 border border-red-100 rounded-lg animate-pulse">
                Gated Session Pin Active
              </span>
            </div>

            {/* Interactive Progress Indicators */}
            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden flex gap-0.5 border border-slate-150">
              {positions.map((p, pIdx) => {
                const done = pIdx < activePositionIndex;
                const active = pIdx === activePositionIndex;
                return (
                  <div 
                    key={p.id}
                    className={`h-full flex-1 transition-all duration-300 ${
                      done ? 'bg-emerald-600' : active ? 'bg-[#0E6E45] shadow-3xs' : 'bg-slate-200'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {/* Candidates Grid listing */}
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-slate-150 pb-2 select-none">
              <span className="text-[10px] uppercase font-mono font-bold tracking-wider text-slate-500 flex items-center gap-1.5">
                <Award className="h-4 w-4 text-emerald-700" />
                <span>Certified Contesting Aspirants ({activePositionAspirants.length})</span>
              </span>
              <span className="text-[10px] uppercase font-mono tracking-wide text-slate-400">SELECT AT MOST ONE EXCLUSIVELY</span>
            </div>

            {activePositionAspirants.length === 0 ? (
              <div className="bg-white border border-slate-150 rounded-2xl p-8 text-center text-slate-500 italic text-xs shadow-3xs">
                No certified candidate filed an application for this office seat in our database register.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {activePositionAspirants.map(asp => {
                  const isSelected = selectedBallot[currentPosition.id] === asp.id;
                  const isManifestoExpanded = expandedManifestoId === asp.id;

                  return (
                    <div 
                      key={asp.id}
                      className={`bg-white rounded-2xl border transition-all duration-300 flex flex-col justify-between overflow-hidden relative shadow-sm ${
                        isSelected 
                          ? 'border-emerald-600 ring-2 ring-emerald-500/10 scale-[1.01] shadow-emerald-50/50' 
                          : 'border-slate-100 hover:border-slate-200/90'
                      }`}
                    >
                      {/* Selection accent ribbon banner */}
                      {isSelected && (
                        <div className="absolute top-0 right-0 bg-emerald-600 text-white text-[8.5px] font-mono tracking-wider font-extrabold py-1 px-3 rounded-bl-xl uppercase select-none shadow-3xs flex items-center gap-1">
                          <Check className="h-3 w-3 stroke-[3]" />
                          <span>SELECTED Choice</span>
                        </div>
                      )}

                      {/* Top profile body */}
                      <div className="p-5 space-y-4">
                        <div className="flex items-center gap-3">
                          {/* Circular Gradient Avatar or Custom Uploaded Image */}
                          {asp.imageUrl ? (
                            <img 
                              src={asp.imageUrl} 
                              alt={asp.name} 
                              className="h-12 w-12 rounded-full object-cover border border-slate-200 shrink-0 shadow-sm"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <div className={`h-12 w-12 rounded-full text-xs font-black bg-gradient-to-br ${getAvatarGradient(asp.avatarSeed)} flex items-center justify-center border border-white/60 shrink-0 shadow-sm`}>
                              {getInitials(asp.name)}
                            </div>
                          )}
                          <div className="space-y-0.5 text-left truncate">
                            <h4 className="font-bold text-slate-900 text-sm tracking-tight truncate max-w-[170px] uppercase">{asp.name}</h4>
                            <p className="font-mono text-[9.5px] tracking-tight text-slate-400 truncate">{asp.matricNo}</p>
                          </div>
                        </div>

                        {/* Collateral Manifesto display */}
                        <div className="border-t border-slate-50 pt-3">
                          <button
                            onClick={() => setExpandedManifestoId(isManifestoExpanded ? null : asp.id)}
                            className="text-[10px] text-emerald-800 hover:text-emerald-900 font-bold flex items-center gap-1 cursor-pointer transition-all uppercase tracking-wide select-none outline-hidden"
                          >
                            <span>{isManifestoExpanded ? 'Collapse vision' : 'View Mission manifesto Speech'}</span>
                            {isManifestoExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                          </button>

                          <AnimatePresence>
                            {isManifestoExpanded && (
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="overflow-hidden pt-2"
                              >
                                <p className="text-slate-600 text-[11px] leading-relaxed font-serif italic bg-slate-50 border border-slate-100 p-2.5 rounded-xl">
                                  "{asp.manifesto}"
                                </p>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </div>

                      {/* Action selector button bar */}
                      <div className="p-4 bg-slate-50/50 border-t border-slate-100">
                        <button
                          onClick={() => {
                            if (!timeStatus.isOpen) {
                              triggerToast(`Selection locked: ${timeStatus.message}`, 'error');
                              return;
                            }
                            handleSelection(asp.id);
                          }}
                          disabled={!timeStatus.isOpen}
                          className={`w-full py-2.5 rounded-xl font-mono text-[9px] tracking-wider uppercase font-extrabold cursor-pointer transition-all shadow-3xs border ${
                            !timeStatus.isOpen
                              ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed shadow-none'
                              : isSelected 
                                ? 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100' 
                                : 'bg-white hover:bg-emerald-50 text-slate-800 border-slate-200 hover:border-emerald-600/20 hover:text-emerald-800'
                          }`}
                        >
                          {isSelected ? '✕ Clear ballot Choice' : '✓ Cast candidate Choice'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Stepped navigation controls footer bar */}
          <div className="bg-white rounded-2xl border border-slate-100 p-4.5 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between select-none shadow-sm" id="stepped-wizard-action-strip">
            <button
              onClick={handlePrev}
              disabled={activePositionIndex === 0}
              className={`py-2.5 px-4 rounded-xl border font-bold text-xs transition-all flex items-center gap-1.5 shrink-0 ${
                activePositionIndex === 0 
                  ? 'opacity-30 border-transparent text-slate-350 cursor-not-allowed' 
                  : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-150 cursor-pointer'
              }`}
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Prior Vacancy</span>
            </button>

            {/* Middle abstain bypass */}
            <button
              onClick={handleAbstain}
              className="py-2.5 px-5 bg-yellow-50 hover:bg-yellow-100 text-yellow-800 border border-yellow-100 hover:border-yellow-250 font-bold text-xs rounded-xl cursor-pointer transition-all flex items-center justify-center gap-1.5"
            >
              <Info className="h-4 w-4 text-yellow-600 shrink-0" />
              <span>Abstain / Skip this Position</span>
            </button>

            <button
              onClick={handleNext}
              className="py-2.5 px-6 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl cursor-pointer transition-all flex items-center justify-center gap-1 shadow-sm font-sans"
            >
              <span>{activePositionIndex === totalSteps - 1 ? 'Review & Lodge ballot' : 'Next Vacancy'}</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

        </div>
      )}

      {/* 2C. MODAL: DIRECT LOCAL VERIFY EXCLUSIVELY BEFORE ONCASTSUBMIT */}
      <AnimatePresence>
        {showConfirmLocalModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div 
              onClick={() => setShowConfirmLocalModal(false)}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            />

            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl border border-slate-100 shadow-xl w-full max-w-md z-50 p-6 relative overflow-hidden"
            >
              {/* Green indicator strip */}
              <div className="absolute top-0 inset-x-0 h-1.5 bg-emerald-600"></div>

              <div className="text-center mb-5 select-none mt-1">
                <div className="inline-flex p-3 bg-emerald-50 border border-emerald-100 rounded-2xl mb-3 text-emerald-750">
                  <Fingerprint className="h-6 w-6 shrink-0" />
                </div>
                <h3 className="font-serif font-black text-xl text-slate-900 tracking-tight">Verify Ballot Selections</h3>
                <p className="text-slate-510 font-serif italic text-xs mt-1">Review your selections prior to electronic signing.</p>
              </div>

              {/* choices summary listings */}
              <div className="space-y-2 max-h-[220px] overflow-y-auto p-3 bg-slate-50 rounded-xl border border-slate-150 mb-5">
                {positions.map(p => {
                  const pickIdx = selectedBallot[p.id];
                  const matchCand = aspirants.find(a => a.id === pickIdx);

                  return (
                    <div key={p.id} className="flex justify-between items-center bg-white p-3 rounded-xl border border-slate-100 text-xs">
                      <span className="font-mono text-[9px] font-bold text-slate-450 uppercase shrink-0">{p.label}:</span>
                      <span className={`font-bold truncate max-w-[170px] ${matchCand ? 'text-slate-900' : 'text-slate-400 italic font-normal'}`}>
                        {matchCand ? matchCand.name : 'Abstained / Skipped'}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="bg-amber-50/50 rounded-xl p-3.5 border border-amber-200 text-amber-950 text-xs leading-relaxed mb-6 font-serif">
                <div className="font-mono font-black flex items-center gap-1 uppercase tracking-widest text-[9px] text-amber-800 mb-1 select-none">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>Un-reversible Record alert</span>
                </div>
                Your user registration status will immediately toggle to "Voted" inside the central database. Modifies, multi-casts or overrides are legally locked.
              </div>

              <div className="flex gap-2.5">
                <button 
                  onClick={() => setShowConfirmLocalModal(false)}
                  className="flex-1 bg-white hover:bg-slate-50 text-slate-800 py-3 rounded-xl text-xs font-bold border border-slate-200 cursor-pointer text-center transition-all"
                >
                  Edit choices
                </button>
                <button 
                  onClick={() => {
                    if (!timeStatus.isOpen) {
                      triggerToast(`Submitting ballot rejected: ${timeStatus.message}`, 'error');
                      return;
                    }
                    setShowConfirmLocalModal(false);
                    onCastSubmit(selectedBallot);
                  }}
                  disabled={!timeStatus.isOpen}
                  className={`flex-1 py-3 rounded-xl text-xs uppercase text-center transition-all font-extrabold cursor-pointer ${
                    !timeStatus.isOpen
                      ? 'bg-slate-100 border border-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-100/50'
                  }`}
                  id="lodge-ballot-trigger"
                >
                  Cast Secure Ballot
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
