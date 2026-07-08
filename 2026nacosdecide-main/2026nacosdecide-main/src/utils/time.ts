import { BrandingConfig } from '../components/BrandingModal';

export interface TimeStatus {
  isOpen: boolean;
  message: string;
  code: 'not_started' | 'ended' | 'open';
  displayStart?: string;
  displayEnd?: string;
}

/**
 * Validates if the current local time falls within the configured voting window.
 * Admin is always exempted from this check when performing operations.
 */
export function checkVotingTimeStatus(branding: BrandingConfig, currentTime: Date): TimeStatus {
  if (!branding.timeRestrictionEnabled) {
    return { 
      isOpen: true, 
      message: "Voting is open (No time restrictions configured by the commission)", 
      code: "open" 
    };
  }
  
  const startTimeStr = branding.votingStartTime || "09:00";
  const endTimeStr = branding.votingEndTime || "17:00";
  
  // Format times for beautiful 12h representation: e.g. "11:00 AM" or "01:00 PM"
  const formatTime12h = (timeStr: string) => {
    const [h, m] = timeStr.split(':').map(Number);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const hour12 = h % 12 === 0 ? 12 : h % 12;
    const minStr = m < 10 ? `0${m}` : m;
    return `${hour12}:${minStr} ${ampm}`;
  };
  
  const displayStart = formatTime12h(startTimeStr);
  const displayEnd = formatTime12h(endTimeStr);

  const [startH, startM] = startTimeStr.split(':').map(Number);
  const [endH, endM] = endTimeStr.split(':').map(Number);
  
  // Create Date thresholds based on today's date
  const startLimit = new Date(currentTime);
  startLimit.setHours(startH, startM, 0, 0);
  
  const endLimit = new Date(currentTime);
  endLimit.setHours(endH, endM, 0, 0);
  
  const currentMs = currentTime.getTime();
  const startMs = startLimit.getTime();
  const endMs = endLimit.getTime();
  
  if (currentMs < startMs) {
    return {
      isOpen: false,
      message: `Voting is currently locked. The polls are scheduled to open today from ${displayStart} to ${displayEnd} local time.`,
      code: "not_started",
      displayStart,
      displayEnd
    };
  } else if (currentMs > endMs) {
    return {
      isOpen: false,
      message: `Voting has closed. The polls were open today from ${displayStart} to ${displayEnd} local time.`,
      code: "ended",
      displayStart,
      displayEnd
    };
  }
  
  return {
    isOpen: true,
    message: `Voting is currently open. The polls remain open until ${displayEnd} today.`,
    code: "open",
    displayStart,
    displayEnd
  };
}
