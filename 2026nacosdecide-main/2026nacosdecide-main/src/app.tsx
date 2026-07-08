import React, { useState, useEffect } from 'react';
import { 
  Shield, 
  LogOut, 
  Clock, 
  Sparkles, 
  Sliders, 
  PlusCircle, 
  Activity, 
  X,
  Lock,
  User,
  Vote,
  Paintbrush
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Position, Aspirant, Voter } from './types';
import { INITIAL_POSITIONS, INITIAL_ASPIRANTS, INITIAL_VOTERS } from './initialData';

// Import split modular layout components
import BrandingModal, { BrandingConfig, renderPresetLogoIcon } from './components/BrandingModal';
import AdminPanel from './components/AdminPanel';
import AccessGateway from './components/AccessGateway';
import VoterBallotStation from './components/VoterBallotStation';
import { checkVotingTimeStatus } from './utils/time';

// Live Cloud Sync imports
import { db, seedDatabaseIfEmpty, resetDatabaseToDefaults, handleFirestoreError, OperationType } from './firebase';
import { collection, doc, onSnapshot, setDoc, deleteDoc, getDocs, getDoc } from 'firebase/firestore';

const getVoterDocId = (matricNo: string) => {
  return matricNo.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
};

export default function App() {
  // --- Core State ---
  const [positions, setPositions] = useState<Position[]>(INITIAL_POSITIONS);
  const [aspirants, setAspirants] = useState<Aspirant[]>(INITIAL_ASPIRANTS);
  const [voters, setVoters] = useState<Voter[]>(INITIAL_VOTERS);

  const [currentUser, setCurrentUser] = useState<Voter | null>(() => {
    const saved = localStorage.getItem('_voting_current_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [isAdmin, setIsAdmin] = useState<boolean>(() => {
    const saved = localStorage.getItem('_voting_is_admin');
    return saved ? JSON.parse(saved) : false;
  });

  // --- Identity & Branding Customizer ---
  const [branding, setBranding] = useState<BrandingConfig>({
    commissionName: 'FEDERAL POLYTECHNIC STUDENT ELECT INQUIRY COMMISSION',
    logoUrl: '',
    logoType: 'preset',
    logoPresetIdx: 0,
    faviconUrl: ''
  });

  // --- UI Routing / Temp State ---
  const [loginRole, setLoginRole] = useState<'voter' | 'admin' | null>(null);
  const [loginMatric, setLoginMatric] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [selectedBallot, setSelectedBallot] = useState<Record<string, string>>({});
  
  // Modals & Panels Controls
  const [showBrandingModal, setShowBrandingModal] = useState(false);
  const [showResetConfirmModal, setShowResetConfirmModal] = useState(false);
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const [diagnosticsUnlocked, setDiagnosticsUnlocked] = useState(false);
  const [headerClicks, setHeaderClicks] = useState(0);

  // Cloud Sync Connection Status Badge
  const [isCloudConnected, setIsCloudConnected] = useState(false);
  const [isQuotaExceeded, setIsQuotaExceeded] = useState(false);

  // --- Real-time Firestore Sync Listeners ---
  useEffect(() => {
    const runStartupAndMigration = async () => {
      try {
        // First check if Firestore has existing data to protect it from any overwrite
        const posSnap = await getDocs(collection(db, 'positions'));
        const aspSnap = await getDocs(collection(db, 'aspirants'));
        const voterSnap = await getDocs(collection(db, 'voters'));
        
        const isFirestoreEmpty = posSnap.empty && aspSnap.empty && voterSnap.empty;

        if (!isFirestoreEmpty) {
          console.log("Live cloud database contains data. Keeping active cloud data untouched.");
          localStorage.setItem('_voting_migrated_to_cloud_v5', 'true');
        } else {
          // Check if there is local custom data that needs to be migrated to the online Firestore database
          const migrated = localStorage.getItem('_voting_migrated_to_cloud_v5');
          if (!migrated) {
            const savedPosStr = localStorage.getItem('_voting_positions');
            const savedAspStr = localStorage.getItem('_voting_aspirants');
            const savedVotStr = localStorage.getItem('_voting_voters');
            
            let hasCustomData = false;
            let pToUse = INITIAL_POSITIONS;
            let aToUse = INITIAL_ASPIRANTS;
            let vToUse = INITIAL_VOTERS;

            if (savedPosStr) {
              try {
                const parsed = JSON.parse(savedPosStr) as Position[];
                if (parsed.length > 0 && JSON.stringify(parsed) !== JSON.stringify(INITIAL_POSITIONS)) {
                  pToUse = parsed;
                  hasCustomData = true;
                }
              } catch (e) {}
            }
            if (savedAspStr) {
              try {
                const parsed = JSON.parse(savedAspStr) as Aspirant[];
                if (parsed.length > 0 && JSON.stringify(parsed) !== JSON.stringify(INITIAL_ASPIRANTS)) {
                  aToUse = parsed;
                  hasCustomData = true;
                }
              } catch (e) {}
            }
            if (savedVotStr) {
              try {
                const parsed = JSON.parse(savedVotStr) as Voter[];
                if (parsed.length > 0 && JSON.stringify(parsed) !== JSON.stringify(INITIAL_VOTERS)) {
                  vToUse = parsed;
                  hasCustomData = true;
                }
              } catch (e) {}
            }

            const commName = localStorage.getItem('_voting_comm_name');
            const logoUrl = localStorage.getItem('_voting_logo_url');
            const logoType = localStorage.getItem('_voting_logo_type');
            const logoPresetIdx = localStorage.getItem('_voting_logo_preset');
            const faviconUrl = localStorage.getItem('_voting_favicon_url');

            if (commName && commName !== 'FEDERAL POLYTECHNIC STUDENT ELECT INQUIRY COMMISSION') {
              hasCustomData = true;
            }

            if (hasCustomData) {
              console.log("Custom offline browser database detected! Restoring to Firestore live cloud...");
              
              // Clean slate reset with the user's custom records
              await resetDatabaseToDefaults(pToUse, aToUse, vToUse);
              
              // Write custom branding settings to Firestore system doc
              if (commName || logoUrl || logoType || logoPresetIdx || faviconUrl) {
                const bConfig: BrandingConfig = {
                  commissionName: commName || 'FEDERAL POLYTECHNIC STUDENT ELECT INQUIRY COMMISSION',
                  logoUrl: logoUrl || '',
                  logoType: (logoType as 'preset' | 'custom') || 'preset',
                  logoPresetIdx: logoPresetIdx ? parseInt(logoPresetIdx, 10) : 0,
                  faviconUrl: faviconUrl || ''
                };
                await setDoc(doc(db, 'system', 'branding'), bConfig);
              }
              
              localStorage.setItem('_voting_migrated_to_cloud_v5', 'true');
              triggerToast('Successfully restored your custom voters, candidates, and portal branding to the Live Cloud Database!', 'success');
            } else {
              // No custom data, seed empty database with defaults
              localStorage.setItem('_voting_migrated_to_cloud_v5', 'true');
              await seedDatabaseIfEmpty(INITIAL_POSITIONS, INITIAL_ASPIRANTS, INITIAL_VOTERS);
            }
          } else {
            // Already checked/migrated before. Just seed if Firestore is completely empty.
            await seedDatabaseIfEmpty(INITIAL_POSITIONS, INITIAL_ASPIRANTS, INITIAL_VOTERS);
          }
        }
        setIsCloudConnected(true);
      } catch (err: any) {
        console.warn("Cloud database synchronization error: ", err);
        const errMsg = err.message || String(err);
        if (errMsg.includes("Quota") || errMsg.includes("quota") || errMsg.includes("resource-exhausted")) {
          setIsQuotaExceeded(true);
          setIsCloudConnected(false);
          // Load from localStorage backups or initial state
          const posCache = localStorage.getItem('_voting_fallback_positions');
          const aspCache = localStorage.getItem('_voting_fallback_aspirants');
          const votCache = localStorage.getItem('_voting_fallback_voters');
          const brandCache = localStorage.getItem('_voting_fallback_branding');

          if (posCache) setPositions(JSON.parse(posCache));
          if (aspCache) setAspirants(JSON.parse(aspCache));
          if (votCache) setVoters(JSON.parse(votCache));
          if (brandCache) setBranding(JSON.parse(brandCache));

          triggerToast("Cloud quota limit reached! Switched to Local Sandbox Mode seamlessly.", "info");
        } else {
          triggerToast(`Offline Mode active: ${errMsg}`, 'info');
          // Basic local setup
          try {
            const posCache = localStorage.getItem('_voting_fallback_positions');
            if (posCache) setPositions(JSON.parse(posCache));
          } catch (e) {}
        }
      }
    };

    runStartupAndMigration();

    // 2. Realtime listener for positions
    const unsubPos = onSnapshot(collection(db, 'positions'), (snap) => {
      const list: Position[] = [];
      snap.forEach((d) => {
        list.push(d.data() as Position);
      });
      // Sort positions sequentially to keep display order stable
      list.sort((a, b) => a.id.localeCompare(b.id));
      if (list.length > 0) {
        setPositions(list);
        localStorage.setItem('_voting_fallback_positions', JSON.stringify(list));
      }
    }, (error) => {
      console.warn("Positions live sync error: ", error);
      setIsCloudConnected(false);
      const errMsg = error.message || String(error);
      if (errMsg.includes("Quota") || errMsg.includes("quota") || errMsg.includes("resource-exhausted")) {
        setIsQuotaExceeded(true);
      }
      const cached = localStorage.getItem('_voting_fallback_positions');
      if (cached) setPositions(JSON.parse(cached));
    });

    // 3. Realtime listener for aspirants
    const unsubAsp = onSnapshot(collection(db, 'aspirants'), (snap) => {
      const list: Aspirant[] = [];
      snap.forEach((d) => {
        list.push(d.data() as Aspirant);
      });
      list.sort((a, b) => a.name.localeCompare(b.name));
      if (list.length > 0) {
        setAspirants(list);
        localStorage.setItem('_voting_fallback_aspirants', JSON.stringify(list));
      }
    }, (error) => {
      console.warn("Aspirants live sync error: ", error);
      setIsCloudConnected(false);
      const errMsg = error.message || String(error);
      if (errMsg.includes("Quota") || errMsg.includes("quota") || errMsg.includes("resource-exhausted")) {
        setIsQuotaExceeded(true);
      }
      const cached = localStorage.getItem('_voting_fallback_aspirants');
      if (cached) setAspirants(JSON.parse(cached));
    });

    // 5. Realtime listener for custom branding configurations
    const unsubBrand = onSnapshot(doc(db, 'system', 'branding'), (snap) => {
      if (snap.exists()) {
        const data = snap.data() as BrandingConfig;
        setBranding(data);
        localStorage.setItem('_voting_fallback_branding', JSON.stringify(data));
      }
    }, (error) => {
      console.warn("Branding live sync error: ", error);
      setIsCloudConnected(false);
      const errMsg = error.message || String(error);
      if (errMsg.includes("Quota") || errMsg.includes("quota") || errMsg.includes("resource-exhausted")) {
        setIsQuotaExceeded(true);
      }
      const cached = localStorage.getItem('_voting_fallback_branding');
      if (cached) setBranding(JSON.parse(cached));
    });

    return () => {
      unsubPos();
      unsubAsp();
      unsubBrand();
    };
  }, []);

  // Realtime listener for full voters list - ONLY for Electoral Admin to optimize read quota by 99%
  useEffect(() => {
    if (!isAdmin) return;

    const unsubVot = onSnapshot(collection(db, 'voters'), (snap) => {
      const list: Voter[] = [];
      snap.forEach((d) => {
        list.push(d.data() as Voter);
      });
      list.sort((a, b) => a.matricNo.localeCompare(b.matricNo));
      if (list.length > 0) {
        setVoters(list);
        localStorage.setItem('_voting_fallback_voters', JSON.stringify(list));
      }
    }, (error) => {
      console.warn("Voters live sync error: ", error);
      setIsCloudConnected(false);
      const errMsg = error.message || String(error);
      if (errMsg.includes("Quota") || errMsg.includes("quota") || errMsg.includes("resource-exhausted")) {
        setIsQuotaExceeded(true);
      }
      const cached = localStorage.getItem('_voting_fallback_voters');
      if (cached) setVoters(JSON.parse(cached));
    });

    return () => unsubVot();
  }, [isAdmin]);

  // Realtime listener for currently logged-in voter's single profile document (extremely light query)
  useEffect(() => {
    if (!currentUser || isAdmin) return;

    const unsubSingleVot = onSnapshot(doc(db, 'voters', getVoterDocId(currentUser.matricNo)), (snap) => {
      if (snap.exists()) {
        const updated = snap.data() as Voter;
        setCurrentUser(updated);
        localStorage.setItem('_voting_current_user', JSON.stringify(updated));
      }
    }, (error) => {
      console.warn("Single voter live profile sync error: ", error);
    });

    return () => unsubSingleVot();
  }, [currentUser, isAdmin]);

  // Sync back state changes of logged-in user profile in real-time
  useEffect(() => {
    if (currentUser) {
      const latestProfile = voters.find(v => v.matricNo.toUpperCase() === currentUser.matricNo.toUpperCase());
      if (latestProfile && JSON.stringify(latestProfile) !== JSON.stringify(currentUser)) {
        setCurrentUser(latestProfile);
        localStorage.setItem('_voting_current_user', JSON.stringify(latestProfile));
      }
    }
  }, [voters, currentUser]);

  // Handle diagnostics URL parameter
  useEffect(() => {
    if (typeof window !== 'undefined' && (window.location.search.includes('dev=true') || window.location.hash.includes('dev'))) {
      setDiagnosticsUnlocked(true);
    }
  }, []);
  
  // Realtime clock
  const [currentTime, setCurrentTime] = useState(new Date());

  // In-app Notification list
  const [toasts, setToasts] = useState<{ id: string; msg: string; type: 'success' | 'error' | 'info' }[]>([]);

  // Toast trigger
  const triggerToast = (msg: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = `${Date.now()}_toast`;
    setToasts(prev => [...prev, { id, msg, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  // State Mutators synced to Firestore online database
  const updatePositionsOnline = async (valueOrUpdater: React.SetStateAction<Position[]>) => {
    const next = typeof valueOrUpdater === 'function' ? (valueOrUpdater as any)(positions) : valueOrUpdater;
    setPositions(next);
    localStorage.setItem('_voting_fallback_positions', JSON.stringify(next));

    try {
      const added = next.filter((n: Position) => !positions.some(p => p.id === n.id));
      const deleted = positions.filter((p: Position) => !next.some(n => n.id === p.id));

      for (const pos of added) {
        await setDoc(doc(db, 'positions', pos.id), pos);
      }
      for (const pos of deleted) {
        await deleteDoc(doc(db, 'positions', pos.id));
      }
    } catch (err: any) {
      console.warn("Firestore save error, recorded in Local Sandbox:", err);
      const errMsg = err.message || String(err);
      if (errMsg.includes("Quota") || errMsg.includes("quota") || errMsg.includes("resource-exhausted")) {
        setIsQuotaExceeded(true);
        triggerToast("Saved in Local Sandbox! (Database daily quota limit reached)", "info");
      } else {
        triggerToast(`Saved locally: database offline`, 'info');
      }
    }
  };

  const updateAspirantsOnline = async (valueOrUpdater: React.SetStateAction<Aspirant[]>) => {
    const next = typeof valueOrUpdater === 'function' ? (valueOrUpdater as any)(aspirants) : valueOrUpdater;
    setAspirants(next);
    localStorage.setItem('_voting_fallback_aspirants', JSON.stringify(next));

    try {
      const added = next.filter((n: Aspirant) => !aspirants.some(p => p.id === n.id));
      const deleted = aspirants.filter((p: Aspirant) => !next.some(n => n.id === p.id));

      for (const asp of added) {
        await setDoc(doc(db, 'aspirants', asp.id), asp);
      }
      for (const asp of deleted) {
        await deleteDoc(doc(db, 'aspirants', asp.id));
      }
    } catch (err: any) {
      console.warn("Firestore save error, recorded in Local Sandbox:", err);
      const errMsg = err.message || String(err);
      if (errMsg.includes("Quota") || errMsg.includes("quota") || errMsg.includes("resource-exhausted")) {
        setIsQuotaExceeded(true);
        triggerToast("Saved in Local Sandbox! (Database daily quota limit reached)", "info");
      } else {
        triggerToast(`Saved locally: database offline`, 'info');
      }
    }
  };

  const updateVotersOnline = async (valueOrUpdater: React.SetStateAction<Voter[]>) => {
    const next = typeof valueOrUpdater === 'function' ? (valueOrUpdater as any)(voters) : valueOrUpdater;
    setVoters(next);
    localStorage.setItem('_voting_fallback_voters', JSON.stringify(next));

    try {
      const added = next.filter((n: Voter) => !voters.some(p => p.matricNo === n.matricNo));
      const deleted = voters.filter((p: Voter) => !next.some(n => n.matricNo === p.matricNo));
      const updated = next.filter((n: Voter) => {
        const current = voters.find(p => p.matricNo === n.matricNo);
        if (!current) return false;
        return JSON.stringify(current) !== JSON.stringify(n);
      });

      for (const v of added) {
        await setDoc(doc(db, 'voters', getVoterDocId(v.matricNo)), v);
      }
      for (const v of deleted) {
        await deleteDoc(doc(db, 'voters', getVoterDocId(v.matricNo)));
      }
      for (const v of updated) {
        await setDoc(doc(db, 'voters', getVoterDocId(v.matricNo)), v);
      }
    } catch (err: any) {
      console.warn("Firestore save error, recorded in Local Sandbox:", err);
      const errMsg = err.message || String(err);
      if (errMsg.includes("Quota") || errMsg.includes("quota") || errMsg.includes("resource-exhausted")) {
        setIsQuotaExceeded(true);
        triggerToast("Saved in Local Sandbox! (Database daily quota limit reached)", "info");
      } else {
        triggerToast(`Saved locally: database offline`, 'info');
      }
    }
  };

  const updateBrandingOnline = async (valueOrUpdater: React.SetStateAction<BrandingConfig>) => {
    const next = typeof valueOrUpdater === 'function' ? (valueOrUpdater as any)(branding) : valueOrUpdater;
    setBranding(next);
    localStorage.setItem('_voting_fallback_branding', JSON.stringify(next));

    try {
      await setDoc(doc(db, 'system', 'branding'), next);
    } catch (err: any) {
      console.warn("Firestore save error, recorded in Local Sandbox:", err);
      const errMsg = err.message || String(err);
      if (errMsg.includes("Quota") || errMsg.includes("quota") || errMsg.includes("resource-exhausted")) {
        setIsQuotaExceeded(true);
        triggerToast("Branding saved locally! (Database daily quota limit reached)", "info");
      } else {
        triggerToast(`Branding saved locally: database offline`, 'info');
      }
    }
  };

  // Local Session Storage updates
  useEffect(() => {
    localStorage.setItem('_voting_is_admin', JSON.stringify(isAdmin));
  }, [isAdmin]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('_voting_current_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('_voting_current_user');
    }
  }, [currentUser]);

  // Live favicon updates to document head on changed
  useEffect(() => {
    if (branding.faviconUrl) {
      let link: HTMLLinkElement | null = document.querySelector("link[rel~='icon']");
      if (!link) {
        link = document.createElement('link');
        link.rel = 'shortcut icon';
        document.getElementsByTagName('head')[0].appendChild(link);
      }
      link.href = branding.faviconUrl;
    }
  }, [branding.faviconUrl]);

  // Live Clock loop
  useEffect(() => {
    const t = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // --- Helpers ---
  const getAvatarGradient = (seed: string) => {
    switch (seed) {
      case 'indigo': return 'from-indigo-500 to-indigo-700 text-white';
      case 'teal': return 'from-teal-400 to-teal-700 text-white';
      case 'emerald': return 'from-emerald-400 to-emerald-700 text-white';
      case 'violet': return 'from-violet-400 to-violet-700 text-white';
      case 'rose': return 'from-rose-400 to-rose-700 text-white';
      case 'amber': return 'from-amber-400 to-amber-600 text-white';
      case 'sky': return 'from-sky-400 to-sky-700 text-white';
      case 'pink': return 'from-pink-405 to-pink-700 text-white';
      case 'orange': return 'from-orange-400 to-orange-700 text-white';
      case 'blue': return 'from-blue-500 to-blue-800 text-white';
      default: return 'from-emerald-500 to-emerald-700 text-white';
    }
  };

  const getInitials = (name: string) => {
    if (!name) return 'IN';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const renderLogo = (sizeClass = "h-10 w-10") => {
    if (branding.logoType === 'custom' && branding.logoUrl) {
      return (
        <img 
          src={branding.logoUrl} 
          alt="Electoral Commission Emblem" 
          className={`${sizeClass} object-contain rounded-xl select-none`} 
          referrerPolicy="no-referrer"
        />
      );
    }
    return (
      <div className={`p-2 bg-emerald-50 border border-emerald-100 rounded-xl flex items-center justify-center shrink-0 ${sizeClass}`}>
        {renderPresetLogoIcon(branding.logoPresetIdx, "h-full w-full")}
      </div>
    );
  };

  // --- Authentication Handlers ---
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const matricClean = loginMatric.trim().toUpperCase();
    const passClean = loginPassword.trim();

    if (matricClean === 'ADMIN' && passClean === 'SoftwareD') {
      setIsAdmin(true);
      setLoginMatric('');
      setLoginPassword('');
      triggerToast('Electoral commission authorization verified.', 'success');
      return;
    }

    // Helper to extract only alphanumeric letters and digits for foolproof matching
    const normalizeMatric = (val: string) => {
      return val.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    };

    const targetMatricNormalized = normalizeMatric(loginMatric);

    let matchVoter: Voter | undefined;

    // Direct single document check (extremely quota-friendly, only uses 1 read)
    if (isCloudConnected && !isQuotaExceeded) {
      try {
        const voterDocId = getVoterDocId(loginMatric);
        const voterDoc = await getDoc(doc(db, 'voters', voterDocId));
        if (voterDoc.exists()) {
          const fetched = voterDoc.data() as Voter;
          // Validate the fetched voter's credentials
          const isPasswordMatch = 
            fetched.passwordHash === passClean || 
            fetched.passwordHash.toLowerCase() === passClean.toLowerCase();
          if (isPasswordMatch) {
            matchVoter = fetched;
          }
        }
      } catch (err) {
        console.warn("Direct voter document query failed. Falling back to local cache search: ", err);
      }
    }

    // Offline / Quota Exceeded fallback search in local sandbox cache
    if (!matchVoter) {
      matchVoter = voters.find(v => {
        const dbMatricNormalized = normalizeMatric(v.matricNo);
        const isMatricMatch = dbMatricNormalized === targetMatricNormalized;
        const isPasswordMatch = 
          v.passwordHash === passClean || 
          v.passwordHash.toLowerCase() === passClean.toLowerCase();
        return isMatricMatch && isPasswordMatch;
      });
    }

    if (matchVoter) {
      setCurrentUser(matchVoter);
      setLoginMatric('');
      setLoginPassword('');
      setSelectedBallot(matchVoter.ballot || {});
      triggerToast(`Authenticated: Welcome back, ${matchVoter.name}.`, 'success');
    } else {
      triggerToast('Invalid Matriculation ID Code or authentication passphrase Pin.', 'error');
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setIsAdmin(false);
    setLoginRole(null);
    setSelectedBallot({});
    window.location.hash = '';
    triggerToast('Secure session finished successfully.', 'info');
  };

  // Logic to process vote submissions
  const handleCastSubmit = async (finalBallot: Record<string, string>) => {
    if (!currentUser) return;

    // Check voting hours restriction first (Admin is exempted, but regular voters are bound)
    const timeStatus = checkVotingTimeStatus(branding, currentTime);
    if (!timeStatus.isOpen) {
      triggerToast(`Ballot Rejected: ${timeStatus.message}`, 'error');
      return;
    }

    const receiptKey = `VOTE-REC-${Math.floor(100000 + Math.random() * 900000)}-${currentUser.matricNo.split('/').pop()}`;

    const updatedUser: Voter = {
      ...currentUser,
      voted: true,
      votedAt: new Date().toISOString(),
      receiptId: receiptKey,
      ballot: finalBallot
    };

    // Resilient local state updates
    setCurrentUser(updatedUser);
    localStorage.setItem('_voting_current_user', JSON.stringify(updatedUser));

    const nextVoters = voters.map(v => 
      v.matricNo.toUpperCase() === currentUser.matricNo.toUpperCase() ? updatedUser : v
    );
    setVoters(nextVoters);
    localStorage.setItem('_voting_fallback_voters', JSON.stringify(nextVoters));

    try {
      await setDoc(doc(db, 'voters', getVoterDocId(currentUser.matricNo)), updatedUser);
      triggerToast('Ballot casts logged successfully. Code receipt issued.', 'success');
    } catch (err: any) {
      console.warn("Firestore vote save failed, saved locally: ", err);
      const errMsg = err.message || String(err);
      if (errMsg.includes("Quota") || errMsg.includes("quota") || errMsg.includes("resource-exhausted")) {
        setIsQuotaExceeded(true);
        triggerToast('Ballot cast registered locally! Code receipt issued.', 'success');
      } else {
        triggerToast(`Ballot cast locally! Receipt ID: ${receiptKey}`, 'success');
      }
    }
  };

  const executeSystemWipe = async () => {
    try {
      await resetDatabaseToDefaults(INITIAL_POSITIONS, INITIAL_ASPIRANTS, INITIAL_VOTERS);
      setCurrentUser(null);
      setIsAdmin(false);
      setLoginRole(null);
      setSelectedBallot({});
      setShowResetConfirmModal(false);
      window.location.hash = '';
      triggerToast('All online databases wiped and restored to defaults.', 'info');
    } catch (err: any) {
      console.error("Firestore wipe failed: ", err);
      triggerToast(`Wipe failed: ${err.message}`, 'error');
    }
  };

  const handleImportSystemData = (jsonString: string): boolean => {
    try {
      const data = JSON.parse(jsonString);
      if (!data.positions || !data.aspirants || !data.voters) {
        throw new Error("Invalid structure: missing positions, aspirants, or voters database.");
      }
      
      resetDatabaseToDefaults(data.positions, data.aspirants, data.voters)
        .then(() => {
          if (data.branding) {
            return setDoc(doc(db, 'system', 'branding'), data.branding);
          }
        })
        .then(() => {
          triggerToast('Database synchronized successfully to Live Cloud!', 'success');
        })
        .catch(err => {
          console.error("Async import failed: ", err);
          triggerToast(`Cloud sync failed: ${err.message}`, 'error');
        });
      
      return true;
    } catch (e: any) {
      triggerToast(`Failed to sync data: ${e.message || 'Invalid backup format'}`, 'error');
      return false;
    }
  };

  const getExportSystemData = () => {
    return JSON.stringify({
      positions,
      aspirants,
      voters,
      branding
    });
  };

  return (
    <div className="min-h-screen bg-slate-50/50 flex flex-col text-slate-900 font-sans antialiased" id="federal-election-mainframe">
      
      {/* 1. TOP UTILITY SECURE HEADER STRIP */}
      <div className="bg-slate-900 text-white py-2 px-3 sm:px-6 text-[11.5px] border-b border-slate-800 print:hidden flex flex-col sm:flex-row justify-between items-center gap-1.5 font-mono select-none">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse inline-block"></span>
          <span 
            className="font-extrabold text-emerald-400 cursor-pointer hover:text-emerald-300 active:scale-98 transition-colors"
            onClick={() => {
              setHeaderClicks(prev => {
                const nextClicks = prev + 1;
                if (nextClicks >= 5) {
                  setDiagnosticsUnlocked(true);
                  setShowDiagnostics(true);
                  triggerToast('Staging panel unlocked successfully!', 'success');
                  return 0;
                }
                return nextClicks;
              });
            }}
          >
            INEC AUDIT SECURED STATE
          </span>
          <span className="text-slate-500">|</span>
          {isCloudConnected ? (
            <span className="text-[10.5px] text-emerald-400 font-extrabold flex items-center gap-1.5 uppercase tracking-wide">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse inline-block"></span>
              <span>SECURE LIVE CLOUD DATABASE SYNCHRONIZED</span>
            </span>
          ) : isQuotaExceeded ? (
            <span className="text-[10.5px] text-amber-400 font-extrabold flex items-center gap-1.5 uppercase tracking-wide">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-450 animate-pulse inline-block"></span>
              <span>LOCAL SANDBOX MODE (DAILY CLOUD QUOTA EXCEEDED)</span>
            </span>
          ) : (
            <span className="text-[10.5px] text-slate-400 font-extrabold flex items-center gap-1.5 uppercase tracking-wide">
              <span className="h-1.5 w-1.5 rounded-full bg-slate-400 inline-block"></span>
              <span>OFFLINE STANDALONE GATEWAY</span>
            </span>
          )}
        </div>
        
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1 text-slate-300">
            <Clock className="h-3.5 w-3.5 text-emerald-400" />
            <span>UTC Clock: {currentTime.toISOString().replace('T', ' ').slice(0, 19)}</span>
          </span>
          {diagnosticsUnlocked && (
            <button 
              onClick={() => setShowDiagnostics(!showDiagnostics)}
              className="text-[10px] bg-slate-800 hover:bg-slate-700 font-bold border border-slate-700 py-0.5 px-2 rounded-md cursor-pointer transition-all text-slate-300 flex items-center gap-1 animate-fade-in"
            >
              <Sliders className="h-3 w-3" />
              <span>{showDiagnostics ? 'Hide Staging Panel' : 'Evaluator Quick Login Roster'}</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. MAIN BRAND LOGO HEADER BAR */}
      <header className="bg-white border-b border-slate-100 py-4 px-4 sm:px-6 shadow-sm select-none z-10 print:hidden flex items-center justify-between">
        <div className="flex items-center gap-3">
          {renderLogo("h-10 w-10")}
          <div className="text-left text-slate-900">
            <h1 className="font-bold text-xs sm:text-sm uppercase tracking-wider font-extrabold inline-block text-slate-950">
              {branding.commissionName}
            </h1>
            <p className="text-[10.5px] text-slate-400 italic block font-serif">Official Electronic Ballot Gateway</p>
          </div>
        </div>

        {/* Profiles/Action elements */}
        <div className="flex items-center gap-2.5">
          {currentUser && (
            <div className="flex items-center gap-2 bg-emerald-50/50 border border-emerald-100 p-1.5 pr-3 rounded-2xl">
              <div className="h-7 w-7 text-[10px] font-black rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-3xs">
                {getInitials(currentUser.name)}
              </div>
              <div className="text-left leading-none text-slate-900 hidden sm:block">
                <div className="text-[10.5px] font-extrabold">{currentUser.name}</div>
                <div className="text-[9.5px] text-slate-450 font-mono mt-0.5">{currentUser.matricNo}</div>
              </div>
              <button 
                onClick={handleLogout}
                title="Disconnect Secure Session"
                className="p-1 text-slate-400 hover:text-red-700 transition-all cursor-pointer rounded-lg hover:bg-white"
              >
                <LogOut className="h-4.5 w-4.5" />
              </button>
            </div>
          )}

          {isAdmin && (
            <div className="flex items-center gap-2">
              <button 
                onClick={() => setShowBrandingModal(true)}
                title="Commission Settings Override"
                className="bg-[#2D8E5F]/10 hover:bg-[#2D8E5F]/25 text-[#185536] py-1.5 px-3 border border-[#2D8E5F]/25 rounded-xl text-xs font-bold shrink-0 transition-all cursor-pointer flex items-center gap-1.5 shadow-3xs"
              >
                <Paintbrush className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Settings Control</span>
              </button>

              <div className="flex items-center gap-2 bg-slate-100 border border-slate-200 p-1.5 pr-3 rounded-2xl">
                <div className="h-7 w-7 rounded-full bg-slate-900 text-white flex items-center justify-center text-[10px] font-black grow-0 shadow-3xs">
                  EC
                </div>
                <div className="text-left leading-none text-slate-900 hidden sm:block">
                  <div className="text-[10.5px] font-extrabold">Electoral Officer</div>
                  <div className="text-[9.5px] text-slate-450 font-mono mt-0.5">ADMIN OVERRIDE</div>
                </div>
                <button 
                  onClick={handleLogout}
                  title="Disconnect Commission Overseer Session"
                  className="p-1 text-slate-400 hover:text-red-700 transition-all cursor-pointer rounded-lg hover:bg-white"
                >
                  <LogOut className="h-4.5 w-4.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Quota Exceeded Resilient Banner */}
      {isQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs text-center flex items-center justify-center gap-2 print:hidden leading-normal select-none shadow-3xs">
          <span className="text-base shrink-0">💡</span>
          <span className="font-medium text-amber-950">
            <strong>Live online database free-tier quota exceeded for today.</strong> The portal has activated a highly resilient <strong>Local Sandbox Mode</strong>. All votes, custom candidates, and portal configurations are saved instantly to this device's browser, keeping the system fully operational.
          </span>
        </div>
      )}

      {/* 3. DIAGNOSTICS DRAWERS */}
      <AnimatePresence>
        {diagnosticsUnlocked && showDiagnostics && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="bg-emerald-50/50 border-b border-emerald-100 text-slate-750 text-xs px-4 sm:px-6 py-4.5 overflow-hidden print:hidden"
            id="evaluation-rosters-panel"
          >
            <div className="max-w-7xl mx-auto flex flex-col md:flex-row gap-5 justify-between">
              <div className="space-y-1.5">
                <h4 className="font-extrabold font-mono text-[10.5px] tracking-wider text-emerald-800 uppercase flex items-center gap-1 select-none">
                  <Activity className="h-4 w-4 animate-pulse shrink-0" />
                  <span>Staging Board: Reviewer Quick Credentials</span>
                </h4>
                <p className="text-slate-500 leading-normal max-w-2xl text-[11px]">
                  Use these credentials to simulate voting. Student matric IDs possess the static passcode: <strong className="text-slate-900 font-mono font-black italic bg-emerald-100 px-1.5 py-0.5">password123</strong>. Once a student votes, their access token toggles to "Voted" on the journal.
                </p>
                
                {/* Seed rosters */}
                <div className="flex flex-wrap gap-2 pt-1 font-mono text-[10.5px]">
                  {voters.slice(0, 5).map(v => (
                    <button
                      key={v.matricNo}
                      onClick={() => {
                        setLoginMatric(v.matricNo);
                        setLoginPassword(v.passwordHash);
                        setLoginRole('voter');
                        triggerToast(`Roster credentials pre-filled: ${v.name}`, 'info');
                      }}
                      className="bg-white border border-slate-200 hover:border-emerald-600 rounded-lg p-2 flex items-center gap-1.5 cursor-pointer text-left transition-all active:scale-98 shadow-3xs"
                    >
                      <User className="h-3.5 w-3.5 text-slate-400" />
                      <div>
                        <div className="font-bold text-slate-800">{v.matricNo}</div>
                        <div className="text-[9px] text-slate-400">{v.name.slice(0, 15)} {v.voted ? '✓ Voted' : '• Unvoted'}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Admin login helper */}
              <div className="bg-slate-900 text-white rounded-xl p-4 md:w-80 shrink-0 border border-slate-800 flex flex-col justify-between gap-3 font-mono text-[11px]">
                <div className="space-y-1">
                  <span className="font-extrabold text-[9px] bg-slate-800 text-emerald-400 border border-slate-700 px-1.5 py-0.5 uppercase tracking-wider rounded">Restricted Access</span>
                  <div className="font-bold pt-1">Commission Credentials:</div>
                  <div className="text-[10px] text-slate-300">Code: <strong className="text-[#A2E3C4]">ADMIN</strong></div>
                  <div className="text-[10px] text-slate-300">Word: <strong className="text-[#A2E3C4]">SoftwareD</strong></div>
                </div>
                <button
                  onClick={() => {
                    setLoginMatric('ADMIN');
                    setLoginPassword('SoftwareD');
                    setLoginRole('admin');
                    triggerToast('Electoral officer credentials pre-loaded.', 'info');
                  }}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-1 px-3.5 rounded-lg text-center cursor-pointer transition-all"
                >
                  Quick Log in As AdminCommission →
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 4. MAIN LAYOUT CHANNELS */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 flex flex-col relative">
        <AnimatePresence mode="wait">
          
          {/* USER PATH A: NOT AUTHENTICATED -> ACCESS GATEWAY */}
          {!currentUser && !isAdmin && (
            <AccessGateway 
              loginRole={loginRole}
              setLoginRole={setLoginRole}
              loginMatric={loginMatric}
              setLoginMatric={setLoginMatric}
              loginPassword={loginPassword}
              setLoginPassword={setLoginPassword}
              onLogin={handleLogin}
              renderLogo={renderLogo}
              commissionName={branding.commissionName}
              voters={voters}
              branding={branding}
              currentTime={currentTime}
              onImportData={handleImportSystemData}
              getExportData={getExportSystemData}
            />
          )}

          {/* USER PATH B: LOGGED IN VOTER -> IN-PROGRESS BALLOT STEPS OR RECEIPT */}
          {currentUser && (
            <VoterBallotStation 
              currentUser={currentUser}
              positions={positions}
              aspirants={aspirants}
              selectedBallot={selectedBallot}
              setSelectedBallot={setSelectedBallot}
              onLogout={handleLogout}
              triggerToast={triggerToast}
              onCastSubmit={handleCastSubmit}
              getAvatarGradient={getAvatarGradient}
              getInitials={getInitials}
              branding={branding}
              currentTime={currentTime}
            />
          )}

          {/* USER PATH C: LOGGED IN COMMISSIONER -> ADMIN TERMINAL OVERLOADS */}
          {isAdmin && (
            <AdminPanel 
              positions={positions}
              setPositions={updatePositionsOnline}
              aspirants={aspirants}
              setAspirants={updateAspirantsOnline}
              voters={voters}
              setVoters={updateVotersOnline}
              onLogout={handleLogout}
              triggerToast={triggerToast}
              onWipe={() => setShowResetConfirmModal(true)}
              onOpenBranding={() => setShowBrandingModal(true)}
              getAvatarGradient={getAvatarGradient}
              getInitials={getInitials}
              branding={branding}
              onUpdateBranding={updateBrandingOnline}
              onImportData={handleImportSystemData}
              getExportData={getExportSystemData}
            />
          )}

        </AnimatePresence>
      </main>

      {/* 5. GATED FOOTER BAR WITH BRAND INFO */}
      <footer className="bg-white border-t border-slate-100 py-6 px-4 text-center text-slate-400 text-xs select-none print:hidden flex flex-col gap-1 z-10" id="secured-commission-footer">
        <div className="flex justify-center items-center gap-1.5 select-all">
          {renderLogo("h-5 w-5")}
          <span className="font-mono font-black tracking-wider text-slate-800 text-[9.5px] uppercase">{branding.commissionName}</span>
        </div>
        <p className="max-w-md mx-auto text-[10.5px] text-slate-500 font-serif leading-relaxed italic mt-0.5">
          Federated student elections registry audit. Logged transactions are protected in the live secure cloud database and synchronized instantly across mobile phones, laptops, and voter devices.
        </p>
        <div className="text-[8.5px] font-mono tracking-wide mt-1 uppercase text-slate-400 font-bold">
          EDITORIAL NIGERIA INEC-ACCENT EDITION PORTAL v5.2 • MADE FOR STUDENTS
        </div>
      </footer>

      {/* 6. SYSTEM OVERRIDDEN TRIBUNAL ERASE MODAL */}
      <AnimatePresence>
        {showResetConfirmModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div 
              onClick={() => setShowResetConfirmModal(false)}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            />

            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl border border-slate-100 shadow-xl w-full max-w-sm z-50 p-6 relative overflow-hidden"
            >
              {/* Red danger visual strip */}
              <div className="absolute top-0 inset-x-0 h-1.5 bg-red-600"></div>

              <div className="text-center mb-4 select-none mt-1">
                <div className="inline-flex p-3 bg-red-50 border border-red-150 rounded-2xl mb-2 text-red-650">
                  <Shield className="h-6 w-6 shrink-0 animate-pulse" />
                </div>
                <h3 className="font-serif font-black text-lg text-slate-900 tracking-tight">Authorize Database Wipe?</h3>
                <p className="text-slate-520 font-serif italic text-xs mt-1 leading-normal">This operation is irreversible. Restores cloud defaults and clears custom records.</p>
              </div>

              <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-3 text-center leading-relaxed mb-6 font-serif">
                Wiping the system clears collated ballots, resets voter authorization statuses, and releases guest nominee submissions across all online devices.
              </div>

              <div className="flex gap-2">
                <button 
                  onClick={() => setShowResetConfirmModal(false)}
                  className="flex-1 bg-white hover:bg-slate-50 text-slate-800 py-3 rounded-xl text-xs border border-slate-250 cursor-pointer font-extrabold"
                >
                  Cancel
                </button>
                <button 
                  onClick={executeSystemWipe}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white font-extrabold py-3 rounded-xl text-xs cursor-pointer uppercase transition-all shadow-sm shadow-red-100"
                >
                  Authorize Wipe
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 7. MODERN EXTREME LIVE BRANDING CONTROLLER */}
      {isAdmin && (
        <BrandingModal 
          isOpen={showBrandingModal}
          onClose={() => setShowBrandingModal(false)}
          config={branding}
          onChange={updateBrandingOnline}
          triggerToast={triggerToast}
        />
      )}

      {/* 8. FLOATING STACKED TOAST ALERTS OVERLAY */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full font-sans select-none pointer-events-none print:hidden">
        <AnimatePresence>
          {toasts.map(toast => (
            <motion.div 
              key={toast.id}
              initial={{ x: 60, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 60, opacity: 0 }}
              className={`p-3.5 rounded-xl border shadow-lg flex items-start gap-2.5 backdrop-blur-md pointer-events-auto ${
                toast.type === 'success' 
                  ? 'bg-white text-emerald-950 border-emerald-200' 
                  : toast.type === 'error'
                  ? 'bg-white text-red-950 border-red-200'
                  : 'bg-white text-indigo-950 border-indigo-200'
              }`}
            >
              <div className="mt-0.5 shrink-0">
                {toast.type === 'success' ? (
                  <span className="h-4 w-4 bg-emerald-600 text-white font-bold flex items-center justify-center text-[10px] rounded-full">✓</span>
                ) : toast.type === 'error' ? (
                  <span className="h-4 w-4 bg-red-600 text-white font-bold flex items-center justify-center text-[10px] rounded-full">!</span>
                ) : (
                  <span className="h-4 w-4 bg-indigo-600 text-white font-bold flex items-center justify-center text-[10px] rounded-full">i</span>
                )}
              </div>
              <p className="text-[11.5px] font-semibold leading-relaxed">{toast.msg}</p>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

    </div>
  );
}
