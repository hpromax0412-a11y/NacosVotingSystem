import React, { useState, useRef } from 'react';
import { 
  X, 
  Upload, 
  Globe, 
  Shield, 
  Vote, 
  Award, 
  Fingerprint, 
  Users, 
  Sparkles, 
  Palette,
  FileImage,
  Paintbrush
} from 'lucide-react';

export interface BrandingConfig {
  commissionName: string;
  logoUrl: string;
  logoType: 'preset' | 'custom';
  logoPresetIdx: number;
  faviconUrl: string;
  // Voting Time Limit configurations:
  timeRestrictionEnabled?: boolean;
  votingStartTime?: string; // HH:MM
  votingEndTime?: string; // HH:MM
}

interface BrandingModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: BrandingConfig;
  onChange: (newConfig: BrandingConfig) => void;
  triggerToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const renderPresetLogoIcon = (idx: number, className = "h-6 w-6") => {
  switch (idx) {
    case 0:
      return <Shield className={`${className} text-emerald-600`} />;
    case 1:
      return <Vote className={`${className} text-indigo-600`} />;
    case 2:
      return <Award className={`${className} text-amber-600`} />;
    case 3:
      return <Fingerprint className={`${className} text-teal-600`} />;
    case 4:
      return <Users className={`${className} text-sky-600`} />;
    default:
      return <Shield className={`${className} text-emerald-600`} />;
  }
};

export const PRESET_LABELS = [
  "National Guard Shield",
  "Ballot Box Stamp",
  "Golden Laurel Crest",
  "Electronic Fingerprint",
  "Campus General Roster"
];

