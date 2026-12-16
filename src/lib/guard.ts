// Shared session, shift and location rules for the guard terminal.

export interface Guard {
    id: string;
    name: string;
}

export interface GuardSite {
    id: string;
    name: string;
    address?: string | null;
    lat?: number | null;
    lng?: number | null;
    radius_meters?: number | null;
    shift_mode?: number | null;
    shift_slot?: string | null;
    patrol_interval_mins?: number | null;
}

export interface AttendanceLog {
    id: string;
    status: string;
    clock_in_time: string;
    clock_out_time: string | null;
    selfie_url: string | null;
}

// --- SESSION (kept on the phone) ---
const read = <T,>(key: string): T | null => {
    try {
        return JSON.parse(localStorage.getItem(key) || 'null');
    } catch {
        return null;
    }
};

export const getActiveGuard = () => read<Guard>('active_guard');
export const getActiveSite = () => read<GuardSite>('active_site');
export const saveActiveGuard = (guard: Guard) => localStorage.setItem('active_guard', JSON.stringify(guard));
export const saveActiveSite = (site: GuardSite) => localStorage.setItem('active_site', JSON.stringify(site));
export const clearActiveSite = () => localStorage.removeItem('active_site');
export const clearSession = () => {
    localStorage.removeItem('active_guard');
    localStorage.removeItem('active_site');
};

// Remembers the current patrol round, so leaving the screen does not lose progress.
export const getRoundScans = (shiftId: string): string[] => {
    const round = read<{ shiftId: string; scannedIds: string[] }>('patrol_round');
    return round?.shiftId === shiftId ? round.scannedIds : [];
};
export const saveRoundScans = (shiftId: string, scannedIds: string[]) =>
    localStorage.setItem('patrol_round', JSON.stringify({ shiftId, scannedIds }));

// --- SHIFT RULES ---
const shiftMode = (site: GuardSite) => site.shift_mode || 12;
const shiftSlot = (site: GuardSite) => site.shift_slot || 'Day';

// Hours past midnight. An end above 24 means the shift finishes the next morning.
const getShiftHours = (site: GuardSite) => {
    const slot = shiftSlot(site);
    if (shiftMode(site) === 12) {
        if (slot === 'Day') return { start: 7, end: 19 };
        if (slot === 'Night') return { start: 19, end: 31 };
    } else if (shiftMode(site) === 8) {
        if (slot === 'Morning') return { start: 3, end: 11 };
        if (slot === 'Day') return { start: 11, end: 19 };
        if (slot === 'Night') return { start: 19, end: 27 };
    }
    return { start: 0, end: 0 };
};

const formatHour = (h: number) => {
    const hr24 = Math.floor(h) % 24;
    const mins = Math.round((h % 1) * 60);
    return `${hr24 % 12 || 12}${mins ? `:${String(mins).padStart(2, '0')}` : ''} ${hr24 >= 12 ? 'PM' : 'AM'}`;
};

export const describeShift = (site: GuardSite) => {
    const { start, end } = getShiftHours(site);
    return { name: `${shiftSlot(site)} shift`, hours: `${formatHour(start)} – ${formatHour(end)}` };
};

/** Decides whether the guard may clock in or out right now, and what to tell them. */
export const checkShiftWindow = (site: GuardSite, latestLog: AttendanceLog | null, now = new Date()) => {
    const { start, end } = getShiftHours(site);
    const currentHour = now.getHours() + now.getMinutes() / 60;
    const time = start >= 12 && currentHour < 12 ? currentHour + 24 : currentHour;

    if (latestLog?.status === 'clocked_in') {
        const clockOutStart = end - 0.5;
        if (time < clockOutStart) {
            return { open: false, message: `You can clock out from ${formatHour(clockOutStart)}.` };
        }
        if (time < end + 2) {
            return { open: true, message: 'Your shift is complete. You can clock out now.' };
        }
        return { open: true, message: 'You are late to clock out. Please do it now.' };
    }

    // Rest period after the last shift
    const cooldownHours = shiftMode(site) === 12 ? 10 : 6;
    if (latestLog?.clock_out_time) {
        const unlocksAt = new Date(new Date(latestLog.clock_out_time).getTime() + cooldownHours * 3600000);
        if (now < unlocksAt) {
            return { open: false, message: `Your last shift is done. Rest time ends at ${formatClock(unlocksAt)}.` };
        }
    }

    if (time >= start - 0.5 && time < end) {
        return { open: true, message: 'Take a selfie at the site to start your shift.' };
    }
    return { open: false, message: `You can clock in from ${formatHour((start - 0.5 + 24) % 24)}.` };
};

// --- TIME ---
export const formatClock = (value: string | Date) =>
    new Date(value).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase();

export const formatDuration = (mins: number) => {
    if (mins < 60) return `${mins} min`;
    if (mins < 24 * 60) return `${Math.floor(mins / 60)} hr${mins % 60 ? ` ${mins % 60} min` : ''}`;
    const days = Math.floor(mins / (24 * 60));
    return `${days} day${days > 1 ? 's' : ''}`;
};

export const minutesSince = (value: string | Date, now: number) =>
    Math.max(0, Math.floor((now - new Date(value).getTime()) / 60000));

// --- LOCATION ---
/** Resolves with the phone's position, or rejects with a message the guard can act on. */
export const getPosition = () =>
    new Promise<GeolocationPosition>((resolve, reject) => {
        if (!('geolocation' in navigator)) {
            reject(new Error('This phone cannot share its location.'));
            return;
        }
        navigator.geolocation.getCurrentPosition(
            resolve,
            (err) => reject(new Error(
                err.code === err.PERMISSION_DENIED
                    ? 'Location is blocked. Allow location for this page in your phone settings.'
                    : 'Could not find your location. Turn on GPS, move to an open area and try again.'
            )),
            { enableHighAccuracy: true, timeout: 30000 }
        );
    });
