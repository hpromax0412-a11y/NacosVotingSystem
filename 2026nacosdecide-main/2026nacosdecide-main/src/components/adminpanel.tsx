import React, { useState, useMemo } from 'react';
import { 
  Users, 
  UserCheck, 
  Shield, 
  Award, 
  Search, 
  PlusCircle, 
  UserPlus, 
  Trash2, 
  RotateCcw,
  Settings, 
  Download, 
  Printer, 
  LayoutDashboard, 
  AlertTriangle, 
  CheckCircle2, 
  Paintbrush,
  Upload,
  X,
  Copy,
  Database,
  RefreshCw,
  Clock
} from 'lucide-react';
import { Position, Aspirant, Voter } from '../types';
import { checkVotingTimeStatus } from '../utils/time';

interface AdminPanelProps {
  positions: Position[];
  setPositions: React.Dispatch<React.SetStateAction<Position[]>>;
  aspirants: Aspirant[];
  setAspirants: React.Dispatch<React.SetStateAction<Aspirant[]>>;
  voters: Voter[];
  setVoters: React.Dispatch<React.SetStateAction<Voter[]>>;
  onLogout: () => void;
  triggerToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onWipe: () => void;
  onOpenBranding: () => void;
  getAvatarGradient: (seed: string) => string;
  getInitials: (name: string) => string;
  branding: any;
  onUpdateBranding?: (config: any) => Promise<void>;
  onImportData: (jsonString: string) => boolean;
  getExportData: () => string;
}