export default function BrandingModal({ isOpen, onClose, config, onChange, triggerToast }: BrandingModalProps) {
  const [activeTab, setActiveTab] = useState<'details' | 'presets' | 'upload'>('details');
  const [logoInput, setLogoInput] = useState(config.logoUrl);
  const [faviconInput, setFaviconInput] = useState(config.faviconUrl);
  const [commNameInput, setCommNameInput] = useState(config.commissionName);
  const [timeRestrictionEnabled, setTimeRestrictionEnabled] = useState(config.timeRestrictionEnabled || false);
  const [votingStartTime, setVotingStartTime] = useState(config.votingStartTime || '11:00');
  const [votingEndTime, setVotingEndTime] = useState(config.votingEndTime || '13:00');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const favInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleApply = () => {
    if (!commNameInput.trim()) {
      triggerToast('Commission title cannot be completely blank.', 'error');
      return;
    }
    onChange({
      commissionName: commNameInput.trim(),
      logoUrl: logoInput,
      logoType: config.logoType,
      logoPresetIdx: config.logoPresetIdx,
      faviconUrl: faviconInput,
      timeRestrictionEnabled,
      votingStartTime,
      votingEndTime
    });
    triggerToast('Custom portal branding and voting window updated successfully!', 'success');
    onClose();
  };

  const handlePresetSelect = (idx: number) => {
    onChange({
      ...config,
      logoType: 'preset',
      logoPresetIdx: idx
    });
    triggerToast(`Branding seal changed to: ${PRESET_LABELS[idx]}`, 'info');
  };

  const handleLogoFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 1.5 * 1024 * 1024) {
        triggerToast('Image is too large. Please select under 1.5MB.', 'error');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setLogoInput(base64);
        onChange({
          ...config,
          logoType: 'custom',
          logoUrl: base64
        });
        triggerToast('Interactive Custom Logo uploaded successfully!', 'success');
      };
      reader.onerror = () => triggerToast('Failed to parse file.', 'error');
      reader.readAsDataURL(file);
    }
  };

  const handleFaviconFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 500 * 1024) {
        triggerToast('Favicon file exceeds 500KB asset limit.', 'error');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setFaviconInput(base64);
        onChange({
          ...config,
          faviconUrl: base64
        });
        triggerToast('Interactive Tab Favicon changed live!', 'success');
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
      />

      {/* Modal Container */}
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg border border-slate-100 z-50 overflow-hidden relative flex flex-col max-h-[85vh]">
        
        {/* Banner header */}
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Palette className="h-5 w-5 text-emerald-400" />
            <div>
              <h3 className="font-bold text-sm uppercase tracking-wider">Configure Agency Identity</h3>
              <p className="text-[10px] text-slate-300">Edit logos, institutional descriptors, and tab icon assets (Favicon)</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-full hover:bg-slate-800 transition-all cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Modal Tabs navigation */}
        <div className="flex border-b border-slate-100 bg-slate-50/55 text-xs font-semibold text-slate-500">
          <button 
            onClick={() => setActiveTab('details')}
            className={`flex-1 py-3 border-b-2 transition-all cursor-pointer ${activeTab === 'details' ? 'border-emerald-600 text-emerald-700 bg-white' : 'border-transparent hover:text-slate-800'}`}
          >
            1. Title & Meta Links
          </button>
          <button 
            onClick={() => setActiveTab('presets')}
            className={`flex-1 py-3 border-b-2 transition-all cursor-pointer ${activeTab === 'presets' ? 'border-emerald-600 text-emerald-700 bg-white' : 'border-transparent hover:text-slate-800'}`}
          >
            2. Official Seals
          </button>
          <button 
            onClick={() => setActiveTab('upload')}
            className={`flex-1 py-3 border-b-2 transition-all cursor-pointer ${activeTab === 'upload' ? 'border-emerald-600 text-emerald-700 bg-white' : 'border-transparent hover:text-slate-800'}`}
          >
            3. Upload Assets
          </button>
        </div>

        {/* Modal Scroll body content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          
          {/* TAB 1: details config */}
          {activeTab === 'details' && (
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] uppercase font-mono font-bold tracking-wider text-slate-500 mb-1.5">
                  Authority / Electoral Commission Name
                </label>
                <input 
                  type="text"
                  value={commNameInput}
                  onChange={(e) => setCommNameInput(e.target.value)}
                  placeholder="e.g. FEDERAL POLYTECHNIC STUDENT ELECT INQUIRY COMMISSION"
                  className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 text-slate-900 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-mono font-bold tracking-wider text-slate-500 mb-1.5">
                  Public Logo URL (Optional)
                </label>
                <input 
                  type="text"
                  value={logoInput}
                  onChange={(e) => {
                    setLogoInput(e.target.value);
                    onChange({
                      ...config,
                      logoType: 'custom',
                      logoUrl: e.target.value
                    });
                  }}
                  placeholder="Paste direct .png or .jpg image address..."
                  className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 text-slate-900 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-mono font-bold tracking-wider text-slate-500 mb-1.5">
                  Dynamic Favicon URL (Optional)
                </label>
                <input 
                  type="text"
                  value={faviconInput}
                  onChange={(e) => {
                    setFaviconInput(e.target.value);
                    onChange({
                      ...config,
                      faviconUrl: e.target.value
                    });
                  }}
                  placeholder="Paste favicon tab URL (.ico, .png)..."
                  className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 text-slate-900 focus:outline-hidden"
                />
                <p className="text-[9.5px] text-slate-400 mt-1 leading-normal">Sets the active image on browser tabs in real-time when changed.</p>
              </div>

              {/* Voting Time Restriction Block */}
              <div className="border-t border-slate-100 pt-4 mt-2">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <span className="block text-[10.5px] uppercase font-mono font-bold tracking-wider text-slate-550">
                      VOTING TIME WINDOWS LIMIT
                    </span>
                    <span className="block text-[9.5px] text-slate-400 leading-normal">
                      Force voters to cast ballots only within daily hours.
                    </span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer select-none">
                    <input 
                      type="checkbox" 
                      checked={timeRestrictionEnabled}
                      onChange={(e) => setTimeRestrictionEnabled(e.target.checked)}
                      className="sr-only peer" 
                    />
                    <div className="w-9 h-5 bg-slate-200 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
                  </label>
                </div>

                {timeRestrictionEnabled && (
                  <div className="grid grid-cols-2 gap-3.5 bg-slate-50 border border-slate-200 rounded-xl p-3 mt-2">
                    <div>
                      <label className="block text-[9px] uppercase font-mono font-bold tracking-wider text-slate-450 mb-1">
                        Opens At (Start)
                      </label>
                      <input 
                        type="time"
                        value={votingStartTime}
                        onChange={(e) => setVotingStartTime(e.target.value)}
                        className="w-full text-xs p-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-hidden focus:border-emerald-500 font-mono"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] uppercase font-mono font-bold tracking-wider text-slate-450 mb-1">
                        Closes At (End)
                      </label>
                      <input 
                        type="time"
                        value={votingEndTime}
                        onChange={(e) => setVotingEndTime(e.target.value)}
                        className="w-full text-xs p-2 bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-hidden focus:border-emerald-500 font-mono"
                        required
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: presets info */}
          {activeTab === 'presets' && (
            <div className="space-y-4">
              <span className="block text-[10px] uppercase font-mono font-bold tracking-wider text-slate-500">
                Select Built-in Professional Seal Badge
              </span>
              <div className="grid grid-cols-1 gap-2.5">
                {PRESET_LABELS.map((lbl, idx) => {
                  const isActive = config.logoType === 'preset' && config.logoPresetIdx === idx;
                  return (
                    <button
                      key={idx}
                      onClick={() => handlePresetSelect(idx)}
                      className={`p-3 rounded-xl border text-left text-xs transition-all flex items-center justify-between hover:bg-slate-50 cursor-pointer ${
                        isActive 
                          ? 'border-emerald-600 bg-emerald-50/20 text-emerald-950 font-bold' 
                          : 'border-slate-150 text-slate-600'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-1.5 bg-white border border-slate-100 rounded-lg">
                          {renderPresetLogoIcon(idx, "h-5 w-5")}
                        </div>
                        <span>{lbl} Preset</span>
                      </div>
                      {isActive && (
                        <span className="text-[9px] bg-emerald-600 text-white font-mono tracking-wider font-extrabold px-2 py-0.5 uppercase">
                          ACTIVE
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: drag-n-drop file uploading */}
          {activeTab === 'upload' && (
            <div className="space-y-5">
              {/* Logo Drag block */}
              <div>
                <span className="block text-[10px] uppercase font-mono font-bold tracking-wider text-slate-500 mb-2">
                  Direct Upload Logo Image File
                </span>
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-200 hover:border-emerald-500 hover:bg-slate-50/50 p-6 rounded-2xl cursor-pointer text-center transition-all bg-slate-50/20"
                >
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleLogoFileUpload} 
                    accept="image/*" 
                    className="hidden" 
                  />
                  <Upload className="h-6 w-6 mx-auto text-slate-400 mb-2" />
                  <span className="block text-xs font-bold text-slate-700">Drag or click to choose device image logo</span>
                  <span className="block text-[9px] text-slate-400 mt-1">Accepts PNG, JPG, WebP image formats under 1.5MB</span>
                </div>
              </div>

              {/* Favicon Drag block */}
              <div>
                <span className="block text-[10px] uppercase font-mono font-bold tracking-wider text-slate-500 mb-2">
                  Direct Upload Browser Favicon File
                </span>
                <div 
                  onClick={() => favInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-200 hover:border-emerald-500 hover:bg-slate-50/50 p-6 rounded-2xl cursor-pointer text-center transition-all bg-slate-50/20"
                >
                  <input 
                    type="file" 
                    ref={favInputRef} 
                    onChange={handleFaviconFileUpload} 
                    accept="image/*" 
                    className="hidden" 
                  />
                  <FileImage className="h-6 w-6 mx-auto text-slate-400 mb-2" />
                  <span className="block text-xs font-bold text-slate-700">Choose browser favicon tab logo</span>
                  <span className="block text-[9px] text-slate-400 mt-1">Accepts small pixel square images (.ico, .png) under 500KB</span>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Modal action bar footer */}
        <div className="bg-slate-50 border-t border-slate-100 p-4.5 flex gap-2.5 justify-end">
          <button 
            onClick={onClose}
            className="px-4 py-2.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold rounded-xl text-xs cursor-pointer transition-all"
          >
            Discard
          </button>
          <button 
            onClick={handleApply}
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs cursor-pointer shadow-xs transition-all flex items-center gap-1.5"
          >
            <Paintbrush className="h-4 w-4" />
            <span>Apply Custom Branding</span>
          </button>
        </div>

      </div>
    </div>
  );
}
