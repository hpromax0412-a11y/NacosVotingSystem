import React, { useEffect, useState } from 'react';
import { 
  Vote, 
  Lock, 
  User, 
  Fingerprint, 
  Shield, 
  ArrowRight, 
  Settings, 
  Sparkles, 
  Palette,
  Search,
  Info,
  X,
  Database,
  RefreshCw,
  Upload,
  Download,
  Copy,
  Clock
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Voter } from '../types';
import { checkVotingTimeStatus } from '../utils/time';

interface AccessGatewayProps {
  loginRole: 'voter' | 'admin' | null;
  setLoginRole: (role: 'voter' | 'admin' | null) => void;
  loginMatric: string;
  setLoginMatric: (val: string) => void;
  loginPassword: string;
  setLoginPassword: (val: string) => void;
  onLogin: (e: React.FormEvent) => void;
  renderLogo: (size?: string) => React.ReactNode;
  commissionName: string;
  voters?: Voter[];
  branding?: any;
  currentTime?: Date;
  onImportData?: (json: string) => boolean;
  getExportData?: () => string;
}

export default function AccessGateway({
  loginRole,
  setLoginRole,
  loginMatric,
  setLoginMatric,
  loginPassword,
  setLoginPassword,
  onLogin,
  renderLogo,
  commissionName,
  voters = [],
  branding,
  currentTime,
  onImportData,
  getExportData
}: AccessGatewayProps) {
  const [showVoterLookup, setShowVoterLookup] = useState(false);
  const [lookupSearch, setLookupSearch] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  const timeStatus = (branding && currentTime) 
    ? checkVotingTimeStatus(branding, currentTime) 
    : { isOpen: true, message: "", code: "open" as const };
  
  // Watch hashes and sync with role state to implement actual separate links!
  useEffect(() => {
    const handleHash = () => {
      const h = window.location.hash;
      if (h === '#voter') {
        setLoginRole('voter');
      } else if (h === '#admin') {
        setLoginRole('admin');
      } else if (h === '') {
        setLoginRole(null);
      }
    };
    
    // Initial mount check
    handleHash();
    
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, [setLoginRole]);

  // Navigate sets state & updates URL hashes live!
  const selectRole = (role: 'voter' | 'admin' | null) => {
    setLoginRole(role);
    if (role === 'voter') {
      window.location.hash = '#voter';
    } else if (role === 'admin') {
      window.location.hash = '#admin';
    } else {
      window.location.hash = '';
    }
  };

  return (
    <div className="w-full flex-1 flex flex-col items-center justify-center py-6 sm:py-12 px-4" id="access-gateway-container">
      
      {/* 1. SECTOR SELECTOR LANDING PANEL */}
      {loginRole === null ? (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -15 }}
          className="max-w-4xl w-full space-y-8"
        >
          {/* Main Title Banner */}
          <div className="text-center space-y-3">
            <div className="inline-flex items-center justify-center mb-0.5 select-none">
              {renderLogo("h-16 w-16")}
            </div>
            
            <h1 className="text-3xl md:text-4xl font-serif font-black text-slate-900 tracking-tight max-w-2xl mx-auto uppercase leading-tight select-none">
              {commissionName}
            </h1>
            <p className="text-slate-500 font-serif italic text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
              Certified electronic student consensus assembly. Please choose your portal pathway below to proceed.
            </p>

            {!timeStatus.isOpen && (
              <div className="max-w-xl mx-auto bg-amber-50 border border-amber-200 rounded-2xl p-4 flex gap-3 text-left shadow-3xs animate-fadeIn">
                <Clock className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="font-extrabold text-[11px] font-mono uppercase tracking-wider text-amber-800">
                    VOTING PORTAL TEMPORARILY LOCKED
                  </h4>
                  <p className="text-[11.5px] font-medium leading-relaxed text-amber-950">
                    {timeStatus.message} Student voters can still log in to review candidate manifestos or fetch printable receipts, but the ballot box remains locked until the scheduled hours.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Cards Split view: Student Voter Gateway vs Commission Desk Override */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-3">
            
            {/* Card A: Voter Gateway */}
            <div 
              onClick={() => selectRole('voter')}
              className="bg-white rounded-2xl border border-slate-100 hover:border-emerald-600/35 p-6 sm:p-8 cursor-pointer shadow-lg shadow-slate-100/50 hover:shadow-emerald-100/30 transition-all duration-300 transform hover:-translate-y-1 group flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="h-12 w-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center shadow-3xs group-hover:bg-emerald-600 group-hover:text-white transition-all">
                  <Vote className="h-6 w-6" />
                </div>
                
                <div className="space-y-1">
                  <h3 className="font-bold text-lg text-slate-900 flex items-center gap-1.5">
                    <span>Student Voter Gate</span>
                    <span className="text-[9px] bg-emerald-50 text-emerald-700 font-mono tracking-wider font-extrabold px-1.5 py-0.5 border border-emerald-100 uppercase">
                      ONLINE
                    </span>
                  </h3>
                  <p className="text-[12.5px] text-slate-500 font-serif italic leading-relaxed">
                    Access your secure, isolated e-ballot registry using your institutional matriculation ID code and secret passphrase.
                  </p>
                </div>

                <ul className="text-xs text-slate-400 space-y-1.5 pt-2">
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 inline-block"></span>
                    <span>Multi-office candidate review cards</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 inline-block"></span>
                    <span>100% anonymized transactional voting hashes</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 inline-block"></span>
                    <span>Printable ballot slip confirmation receipt</span>
                  </li>
                </ul>
              </div>

              <div className="pt-6">
                <div className="w-full bg-emerald-50 text-emerald-800 py-3 px-4 rounded-xl font-mono text-[10px] tracking-wider uppercase font-bold flex items-center justify-center gap-2 group-hover:bg-emerald-600 group-hover:text-white transition-all border border-emerald-100/30 shadow-3xs">
                  <span>Enter Student Ballot Area</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                </div>
              </div>
            </div>

            {/* Card B: Admin Committee Terminal Gateway */}
            <div 
              onClick={() => selectRole('admin')}
              className="bg-white rounded-2xl border border-slate-100 hover:border-slate-800/30 p-6 sm:p-8 cursor-pointer shadow-lg shadow-slate-100/50 hover:shadow-slate-300/30 transition-all duration-300 transform hover:-translate-y-1 group flex flex-col justify-between"
            >
              <div className="space-y-4">
                <div className="h-12 w-12 rounded-2xl bg-slate-100 text-slate-800 flex items-center justify-center shadow-3xs group-hover:bg-slate-900 group-hover:text-white transition-all">
                  <Settings className="h-6 w-6" />
                </div>
                
                <div className="space-y-1">
                  <h3 className="font-bold text-lg text-slate-900 flex items-center gap-1.5">
                    <span>Electoral Commission Port</span>
                    <span className="text-[9px] bg-slate-100 text-slate-700 font-mono tracking-wider font-extrabold px-1.5 py-0.5 border border-slate-200 uppercase">
                      RESTRICTED
                    </span>
                  </h3>
                  <p className="text-[12.5px] text-slate-500 font-serif italic leading-relaxed">
                    Electoral administrators and monitors portal to review tallies, certify new aspirants, parse guest CSV rosters, and monitor live election stats.
                  </p>
                </div>

                <ul className="text-xs text-slate-400 space-y-1.5 pt-2">
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-slate-500 inline-block"></span>
                    <span>Real-time percentages & dynamic progress bars</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-slate-500 inline-block"></span>
                    <span>Direct voter roster bulk CSV import parsers</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-slate-500 inline-block"></span>
                    <span>Certified nominees filing and emergency overrides</span>
                  </li>
                </ul>
              </div>

              <div className="pt-6">
                <div className="w-full bg-slate-100 text-slate-800 py-3 px-4 rounded-xl font-mono text-[10px] tracking-wider uppercase font-bold flex items-center justify-center gap-2 group-hover:bg-slate-900 group-hover:text-white transition-all border border-slate-150 shadow-3xs">
                  <span>Enter Commission Central</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                </div>
              </div>
            </div>

          </div>

          {/* Removed Branding Customizer from general public view */}


          {/* Removed database sync/import utility block from public view */}

        </motion.div>
      ) : (
        
        // 2. DETAILED SEPARATE ENTRY CREDENTIAL GATE
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="max-w-md w-full bg-white border border-slate-100 p-6 sm:p-8 rounded-2xl shadow-xl shadow-slate-100/50 relative overflow-hidden"
        >
          {/* Left vertical visual color strip depending on type */}
          <div className={`absolute top-0 inset-x-0 h-1.5 ${loginRole === 'voter' ? 'bg-emerald-600' : 'bg-slate-900'}`}></div>

          {/* Core Header info */}
          <div className="text-center mb-6 mt-1 select-none">
            <div className={`inline-flex p-3 rounded-2xl mb-4 border ${
              loginRole === 'voter' 
                ? 'bg-emerald-50/50 border-emerald-100 text-emerald-700' 
                : 'bg-slate-55 border-slate-200 text-slate-800'
            }`}>
              {loginRole === 'voter' ? <Vote className="h-7 w-7" /> : <Lock className="h-7 w-7" />}
            </div>
            
            <h2 className="text-2xl font-serif font-black text-slate-900 tracking-tight">
              {loginRole === 'voter' ? 'Student Voter Registry' : 'Commission Desk Port'}
            </h2>
            <p className="text-slate-520 font-serif italic text-xs mt-1 max-w-xs mx-auto leading-normal">
              {loginRole === 'voter' 
                ? 'Please input your institutional matriculation ID code and security release key.' 
                : 'Enter Electoral Administrator passcode overrides to review polling data logs.'
              }
            </p>
          </div>

          {loginRole === 'voter' && !timeStatus.isOpen && (
            <div className="mb-4 bg-amber-50 border border-amber-200 rounded-xl p-3.5 flex gap-2.5 text-left text-[11.5px] leading-relaxed text-amber-900 animate-fadeIn">
              <Clock className="h-4.5 w-4.5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-extrabold uppercase text-[10px] tracking-wider block text-amber-950 mb-0.5">Ballot Box Locked</span>
                {timeStatus.message}
              </div>
            </div>
          )}

          {/* Form */}
          <form onSubmit={onLogin} className="space-y-4" id="credentials-login-form">
            <div>
              <label className="block text-[10px] font-mono font-bold text-slate-500 tracking-wider uppercase mb-1.5" htmlFor="field-matric">
                {loginRole === 'voter' ? 'Student Matriculation ID Code' : 'Administrator Username Code'}
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <User className="h-4 w-4" />
                </span>
                <input 
                  id="field-matric"
                  type="text"
                  placeholder={loginRole === 'voter' ? 'e.g. FED/CS/2026/0001' : 'e.g. ADMIN'}
                  value={loginMatric}
                  onChange={(e) => setLoginMatric(e.target.value)}
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck="false"
                  autoComplete="off"
                  className="w-full pl-9 pr-4 py-3 bg-slate-50 border border-slate-200 focus:bg-white rounded-xl focus:ring-1 focus:ring-slate-900 text-xs text-slate-950 focus:outline-hidden"
                  required
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="block text-[10px] font-mono font-bold text-slate-500 tracking-wider uppercase" htmlFor="field-pass">
                  {loginRole === 'voter' ? 'Security Pin Passkey Credentials' : 'Officer Command Passphrase'}
                </label>
                <span className="text-[8px] font-mono text-slate-400 tracking-widest bg-slate-50 border border-slate-150 px-1 rounded uppercase">cipher lock</span>
              </div>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Lock className="h-4 w-4" />
                </span>
                <input 
                  id="field-pass"
                  type="password"
                  placeholder="••••••••••••"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck="false"
                  className="w-full pl-9 pr-4 py-3 bg-slate-50 border border-slate-200 focus:bg-white rounded-xl focus:ring-1 focus:ring-slate-900 text-xs text-slate-950 focus:outline-hidden"
                  required
                />
              </div>
            </div>





            <button 
              type="submit"
              className={`w-full py-3 rounded-xl font-mono text-xs tracking-wider uppercase font-extrabold cursor-pointer transition-all flex items-center justify-center gap-2 mt-6 shadow-sm border ${
                loginRole === 'voter' 
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600 shadow-emerald-100' 
                  : 'bg-slate-900 hover:bg-slate-800 text-white border-slate-900 shadow-slate-150'
              }`}
              id="login-trigger-button"
            >
              <Fingerprint className="h-4 w-4 text-slate-350 shrink-0 animate-pulse" />
              <span>{loginRole === 'voter' ? 'Authorize Ballot Entry' : 'Verify Officer Passphrase'}</span>
            </button>
          </form>

          {/* Switch paths links */}
          <div className="mt-6 pt-4 border-t border-slate-100 flex flex-col gap-2 text-center text-xs">
            <button 
              onClick={() => selectRole(null)}
              className="text-slate-450 hover:text-slate-700 cursor-pointer transition-all"
            >
              ← Back to Portal Pathways Selection
            </button>
            <button 
              onClick={() => selectRole(loginRole === 'voter' ? 'admin' : 'voter')}
              className="text-slate-800 hover:text-emerald-700 font-bold cursor-pointer transition-all"
            >
              {loginRole === 'voter' ? 'Requires electoral committee access? Switch to Admin Port »' : 'Are you a Student? Switch to Voter Ballot Entry »'}
            </button>
          </div>

          <div className="mt-6 pt-4.5 border-t border-slate-100 flex items-center justify-center gap-1.5 text-slate-400 select-none">
            <Shield className="h-4 w-4 text-slate-500 shrink-0" />
            <span className="text-[8.5px] font-mono font-bold tracking-wider uppercase text-slate-400">STANDALONE ENCRYPTED ENROLLMENT SECURED</span>
          </div>

        </motion.div>
      )}

    </div>
  );
}