export default function AdminPanel({
  positions,
  setPositions,
  aspirants,
  setAspirants,
  voters,
  setVoters,
  onLogout,
  triggerToast,
  onWipe,
  onOpenBranding,
  getAvatarGradient,
  getInitials,
  branding,
  onUpdateBranding,
  onImportData,
  getExportData
}: AdminPanelProps) {
  // Navigation
  const [adminActiveTab, setAdminActiveTab] = useState<'stats' | 'voters' | 'aspirants' | 'onboard_voters' | 'onboard_aspirants' | 'settings'>('stats');
  
  // Search state
  const [voterSearch, setVoterSearch] = useState('');
  const [aspirantSearch, setAspirantSearch] = useState('');

  // Register voter state
  const [vName, setVName] = useState('');
  const [vMatric, setVMatric] = useState('');
  const [vPass, setVPass] = useState('password123');
  const [bulkCsv, setBulkCsv] = useState('');

  // Nominate aspirant state
  const [aName, setAName] = useState('');
  const [aMatric, setAMatric] = useState('');
  const [aPosId, setAPosId] = useState(positions[0]?.id || 'pres');
  const [aManifesto, setAManifesto] = useState('');
  const [aAvatar, setAAvatar] = useState('indigo');
  const [aUploadedImage, setAUploadedImage] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  // Create position / office state
  const [pLabel, setPLabel] = useState('');
  const [pDescription, setPDescription] = useState('');

  // Database backup / mobile sync states
  const [syncCodeInput, setSyncCodeInput] = useState('');
  const [syncDragActive, setSyncDragActive] = useState(false);

  // Winner Certificate state
  const [selectedCertificateWinner, setSelectedCertificateWinner] = useState<{ contestant: Aspirant, position: Position } | null>(null);

  // Voting Time window Admin States
  const [adminTimeEnabled, setAdminTimeEnabled] = useState(branding.timeRestrictionEnabled || false);
  const [adminStartTime, setAdminStartTime] = useState(branding.votingStartTime || '11:00');
  const [adminEndTime, setAdminEndTime] = useState(branding.votingEndTime || '13:00');

  // Keep admin time state in sync with Firestore live changes
  React.useEffect(() => {
    setAdminTimeEnabled(branding.timeRestrictionEnabled || false);
    setAdminStartTime(branding.votingStartTime || '11:00');
    setAdminEndTime(branding.votingEndTime || '13:00');
  }, [branding.timeRestrictionEnabled, branding.votingStartTime, branding.votingEndTime]);

  // Dynamic Poll Math
  const pollCalculations = useMemo(() => {
    const scores: Record<string, number> = {};
    const votesPolledPerCategory: Record<string, number> = {};
    let castsSum = 0;

    aspirants.forEach(a => { scores[a.id] = 0; });
    positions.forEach(p => { votesPolledPerCategory[p.id] = 0; });

    voters.forEach(v => {
      if (v.voted) {
        castsSum++;
        if (v.ballot) {
          Object.entries(v.ballot).forEach(([posKey, val]) => {
            const candidateVal = val as string;
            if (scores[candidateVal] !== undefined) {
              scores[candidateVal]++;
            }
            if (votesPolledPerCategory[posKey] !== undefined) {
              votesPolledPerCategory[posKey]++;
            }
          });
        }
      }
    });

    return { scores, votesPolledPerCategory, castsSum };
  }, [voters, aspirants, positions]);

  const electoralLeaders = useMemo(() => {
    const leadersMap: Record<string, { id: string; sum: number }> = {};
    
    positions.forEach(p => {
      const candidates = aspirants.filter(asp => asp.positionId === p.id);
      let highestQty = -1;
      let leadingCandidateId = '';

      candidates.forEach(c => {
        const currentScore = pollCalculations.scores[c.id] || 0;
        if (currentScore > highestQty) {
          highestQty = currentScore;
          leadingCandidateId = c.id;
        }
      });

      if (leadingCandidateId && highestQty > 0) {
        leadersMap[p.id] = { id: leadingCandidateId, sum: highestQty };
      }
    });

    return leadersMap;
  }, [positions, aspirants, pollCalculations]);

  // ONBOARDS voter
  const handleOnboardSingleVoter = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = vName.trim();
    const cleanMatric = vMatric.trim().toUpperCase();
    const cleanPass = vPass.trim();

    if (!cleanName || !cleanMatric || !cleanPass) {
      triggerToast('Please complete all form inputs properly.', 'error');
      return;
    }

    if (voters.some(v => v.matricNo.toUpperCase() === cleanMatric)) {
      triggerToast('Matriculation code already exists in registration roster.', 'error');
      return;
    }

    const newcomer: Voter = {
      name: cleanName,
      matricNo: cleanMatric,
      passwordHash: cleanPass,
      voted: false
    };

    setVoters(prev => [newcomer, ...prev]);
    setVName('');
    setVMatric('');
    setVPass('password123');
    triggerToast(`Student credential created: ${cleanName}`, 'success');
  };

  const handleLoadCsvTemplate = () => {
    setBulkCsv(
      `Oluyemi Joshua,FED/CS/2026/0122,pass9921\nNgozi Okafor,FED/CS/2026/0299,pass8824\nMusa Bello,FED/CS/2026/0333,pass1122\nChukwudi Onuorah,FED/CS/2026/0451,pass4512\nOlawale Tosin,FED/CS/2026/0591,pass5911`
    );
    triggerToast('Roster seed template loaded.', 'info');
  };

  const handleParseBulkCsv = () => {
    if (!bulkCsv.trim()) {
      triggerToast('Import script is currently empty.', 'error');
      return;
    }

    const items = bulkCsv.split('\n');
    let successfulEnrolls = 0;
    let skipDuplicates = 0;
    const trackingList = [...voters];

    items.forEach(row => {
      const cells = row.split(',');
      if (cells.length >= 2) {
        const nm = cells[0]?.trim();
        const mt = cells[1]?.trim().toUpperCase();
        const ps = (cells[2] || 'password123').trim();

        if (nm && mt) {
          if (trackingList.some(v => v.matricNo.toUpperCase() === mt)) {
            skipDuplicates++;
          } else {
            trackingList.push({
              name: nm,
              matricNo: mt,
              passwordHash: ps,
              voted: false
            });
            successfulEnrolls++;
          }
        }
      }
    });

    if (successfulEnrolls > 0) {
      setVoters(trackingList);
      triggerToast(`Batch parser complete. Certified ${successfulEnrolls} voter profiles.`, 'success');
      setBulkCsv('');
    } else {
      triggerToast('No unique records parsed. Check row commas layout.', 'error');
    }
  };

  // CREATE Position / Office Seat
  const handleCreatePosition = (e: React.FormEvent) => {
    e.preventDefault();
    const labelClean = pLabel.trim();
    const descClean = pDescription.trim();

    if (!labelClean) {
      triggerToast('Please provide a title for the new office.', 'error');
      return;
    }

    const id = `pos_${Date.now()}`;
    const newPos: Position = {
      id,
      label: labelClean,
      description: descClean || 'To assist in representative services and executive student affairs.'
    };

    setPositions(prev => [...prev, newPos]);
    setPLabel('');
    setPDescription('');
    triggerToast(`New electoral office added: ${labelClean}`, 'success');
    if (!aPosId) {
      setAPosId(id);
    }
  };

  // Drag and Drop & File Upload handling
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const processFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      triggerToast('Please upload an image file (PNG, JPG, JPEG).', 'error');
      return;
    }
    
    if (file.size > 2 * 1024 * 1024) {
      triggerToast('Image is too large. Maximum size is 2MB.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setAUploadedImage(reader.result as string);
      triggerToast('Portrait picture processed successfully!', 'success');
    };
    reader.readAsDataURL(file);
  };

  // NOMINATES aspirant
  const handleNominateAspirant = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanN = aName.trim();
    const cleanM = aMatric.trim().toUpperCase();
    const cleanVision = aManifesto.trim();

    if (!cleanN || !cleanM || !cleanVision) {
      triggerToast('Please write out all nomination parameters.', 'error');
      return;
    }

    if (aspirants.some(asp => asp.matricNo.toUpperCase() === cleanM)) {
      triggerToast('Nominee already certified under contestant registry.', 'error');
      return;
    }

    const candidateProfile: Aspirant = {
      id: `asp_${Date.now()}`,
      name: cleanN,
      matricNo: cleanM,
      positionId: aPosId,
      manifesto: cleanVision,
      avatarSeed: aAvatar,
      imageUrl: aUploadedImage || undefined
    };

    setAspirants(prev => [...prev, candidateProfile]);
    setAName('');
    setAMatric('');
    setAManifesto('');
    setAUploadedImage(null);
    triggerToast(`Contestant nomination authenticated: ${cleanN}`, 'success');
  };

  const handleDisenrollVoter = (matricCode: string) => {
    setVoters(prev => prev.filter(v => v.matricNo !== matricCode));
    triggerToast(`De-enrolled: ${matricCode}`, 'info');
  };

  const handleResetVoterVote = (matricCode: string) => {
    setVoters(prev => prev.map(v => {
      if (v.matricNo === matricCode) {
        return {
          ...v,
          voted: false,
          votedAt: undefined,
          receiptId: undefined,
          ballot: undefined
        };
      }
      return v;
    }));
    triggerToast(`E-Ballot reset successfully for ${matricCode}.`, 'success');
  };

  const handleDisqualifyAspirant = (aspId: string, label: string) => {
    setAspirants(prev => prev.filter(asp => asp.id !== aspId));
    
    const cleansedList = voters.map(v => {
      if (v.ballot) {
        const cloneB = { ...v.ballot };
        Object.keys(cloneB).forEach(officeKey => {
          if (cloneB[officeKey] === aspId) {
            delete cloneB[officeKey];
          }
        });
        return { ...v, ballot: cloneB };
      }
      return v;
    });

    setVoters(cleansedList);
    triggerToast(`Disqualified: ${label}. Cleared selections.`, 'info');
  };

  // EXPORT CSV
  const handleExportCSV = () => {
    let payload = 'INEC STUDENT ASSOCIATION ONLINE ELECTIONS REPORT\n';
    payload += `Audit Timestamp,${new Date().toISOString()}\n`;
    payload += `Registered Campus Voters,${voters.length}\n`;
    payload += `Total Ballots Cast,${pollCalculations.castsSum}\n\n`;

    positions.forEach(p => {
      payload += `POSITION,${p.label.toUpperCase()}\n`;
      payload += 'Candidate,Matric,Votes,Ratio\n';
      
      const posCandidates = aspirants.filter(asp => asp.positionId === p.id);
      const denominator = pollCalculations.votesPolledPerCategory[p.id] || 0;

      posCandidates.forEach(c => {
        const count = pollCalculations.scores[c.id] || 0;
        const percVal = denominator > 0 ? ((count / denominator) * 100).toFixed(1) : '0.0';
        payload += `"${c.name}","${c.matricNo}",${count},${percVal}%\n`;
      });
      payload += '\n';
    });

    const fileBlob = new Blob([payload], { type: 'text/csv;charset=utf-8;' });
    const localUrl = URL.createObjectURL(fileBlob);
    const triggerLink = document.createElement('a');
    triggerLink.setAttribute('href', localUrl);
    triggerLink.setAttribute('download', 'Campus_Voting_Tally_Audit.csv');
    document.body.appendChild(triggerLink);
    triggerLink.click();
    document.body.removeChild(triggerLink);

    triggerToast('Tally spreadsheet compiled & downloaded.', 'success');
  };

  // Search Filters
  const viewedVoters = useMemo(() => {
    const q = voterSearch.toLowerCase().trim();
    return voters.filter(v => 
      v.name.toLowerCase().includes(q) || 
      v.matricNo.toLowerCase().includes(q)
    );
  }, [voters, voterSearch]);

  const viewedAspirants = useMemo(() => {
    const q = aspirantSearch.toLowerCase().trim();
    return aspirants.filter(a => 
      a.name.toLowerCase().includes(q) || 
      a.matricNo.toLowerCase().includes(q) ||
      positions.find(p => p.id === a.positionId)?.label.toLowerCase().includes(q)
    );
  }, [aspirants, positions, aspirantSearch]);

  return (
    <div className="w-full space-y-6">
      
      {/* Admin header menu bar with stats / print controls */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-xs p-5 sm:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600 animate-pulse"></span>
            <h2 className="font-bold text-slate-900 text-lg tracking-tight">Electoral Committee Terminal</h2>
          </div>
          <p className="text-slate-500 text-xs mt-0.5">Live monitoring dashboard, credential parsing, and certified nominees overrides.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button 
            onClick={onOpenBranding}
            className="bg-emerald-50 hover:bg-emerald-100 text-emerald-800 py-2.5 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 border border-emerald-100"
          >
            <Paintbrush className="h-3.5 w-3.5 shrink-0" />
            <span>Customize Portal Branding</span>
          </button>
          <button 
            onClick={handleExportCSV}
            className="bg-white hover:bg-slate-55 border border-slate-200 text-slate-700 py-2.5 px-4 rounded-xl text-xs font-bold shadow-3xs cursor-pointer transition-all flex items-center gap-2"
          >
            <Download className="h-3.5 w-3.5 text-slate-500 shrink-0" />
            <span>Export CSV Results</span>
          </button>
          <button 
            onClick={() => window.print()}
            className="bg-slate-900 hover:bg-slate-800 text-white py-2.5 px-4 rounded-xl text-xs font-bold cursor-pointer transition-all flex items-center gap-2"
          >
            <Printer className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            <span>Print Ledger Audit Report</span>
          </button>
        </div>
      </div>

      {/* Navigation tabs */}
      <div className="flex border-b border-slate-200 pt-1 -mx-4 px-4 overflow-x-auto gap-2 text-slate-500 select-none no-scrollbar">
        {[
          { id: 'stats', label: 'Real-Time Polls Breakdown', icon: LayoutDashboard },
          { id: 'voters', label: 'Registered Campus Voters', icon: Users },
          { id: 'aspirants', label: 'Contesting Aspirants', icon: Award },
          { id: 'onboard_voters', label: 'Enroll Voters List', icon: UserPlus },
          { id: 'onboard_aspirants', label: 'Offices & Nominees', icon: PlusCircle },
          { id: 'settings', label: 'Elections Overrides', icon: Settings }
        ].map(tb => {
          const Icon = tb.icon;
          const isActive = adminActiveTab === tb.id;
          return (
            <button
              key={tb.id}
              onClick={() => setAdminActiveTab(tb.id as any)}
              className={`py-3 px-4 text-xs font-bold shrink-0 border-b-2 transition-all cursor-pointer flex items-center gap-2 opacity-90 ${
                isActive 
                  ? 'border-emerald-600 text-emerald-700 font-extrabold bg-emerald-50/10' 
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tb.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Real-time outcomes */}
      {adminActiveTab === 'stats' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs flex items-center gap-4">
              <div className="p-3 bg-slate-50 text-slate-600 rounded-xl">
                <Users className="h-6 w-6" />
              </div>
              <div>
                <div className="text-[9px] uppercase tracking-widest font-extrabold text-slate-400">Total Registered Electors</div>
                <div className="text-2xl font-bold text-slate-900 font-mono mt-0.5">{voters.length}</div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs flex items-center gap-4">
              <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
                <UserCheck className="h-6 w-6" />
              </div>
              <div>
                <div className="text-[9px] uppercase tracking-widest font-extrabold text-slate-400">Valid Ballots Transacted</div>
                <div className="text-2xl font-bold text-slate-900 font-mono mt-0.5">{pollCalculations.castsSum}</div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs flex items-center gap-4">
              <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
                <Shield className="h-6 w-6" />
              </div>
              <div>
                <div className="text-[9px] uppercase tracking-widest font-extrabold text-slate-400 font-sans">Attendance Turnout Ratio</div>
                <div className="text-2xl font-bold text-slate-900 font-mono mt-0.5">
                  {voters.length > 0 ? ((pollCalculations.castsSum / voters.length) * 100).toFixed(1) : '0.0'}%
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            {positions.map(p => {
              const posAspirants = aspirants.filter(asp => asp.positionId === p.id);
              const totalPosVotes = pollCalculations.votesPolledPerCategory[p.id] || 0;
              const leadingCandidateObj = electoralLeaders[p.id];

              return (
                <div key={p.id} className="bg-white rounded-2xl border border-slate-100 p-5 sm:p-6 shadow-xs space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-50 pb-3">
                    <div>
                      <h3 className="text-slate-900 font-serif font-bold text-sm sm:text-base flex items-center gap-2">
                        <Award className="h-4.5 w-4.5 text-emerald-600" />
                        <span>Tallies: {p.label} Office</span>
                      </h3>
                      <p className="text-slate-400 text-[11px] leading-relaxed mt-0.5">{p.description}</p>
                    </div>
                    <span className="bg-slate-50 text-slate-600 font-mono text-[10px] font-bold py-1 px-3 border border-slate-200 shrink-0 rounded-lg">
                      Total Category Polls: {totalPosVotes}
                    </span>
                  </div>

                  {posAspirants.length === 0 ? (
                    <div className="text-slate-400 text-xs italic text-center py-6 bg-slate-50 rounded-xl">
                      No certified contesting aspirants added under this position.
                    </div>
                  ) : (
                    <div className="space-y-3.5">
                      {posAspirants.map(asp => {
                        const score = pollCalculations.scores[asp.id] || 0;
                        const rawRatio = totalPosVotes > 0 ? (score / totalPosVotes) : 0;
                        const percentageValue = rawRatio * 100;
                        const isLeader = leadingCandidateObj?.id === asp.id;

                        return (
                          <div key={asp.id} className="p-3.5 rounded-xl border border-slate-100 bg-white shadow-3xs transition-all hover:bg-slate-50/50">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-3">
                                {asp.imageUrl ? (
                                  <img 
                                    src={asp.imageUrl} 
                                    alt={asp.name} 
                                    className="h-10 w-10 object-cover rounded-full border border-slate-200 shrink-0" 
                                    referrerPolicy="no-referrer"
                                  />
                                ) : (
                                  <div className={`h-10 w-10 text-xs rounded-full bg-gradient-to-br ${getAvatarGradient(asp.avatarSeed)} flex items-center justify-center font-bold border shrink-0`}>
                                    {getInitials(asp.name)}
                                  </div>
                                )}
                                <div>
                                  <div className="font-bold text-slate-900 text-sm flex items-center gap-1.5 flex-wrap">
                                    <span>{asp.name}</span>
                                    {isLeader && (
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className="bg-amber-50 text-amber-700 text-[8.5px] font-extrabold tracking-wider py-0.5 px-2 rounded-full border border-amber-200 uppercase shrink-0">
                                          ★ POLL LEADER
                                        </span>
                                        <button
                                          onClick={() => setSelectedCertificateWinner({ contestant: asp, position: p })}
                                          className="bg-amber-600 hover:bg-amber-700 text-white text-[9.5px] font-bold py-0.5 px-2 rounded-lg cursor-pointer transition-all flex items-center gap-1 shrink-0 shadow-3xs"
                                          title="Generate Official Winner Certificate"
                                        >
                                          <Award className="h-3 w-3 shrink-0" />
                                          <span>Issue Win Certificate</span>
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                  <div className="font-mono text-[9.5px] text-slate-400 mt-0.5">{asp.matricNo}</div>
                                </div>
                              </div>

                              <div className="flex items-center gap-3 text-right">
                                <span className="font-mono text-xs text-slate-500">
                                  {score} {score === 1 ? 'vote' : 'votes'}
                                </span>
                                <span className="font-mono text-slate-950 font-extrabold text-xs bg-slate-50 border border-slate-150 px-2.5 py-1 rounded-md min-w-[55px] text-center shadow-3xs">
                                  {percentageValue.toFixed(1)}%
                                </span>
                              </div>
                            </div>

                            {/* Percentage progress bar */}
                            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden mt-3 shadow-inner">
                              <div 
                                className={`h-full rounded-full transition-all duration-500 ${
                                  isLeader ? 'bg-emerald-600' : 'bg-slate-600'
                                }`}
                                style={{ width: `${percentageValue}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: Voters overview */}
      {adminActiveTab === 'voters' && (
        <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h3 className="font-serif font-bold text-slate-900 text-sm sm:text-base">Student Voter Registry ({voters.length})</h3>
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input 
                type="text"
                placeholder="Search Voter, Matric ID..."
                value={voterSearch}
                onChange={(e) => setVoterSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white text-xs text-slate-900 focus:outline-hidden"
              />
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-100">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-extrabold uppercase text-[10px] tracking-wider">
                  <th className="py-3 px-4">Student Profile</th>
                  <th className="py-3 px-4">Matric Code</th>
                  <th className="py-3 px-4">E-Ballot Status</th>
                  <th className="py-3 px-4">Receipt Hash Record</th>
                  <th className="py-3 px-4 text-right">Registry Override</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {viewedVoters.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400 italic">No corresponding student voters match your criteria.</td>
                  </tr>
                ) : (
                  viewedVoters.map(v => (
                    <tr key={v.matricNo} className="hover:bg-slate-50/50">
                      <td className="py-3 px-4 font-bold text-slate-900">{v.name}</td>
                      <td className="py-3 px-4 font-mono text-slate-500">{v.matricNo}</td>
                      <td className="py-3 px-4">
                        {v.voted ? (
                          <span className="bg-emerald-50 text-emerald-700 text-[9px] font-bold px-2 py-0.5 rounded-md border border-emerald-100">
                            ✓ VOTED
                          </span>
                        ) : (
                          <span className="bg-slate-50 text-slate-500 text-[9px] font-medium px-2 py-0.5 rounded-md border border-slate-200">
                            PENDING ACCESS
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono text-[10.5px] text-slate-600 truncate max-w-[150px]">
                        {v.receiptId || <span className="text-slate-300 italic">N/A</span>}
                      </td>
                      <td className="py-3 px-4 text-right flex justify-end gap-1.5">
                        {v.voted && (
                          <button
                            onClick={() => handleResetVoterVote(v.matricNo)}
                            title="Reset voter's vote status (allows voting again)"
                            className="p-1.5 rounded-lg border border-amber-200 text-amber-600 hover:bg-amber-50 hover:text-amber-700 transition-all cursor-pointer flex items-center justify-center"
                          >
                            <RotateCcw className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          onClick={() => handleDisenrollVoter(v.matricNo)}
                          title="Remove student voter roster code"
                          className="p-1.5 rounded-lg border border-slate-150 text-red-650 hover:bg-red-50 hover:text-red-700 transition-all cursor-pointer flex items-center justify-center"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Aspirants overview */}
      {adminActiveTab === 'aspirants' && (
        <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h3 className="font-serif font-bold text-slate-900 text-sm sm:text-base">Certified Nominees Pool ({aspirants.length})</h3>
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input 
                type="text"
                placeholder="Search Candidate Office..."
                value={aspirantSearch}
                onChange={(e) => setAspirantSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white text-xs text-slate-900 focus:outline-hidden"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {viewedAspirants.length === 0 ? (
              <div className="col-span-full py-8 text-center text-slate-400 italic bg-slate-50 rounded-2xl border border-slate-100">
                No contested aspirants filter matches found.
              </div>
            ) : (
              viewedAspirants.map(asp => {
                const pos = positions.find(p => p.id === asp.positionId);
                return (
                  <div key={asp.id} className="p-4 rounded-xl border border-slate-100 bg-white hover:shadow-xs transition-all flex justify-between items-start gap-3">
                    <div className="flex items-start gap-3">
                      {asp.imageUrl ? (
                        <img 
                          src={asp.imageUrl} 
                          alt={asp.name} 
                          className="h-11 w-11 rounded-full object-cover border border-slate-200 shrink-0 shadow-3xs" 
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className={`h-11 w-11 rounded-full bg-gradient-to-br ${getAvatarGradient(asp.avatarSeed)} flex items-center justify-center font-bold text-xs shrink-0 shadow-3xs`}>
                          {getInitials(asp.name)}
                        </div>
                      )}
                      <div className="space-y-1">
                        <h4 className="font-bold text-slate-900 text-sm leading-tight">{asp.name}</h4>
                        <div className="text-[10px] bg-slate-50 border border-slate-200 font-bold text-slate-600 px-2 py-0.5 rounded-md inline-block">
                          Office: {pos ? pos.label : 'General'}
                        </div>
                        <p className="text-[11px] font-mono text-slate-400">{asp.matricNo}</p>
                        <p className="text-[11.5px] text-slate-600 font-serif italic line-clamp-2 mt-2">"{asp.manifesto}"</p>
                      </div>
                    </div>

                    <button
                      onClick={() => handleDisqualifyAspirant(asp.id, asp.name)}
                      className="p-1.5 rounded-lg border border-slate-200 text-red-650 hover:bg-red-50 hover:text-red-700 hover:border-red-200 cursor-pointer transition-all shrink-0"
                      title="Disqualify card nominee"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 4: Voter manual additions and Bulk CSV parser */}
      {adminActiveTab === 'onboard_voters' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Form 1 */}
          <div className="bg-white rounded-2xl border border-slate-100 p-5 sm:p-6 shadow-xs space-y-4">
            <h3 className="font-serif font-bold text-slate-900 border-b border-slate-50 pb-2 flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-emerald-600" />
              <span>Enroll E-Ballot Student Vouchers</span>
            </h3>

            <form onSubmit={handleOnboardSingleVoter} className="space-y-4 text-xs font-sans">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Student Full Name</label>
                <input 
                  type="text"
                  placeholder="e.g. John Doe Yusuf"
                  value={vName}
                  onChange={(e) => setVName(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white text-slate-900 uppercase focus:outline-hidden"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Registry Matriculation Code</label>
                <input 
                  type="text"
                  placeholder="e.g. FED/CS/2026/0541"
                  value={vMatric}
                  onChange={(e) => setVMatric(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white text-slate-900 font-mono focus:outline-hidden"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Passkey Pin Passphrase</label>
                <input 
                  type="text"
                  placeholder="default: password123"
                  value={vPass}
                  onChange={(e) => setVPass(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white text-slate-900 font-mono focus:outline-hidden"
                  required
                />
              </div>

              <button 
                type="submit"
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl cursor-pointer transition-all flex items-center justify-center gap-1.5"
              >
                <PlusCircle className="h-4.5 w-4.5" />
                <span>Certify Voter profile</span>
              </button>
            </form>
          </div>

          {/* Form 2 */}
          <div className="bg-white rounded-2xl border border-slate-100 p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-50 pb-2">
              <h3 className="font-serif font-bold text-slate-900 flex items-center gap-2">
                <Users className="h-5 w-5 text-emerald-600" />
                <span>Roster Bulk CSV Enroller</span>
              </h3>
              <button 
                onClick={handleLoadCsvTemplate}
                className="text-[10px] bg-slate-50 hover:bg-slate-100 text-slate-650 font-bold border border-slate-200 py-1 px-2.5 rounded-lg cursor-pointer"
              >
                Load Seeder Template
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest">CSV Payload input (Comma Separated values)</label>
              <textarea 
                rows={5}
                placeholder="Ex. Layout:\nName,Matriculation,Passphrase"
                value={bulkCsv}
                onChange={(e) => setBulkCsv(e.target.value)}
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white font-mono text-[10.5px] text-slate-900 focus:outline-hidden"
              />
              <p className="text-[9.5px] text-slate-400 leading-normal">Each line creates a unique elector record. Duplicates are filtered automatically.</p>

              <button 
                onClick={handleParseBulkCsv}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 rounded-xl cursor-pointer transition-all flex items-center justify-center gap-1.5"
              >
                <CheckCircle2 className="h-4.5 w-4.5 text-emerald-400" />
                <span>Authorize Bulk Parsing script</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: Dynamic Positions (Offices) & Candidate Nominees Constructor */}
      {adminActiveTab === 'onboard_aspirants' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Column A: Create New Electoral Office / Position */}
          <div className="bg-white rounded-2xl border border-slate-100 p-5 sm:p-6 shadow-xs space-y-4">
            <h3 className="font-serif font-bold text-slate-900 border-b border-slate-50 pb-2 flex items-center gap-2">
              <PlusCircle className="h-5 w-5 text-emerald-600" />
              <span>Configure New Office Position</span>
            </h3>

            <form onSubmit={handleCreatePosition} className="space-y-4 text-xs font-sans">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Office/Position Title</label>
                <input 
                  type="text"
                  placeholder="e.g. Director of Welfare"
                  value={pLabel}
                  onChange={(e) => setPLabel(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white text-slate-950"
                  required
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Office Description / Mandate</label>
                <textarea 
                  rows={3}
                  placeholder="Summarize the core roles, constraints, and budgets allocated to this student union office seat..."
                  value={pDescription}
                  onChange={(e) => setPDescription(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white text-slate-950 focus:outline-hidden"
                />
              </div>

              <button 
                type="submit"
                className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 rounded-xl cursor-pointer transition-all flex items-center justify-center gap-1.5"
              >
                <PlusCircle className="h-4.5 w-4.5 text-emerald-400 shrink-0" />
                <span>Publish New Office Seat</span>
              </button>
            </form>

            {/* List of current offices */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Active Seats Registry ({positions.length})</h4>
              <div className="space-y-2 max-h-[200px] overflow-y-auto pr-1 no-scrollbar text-xs">
                {positions.map(po => {
                  const hasContestants = aspirants.some(a => a.positionId === po.id);
                  return (
                    <div key={po.id} className="flex justify-between items-start gap-4 p-3 bg-slate-50 border border-slate-150 rounded-xl">
                      <div className="space-y-0.5 min-w-0">
                        <div className="font-bold text-slate-800 truncate">{po.label}</div>
                        <div className="text-[10.5px] text-slate-450 truncate">{po.description}</div>
                      </div>
                      <button
                        onClick={() => {
                          if (hasContestants) {
                            triggerToast('Cannot remove position containing active nominees.', 'error');
                            return;
                          }
                          setPositions(prev => prev.filter(p => p.id !== po.id));
                          triggerToast(`Deleted office: ${po.label}`, 'info');
                        }}
                        className={`p-1.5 rounded-lg border transition-all ${
                          hasContestants 
                            ? 'text-slate-300 border-slate-105 cursor-not-allowed' 
                            : 'text-red-500 border-slate-200 hover:bg-red-50 hover:text-red-600 hover:border-red-150 cursor-pointer'
                        }`}
                        title={hasContestants ? "Seat occupied by certified candidates" : "Delete custom office seat"}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Column B: Certify and Nominate Aspirant */}
          <div className="bg-white rounded-2xl border border-slate-100 p-5 sm:p-6 shadow-xs space-y-4">
            <h3 className="font-serif font-bold text-slate-900 border-b border-slate-50 pb-2 flex items-center gap-2">
              <PlusCircle className="h-5 w-5 text-emerald-600" />
              <span>Nominate Student Candidate</span>
            </h3>

            <form onSubmit={handleNominateAspirant} className="space-y-4 text-xs font-sans">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Aspirant Full Name</label>
                  <input 
                    type="text"
                    placeholder="e.g. Ibrahim Musa Bello"
                    value={aName}
                    onChange={(e) => setAName(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white text-slate-950"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Candidate Matric Code</label>
                  <input 
                    type="text"
                    placeholder="e.g. FED/CS/2024/0993"
                    value={aMatric}
                    onChange={(e) => setAMatric(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white text-slate-950 font-mono"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Contested Vacancy Seat</label>
                  <select 
                    value={aPosId}
                    onChange={(e) => setAPosId(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-950 focus:outline-hidden"
                  >
                    {positions.map(po => (
                      <option key={po.id} value={po.id}>{po.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Avatar Gradient Color</label>
                  <select 
                    value={aAvatar}
                    onChange={(e) => setAAvatar(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-950 focus:outline-hidden"
                  >
                    <option value="indigo">Indigo Sapphire</option>
                    <option value="teal">Teal Moss</option>
                    <option value="emerald">Emerald Forest</option>
                    <option value="violet">Violet Quartz</option>
                    <option value="rose">Rose Quartz</option>
                    <option value="amber">Amber Tiger</option>
                    <option value="sky">Sky Aqua</option>
                    <option value="pink">Pink Coral</option>
                    <option value="orange">Orange Accent</option>
                    <option value="blue">Classic Navy</option>
                  </select>
                </div>
              </div>

              {/* Picture Upload Area */}
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Aspirant Photo ID for Voters Recognition</label>
                <div 
                  onDragEnter={handleDrag}
                  onDragOver={handleDrag}
                  onDragLeave={handleDrag}
                  onDrop={handleDrop}
                  className={`border-2 border-dashed rounded-xl p-4.5 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-2 ${
                    dragActive 
                      ? 'border-emerald-500 bg-emerald-50/20' 
                      : aUploadedImage 
                        ? 'border-slate-350 bg-slate-50' 
                        : 'border-slate-200 bg-slate-50 hover:bg-slate-100/50 hover:border-slate-300'
                  }`}
                  onClick={() => document.getElementById('aspirant-photo-loader')?.click()}
                >
                  <input 
                    id="aspirant-photo-loader"
                    type="file" 
                    accept="image/*"
                    className="hidden" 
                    onChange={handleFileChange}
                  />
                  {aUploadedImage ? (
                    <div className="flex flex-col items-center gap-2">
                      <img 
                        src={aUploadedImage} 
                        alt="Uploaded Preview" 
                        className="h-16 w-16 object-cover rounded-full border border-slate-250 shadow-3xs"
                      />
                      <div className="text-xs text-slate-750 font-bold">Image loaded successfully</div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setAUploadedImage(null);
                          triggerToast('Aspirant photo cleared.', 'info');
                        }}
                        className="bg-red-50 hover:bg-red-100 text-red-650 border border-red-200 hover:border-red-300 rounded-lg px-2.5 py-1 text-[10px] font-bold cursor-pointer transition-all mt-1"
                      >
                        Change Photo / Clear
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-1.5 select-none">
                      <Upload className="h-6 w-6 text-slate-400 shrink-0" />
                      <div className="text-[11.5px] font-bold text-slate-700">Drag & Drop Aspirant Portrait</div>
                      <div className="text-[10px] text-slate-400">or click to browse local files (PNG, JPG, Max 2MB)</div>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Aspirant Vision Manifesto Campaign Speech</label>
                <textarea 
                  rows={3}
                  placeholder="Detail academic welfare, Wi-Fi upgrades, laboratory backup generators, cloud computing bootcamps commitments..."
                  value={aManifesto}
                  onChange={(e) => setAManifesto(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white text-slate-950 focus:outline-hidden"
                  required
                />
              </div>

              <button 
                type="submit"
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl cursor-pointer transition-all flex items-center justify-center gap-1.5"
              >
                <CheckCircle2 className="h-4.5 w-4.5 text-emerald-250 shrink-0" />
                <span>Certify Nomination</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 6: Reset override database */}
      {adminActiveTab === 'settings' && (
        <div className="space-y-6 max-w-2xl mx-auto text-left">
          {/* VOTING TIME LIMIT CARD */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5">
            <div className="border-b border-slate-100 pb-3 flex justify-between items-center">
              <div>
                <h4 className="font-serif font-bold text-slate-800 text-sm sm:text-base flex items-center gap-2">
                  <Clock className="h-5.5 w-5.5 text-emerald-600 shrink-0" />
                  <span>Electoral Polls Opening/Closing Times</span>
                </h4>
                <p className="text-slate-500 text-xs mt-0.5 leading-normal">
                  Configure daily voting hour windows for security or operational shifts. Admin remains exempted.
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-xl border border-slate-150">
                <div className="space-y-0.5">
                  <span className="block text-xs font-bold text-slate-800 uppercase tracking-wide">
                    Enforce Daily Voting Time Windows
                  </span>
                  <span className="block text-[11px] text-slate-500">
                    When enabled, student voters can only cast their secure ballots during the specified times.
                  </span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer select-none">
                  <input 
                    type="checkbox" 
                    checked={adminTimeEnabled}
                    onChange={(e) => setAdminTimeEnabled(e.target.checked)}
                    className="sr-only peer" 
                  />
                  <div className="w-10 h-5.5 bg-slate-250 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4.5 after:w-4.5 after:transition-all peer-checked:bg-emerald-600"></div>
                </label>
              </div>

              {adminTimeEnabled && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-emerald-50/20 border border-emerald-100 p-4 rounded-xl animate-fadeIn">
                  <div>
                    <label className="block text-[10px] uppercase font-mono font-bold tracking-wider text-slate-500 mb-1.5">
                      Daily Opening Time (Starts)
                    </label>
                    <input 
                      type="time"
                      value={adminStartTime}
                      onChange={(e) => setAdminStartTime(e.target.value)}
                      className="w-full text-xs p-3 bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:border-emerald-500 font-mono text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-mono font-bold tracking-wider text-slate-500 mb-1.5">
                      Daily Closing Time (Ends)
                    </label>
                    <input 
                      type="time"
                      value={adminEndTime}
                      onChange={(e) => setAdminEndTime(e.target.value)}
                      className="w-full text-xs p-3 bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:border-emerald-500 font-mono text-slate-900"
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={async () => {
                    if (onUpdateBranding) {
                      try {
                        await onUpdateBranding({
                          ...branding,
                          timeRestrictionEnabled: adminTimeEnabled,
                          votingStartTime: adminStartTime,
                          votingEndTime: adminEndTime
                        });
                        triggerToast('Electoral polls hours updated successfully!', 'success');
                      } catch (err: any) {
                        triggerToast(`Failed to update hours: ${err.message}`, 'error');
                      }
                    } else {
                      triggerToast('Update callback is not available', 'error');
                    }
                  }}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-5 rounded-xl text-xs transition-all cursor-pointer flex items-center gap-1.5 shadow-3xs"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>Apply Voting Hours</span>
                </button>
              </div>
            </div>
          </div>

          {/* Synchronization Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-6">
            <div className="border-b border-slate-100 pb-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
              <div>
                <h4 className="font-serif font-bold text-slate-800 text-sm sm:text-base flex items-center gap-2">
                  <Database className="h-5.5 w-5.5 text-emerald-600 shrink-0" />
                  <span>Device Sync & Database Backups</span>
                </h4>
                <p className="text-slate-500 text-xs mt-0.5 leading-normal">
                  Copy your active desktop registry, candidates list, and branding settings to your mobile phone.
                </p>
              </div>
              <span className="text-[9.5px] bg-emerald-50 text-emerald-700 border border-emerald-100 px-2 py-0.5 font-bold uppercase tracking-wider rounded shrink-0">
                Active Client Database
              </span>
            </div>

            {/* Quick instructions */}
            <div className="text-xs text-slate-600 bg-slate-50 border border-slate-150 rounded-xl p-3.5 leading-relaxed flex gap-3">
              <RefreshCw className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-slate-800">Mobile Sync Instructions:</span> Because browser database storage is strictly isolated to the browser on this computer, modifications you make here on desktop do not automatically sync to your mobile phone. 
                <ol className="list-decimal list-inside mt-1.5 space-y-1 font-semibold text-[11px] text-slate-700">
                  <li>Click <strong className="text-emerald-700">Download Sync Backup File</strong> below on this computer.</li>
                  <li>Send that file or paste the copyable code to your mobile phone (e.g. via WhatsApp, Chat, or Email).</li>
                  <li>Open the app on your mobile phone, click <strong className="text-emerald-700">"Sync Mobile Device"</strong> at the login page, and upload the file to load the exact same data instantly!</li>
                </ol>
              </div>
            </div>

            {/* Actions grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* EXPORT OPTIONS */}
              <div className="border border-slate-150 rounded-xl p-4 space-y-3 bg-slate-50/50">
                <h5 className="font-bold text-xs text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
                  <Download className="h-4 w-4 text-emerald-600" />
                  <span>1. Export Data (From Desktop)</span>
                </h5>
                <p className="text-slate-500 text-[10.5px] leading-relaxed">
                  Export all positions, contestants, custom commission logos, and registered student voter lists.
                </p>
                <div className="flex flex-col gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      try {
                        const dataStr = getExportData();
                        const blob = new Blob([dataStr], { type: 'application/json' });
                        const url = URL.createObjectURL(blob);
                        const link = document.createElement('a');
                        link.href = url;
                        link.download = `voting-commission-backup-${new Date().toISOString().slice(0, 10)}.json`;
                        link.click();
                        URL.revokeObjectURL(url);
                        triggerToast('Backup file downloaded! Send this to your mobile phone.', 'success');
                      } catch (e: any) {
                        triggerToast('Export failed', 'error');
                      }
                    }}
                    className="w-full bg-slate-800 hover:bg-slate-900 text-white font-bold py-2 px-3 rounded-lg text-[10.5px] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download JSON Backup File</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      try {
                        const dataStr = getExportData();
                        const base64 = btoa(unescape(encodeURIComponent(dataStr)));
                        navigator.clipboard.writeText(base64);
                        triggerToast('Quick Sync share code copied to clipboard!', 'success');
                      } catch (e: any) {
                        triggerToast('Clipboard copy failed', 'error');
                      }
                    }}
                    className="w-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200/50 font-bold py-2 px-3 rounded-lg text-[10.5px] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy Share-Code to Clipboard</span>
                  </button>
                </div>
              </div>

              {/* IMPORT OPTIONS */}
              <div className="border border-slate-150 rounded-xl p-4 space-y-3 bg-slate-50/50">
                <h5 className="font-bold text-xs text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
                  <Upload className="h-4 w-4 text-emerald-600" />
                  <span>2. Import Data (Over Current)</span>
                </h5>
                <p className="text-slate-500 text-[10.5px] leading-relaxed">
                  Overwrite this browser's database with an exported backup JSON file or pasted Sync Share-Code.
                </p>

                <div className="space-y-2 pt-1">
                  {/* File Upload zone */}
                  <label 
                    onDragOver={(e) => { e.preventDefault(); setSyncDragActive(true); }}
                    onDragLeave={() => setSyncDragActive(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setSyncDragActive(false);
                      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                        const file = e.dataTransfer.files[0];
                        const reader = new FileReader();
                        reader.onload = (event) => {
                          const result = event.target?.result as string;
                          if (onImportData(result)) {
                            triggerToast('Database imported and updated successfully!', 'success');
                          }
                        };
                        reader.readAsText(file);
                      }
                    }}
                    className={`border-2 border-dashed rounded-lg p-2.5 flex flex-col items-center justify-center cursor-pointer transition-all ${
                      syncDragActive 
                        ? 'border-emerald-500 bg-emerald-50/50' 
                        : 'border-slate-300 hover:border-emerald-450 hover:bg-emerald-50/10'
                    }`}
                  >
                    <input 
                      type="file" 
                      accept=".json"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          const file = e.target.files[0];
                          const reader = new FileReader();
                          reader.onload = (event) => {
                            const result = event.target?.result as string;
                            if (onImportData(result)) {
                              triggerToast('Database imported and updated successfully!', 'success');
                            }
                          };
                          reader.readAsText(file);
                        }
                      }}
                      className="hidden" 
                    />
                    <Upload className="h-4 w-4 text-slate-400 mb-0.5" />
                    <span className="text-[10px] font-bold text-slate-700">Upload JSON Backup file</span>
                    <span className="text-[8px] text-slate-400 mt-0.5">Click or drag & drop</span>
                  </label>

                  {/* Share Code Paste */}
                  <div className="flex gap-1">
                    <input
                      type="text"
                      placeholder="Paste Sync Share-Code here..."
                      value={syncCodeInput}
                      onChange={(e) => setSyncCodeInput(e.target.value)}
                      className="flex-1 bg-white border border-slate-250 rounded-lg px-2 py-1.5 text-[10.5px] text-slate-800 focus:outline-hidden"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!syncCodeInput.trim()) {
                          triggerToast('Please paste a sync share code first', 'error');
                          return;
                        }
                        try {
                          const jsonStr = decodeURIComponent(escape(atob(syncCodeInput.trim())));
                          if (onImportData(jsonStr)) {
                            setSyncCodeInput('');
                            triggerToast('Database loaded successfully!', 'success');
                          }
                        } catch (e) {
                          triggerToast('Invalid sync share-code formatting.', 'error');
                        }
                      }}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-2.5 rounded-lg text-[10.5px] transition-all cursor-pointer shrink-0 animate-pulse-slow"
                    >
                      Sync
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Commission Override Powers */}
          <div className="bg-white rounded-2xl border border-red-150 p-5 sm:p-6 shadow-xs space-y-6">
            <div className="border-b border-red-50 pb-3">
              <h4 className="font-serif font-bold text-red-700 text-sm sm:text-base flex items-center gap-2">
                <AlertTriangle className="h-5.5 w-5.5 text-red-650 shrink-0" />
                <span>Commission Override Powers</span>
              </h4>
              <p className="text-slate-500 text-xs mt-0.5 leading-normal">Destructive settings for system testing. Requires electoral commission clearance.</p>
            </div>

          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-red-50 text-red-950 text-xs flex gap-3 leading-relaxed border border-red-100">
              <Shield className="h-5.5 w-5.5 text-red-750 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h5 className="font-bold uppercase tracking-wide">アドバイザリー Advisory Information</h5>
                <p className="text-slate-700">
                  Wiping the blockchain ledger deletes voter credentials, clears transacted ballot logs, and resets candidate roster profiles back to initial default files. This action is irreversible. All cached entries inside `localStorage` are eliminated.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between border border-slate-100 p-4 rounded-xl gap-4 bg-slate-50">
              <div>
                <h5 className="font-bold text-slate-900 text-xs uppercase tracking-wide text-amber-700">Clear Votes Only (Safe Reset)</h5>
                <p className="text-slate-500 text-[10.5px] mt-0.5 leading-normal max-w-md">Erase all transacted e-ballots and receipt records. This sets all registered voter profiles back to "Pending Access" while keeping custom contestants, offices, and voter lists completely intact.</p>
              </div>
              <button 
                onClick={() => {
                  setVoters(prev => prev.map(v => ({
                    ...v,
                    voted: false,
                    votedAt: undefined,
                    receiptId: undefined,
                    ballot: undefined
                  })));
                  triggerToast('All cast e-ballots have been erased. Roster accounts preserved.', 'success');
                }}
                className="bg-amber-500 hover:bg-amber-650 text-white font-bold py-2.5 px-4 rounded-xl text-xs transition-all cursor-pointer shadow-xs shrink-0"
              >
                Clear Votes & Reset Statuses
              </button>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between border border-slate-100 p-4 rounded-xl gap-4 bg-slate-50">
              <div>
                <h5 className="font-bold text-slate-900 text-xs uppercase tracking-wide">Registry wiping tool</h5>
                <p className="text-slate-500 text-[10.5px] mt-0.5 leading-normal max-w-md">Erase transaction records, unblock voter profiles, clear custom items, and restore system templates.</p>
              </div>
              <button 
                onClick={onWipe}
                className="bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs transition-all cursor-pointer shadow-xs shrink-0"
              >
                Reset Database Data
              </button>
            </div>
          </div>
        </div>
      </div>
      )}

      {/* Selected Winner Certificate Generating Modal */}
      {selectedCertificateWinner && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-xs flex flex-col items-center justify-center p-4 z-50 overflow-y-auto no-scrollbar">
          {/* Action bar on top */}
          <div className="max-w-2xl w-full flex items-center justify-between gap-4 p-3 bg-slate-900/95 rounded-t-xl text-white font-sans shrink-0 border-b border-white/10 shadow-lg select-none">
            <div className="flex items-center gap-2 text-xs font-bold leading-none">
              <Award className="h-4 w-4 text-amber-400 shrink-0" />
              <span>Official Elect Winners Certificate Toolkit</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  const printContent = document.getElementById('printable-certificate-scope')?.innerHTML;
                  if (printContent) {
                    const win = window.open('','','width=850,height=1100');
                    if (win) {
                      win.document.write(`
                        <html>
                          <head>
                            <title>Win Certificate - ${selectedCertificateWinner.contestant.name}</title>
                            <script src="https://cdn.tailwindcss.com"></script>
                            <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;1,400&family=Montserrat:wght@400;600;700&display=swap" rel="stylesheet">
                            <style>
                              body { font-family: 'Playfair Display', serif; background-color: #ffffff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                              .sans { font-family: 'Montserrat', sans-serif; }
                            </style>
                          </head>
                          <body class="p-8 flex items-center justify-center min-h-screen">
                            <div class="border-[12px] border-double border-emerald-800 p-12 max-w-2xl w-full text-center relative bg-orange-50/20" style="border-style: double;">
                              ${printContent}
                            </div>
                            <script>
                              window.onload = function() {
                                window.print();
                                setTimeout(function() { window.close(); }, 500);
                              }
                            </script>
                          </body>
                        </html>
                      `);
                      win.document.close();
                    }
                  } else {
                    window.print();
                  }
                }}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-1.5 px-3.5 rounded-lg text-xs cursor-pointer flex items-center gap-1.5 transition-all shadow-md"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Print Certificate</span>
              </button>
              <button
                onClick={() => setSelectedCertificateWinner(null)}
                className="p-1 px-1.5 bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg text-white font-bold text-xs cursor-pointer transition-all flex items-center"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Certificate Body */}
          <div className="max-w-2xl w-full bg-stone-50 rounded-b-xl border border-t-0 border-white/15 p-6 sm:p-12 text-center text-slate-800 relative shadow-2xl overflow-hidden font-serif" style={{ backgroundImage: 'radial-gradient(circle, #fcfbf7 0%, #f6f3e8 100%)' }}>
            
            {/* Corner Decorative Ornaments */}
            <div className="absolute top-4 left-4 h-12 w-12 border-t-4 border-l-4 border-amber-600 rounded-tl-lg"></div>
            <div className="absolute top-4 right-4 h-12 w-12 border-t-4 border-r-4 border-amber-600 rounded-tr-lg"></div>
            <div className="absolute bottom-4 left-4 h-12 w-12 border-b-4 border-l-4 border-amber-600 rounded-bl-lg"></div>
            <div className="absolute bottom-4 right-4 h-12 w-12 border-b-4 border-r-4 border-amber-600 rounded-br-lg"></div>

            <div id="printable-certificate-scope" className="space-y-6 sm:space-y-8 py-3 px-1">
              
              {/* Logo branding header */}
              <div className="flex flex-col items-center justify-center gap-3">
                {branding.commissionLogo ? (
                  <img 
                    src={branding.commissionLogo} 
                    alt="Union Logo" 
                    className="h-20 w-20 object-contain mx-auto rounded-full bg-white p-1 border border-amber-500/30"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="h-16 w-16 rounded-full bg-emerald-800 text-white flex items-center justify-center font-bold text-xl tracking-wider select-none border-2 border-amber-500 shadow-lg">
                    {getInitials(branding.commissionName || "IEC")}
                  </div>
                )}
                
                <h2 className="text-base sm:text-lg font-bold tracking-wider text-emerald-900 font-serif uppercase max-w-lg mx-auto">
                  {branding.commissionName || "INDEPENDENT ELECTORAL COMMISSION"}
                </h2>
                <div className="h-0.5 w-24 bg-amber-600/60 mx-auto"></div>
                <p className="text-[9px] text-slate-500 tracking-widest font-sans font-bold uppercase mt-1">
                  OFFICIAL INSTRUMENT OF ELECTORAL ACCREDITATION & CERTIFICATION
                </p>
              </div>

              {/* Title of return */}
              <div className="space-y-2">
                <h1 className="text-3xl sm:text-4xl text-amber-750 tracking-tight font-extrabold font-serif uppercase">
                  Certificate of Return
                </h1>
                <p className="text-[11px] sm:text-xs text-slate-550 italic font-medium leading-relaxed max-w-lg mx-auto font-serif">
                  By the mandate vested in the Independent Electoral Commission and the student association constitutions, this document certifies the lawful and democratic return of the following candidate:
                </p>
              </div>

              {/* Candidate Info Profile with Picture */}
              <div className="flex flex-col items-center justify-center gap-4 py-1">
                
                {/* Photo frame */}
                <div className="relative">
                  {selectedCertificateWinner.contestant.imageUrl ? (
                    <img 
                      src={selectedCertificateWinner.contestant.imageUrl} 
                      alt={selectedCertificateWinner.contestant.name} 
                      className="h-24 w-24 object-cover rounded-full border-4 border-amber-500 shadow-md p-0.5"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className={`h-24 w-24 rounded-full bg-gradient-to-br ${getAvatarGradient(selectedCertificateWinner.contestant.avatarSeed)} flex items-center justify-center border-4 border-amber-500 shadow-md text-white font-extrabold text-xl`}>
                      {getInitials(selectedCertificateWinner.contestant.name)}
                    </div>
                  )}
                  <span className="absolute -bottom-1 -right-1 bg-amber-500 text-white rounded-full p-1.5 border-2 border-white shadow-md flex items-center justify-center">
                    <Award className="h-4 w-4 shrink-0" />
                  </span>
                </div>

                <div className="space-y-1">
                  <h3 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-normal uppercase border-b border-dashed border-slate-300 pb-1 px-4 inline-block">
                    {selectedCertificateWinner.contestant.name}
                  </h3>
                  <p className="text-[10px] font-mono font-bold text-slate-400 tracking-widest uppercase">
                    STUDENT REGISTRY ID: {selectedCertificateWinner.contestant.matricNo}
                  </p>
                </div>
              </div>

              {/* Declaration block of offices won */}
              <div className="space-y-2 max-w-md mx-auto">
                <p className="text-[10px] text-slate-500 font-sans tracking-tight uppercase">
                  DECLARED DULY ELECTED AS CONTROLLER AND REPRESENTATIVE SEAT OF:
                </p>
                <div className="bg-emerald-50/65 border border-emerald-100 py-2 px-4 rounded-xl">
                  <h4 className="text-base sm:text-lg font-bold text-emerald-900 tracking-wide font-serif uppercase">
                    {selectedCertificateWinner.position.label}
                  </h4>
                  <p className="text-[8px] text-emerald-600 font-sans tracking-widest uppercase font-bold mt-0.5">
                    For the Executive Academic Committee Term
                  </p>
                </div>
              </div>

              {/* Chairman Signatures Frame */}
              <div className="grid grid-cols-2 gap-6 pt-5 border-t border-slate-200 max-w-md mx-auto">
                <div className="text-center space-y-2">
                  <div className="h-8 flex items-end justify-center font-sans">
                    <div className="text-slate-400 font-bold text-[8px] border border-slate-200 bg-slate-50 rounded py-0.5 px-2 select-none flex items-center justify-center">
                      🔐 <span className="font-mono text-[7px] ml-1">AUTH::EC_COMPLIANT</span>
                    </div>
                  </div>
                  <div className="border-t border-slate-250 pt-1">
                    <h5 className="text-[9px] font-sans font-bold text-slate-600 uppercase tracking-tight">VERIFIED BALLOTS CHAIN</h5>
                    <p className="text-[8px] text-slate-400 font-mono">Digital Signature Stamp</p>
                  </div>
                </div>

                <div className="text-center space-y-2">
                  <div className="h-8 flex items-end justify-center">
                    <div className="text-emerald-800 text-xl select-none italic font-serif" style={{ fontFamily: 'Georgia, serif' }}>
                      E-signed Chairman
                    </div>
                  </div>
                  <div className="border-t border-slate-250 pt-1">
                    <h5 className="text-[9px] font-sans font-bold text-slate-600 uppercase tracking-tight">Electoral Chairman</h5>
                    <p className="text-[8px] text-slate-400 font-sans">E-signed Electoral Chairman</p>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>
      )}

    </div>
  );
}
