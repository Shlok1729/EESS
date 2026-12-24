// Data helpers for the client portal. All days are Indian Standard Time days.

export interface PortalSite {
    id: string;
    name: string;
    address?: string | null;
    shift_mode?: number | null;
    patrol_interval_mins?: number | null;
}

export interface PortalGuard {
    name: string;
    phone?: string | null;
}

export interface Shift {
    id: string;
    guard_id: string;
    status: string;
    clock_in_time: string;
    clock_out_time: string | null;
    selfie_url: string | null;
    guards: PortalGuard | null;
}

export interface Checkpoint {
    id: string;
    name: string;
}

export interface Scan {
    id: string;
    checkpoint_id: string;
    guard_id: string;
    scanned_at: string;
    guards: PortalGuard | null;
}

export interface Assignment {
    shift_slot: string | null;
    guards: PortalGuard | null;
}

const TZ = 'Asia/Kolkata';
const HOUR = 3600000;

/** Today's date in IST as YYYY-MM-DD. */
export const todayIST = (now = new Date()) => now.toLocaleDateString('en-CA', { timeZone: TZ });

export const shiftDay = (day: string, by: number) => {
    const d = new Date(`${day}T12:00:00+05:30`);
    d.setUTCDate(d.getUTCDate() + by);
    return todayIST(d);
};

/** Start and end of an IST day, as instants. */
export const dayBounds = (day: string) => {
    const start = new Date(`${day}T00:00:00+05:30`);
    return { start, end: new Date(start.getTime() + 24 * HOUR) };
};

export const formatTime = (value: string | Date) =>
    new Date(value).toLocaleTimeString('en-IN', { timeZone: TZ, hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase();

export const formatDay = (day: string) => {
    const today = todayIST();
    if (day === today) return 'Today';
    if (day === shiftDay(today, -1)) return 'Yesterday';
    return new Date(`${day}T12:00:00+05:30`).toLocaleDateString('en-IN', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short' });
};

export const formatDuration = (ms: number) => {
    const mins = Math.max(0, Math.round(ms / 60000));
    const h = Math.floor(mins / 60);
    return h ? `${h}h ${String(mins % 60).padStart(2, '0')}m` : `${mins}m`;
};

export const timeAgo = (value: string, now = Date.now()) => {
    const mins = Math.round((now - new Date(value).getTime()) / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins} min ago`;
    return `${formatDuration(mins * 60000)} ago`;
};

export const isOpenShift = (s: Shift) => s.status === 'clocked_in';
export const shiftEnd = (s: Shift, now = Date.now()) => (s.clock_out_time ? new Date(s.clock_out_time).getTime() : now);

/** Shifts that overlap the given window. */
export const overlapping = (shifts: Shift[], start: Date, end: Date, now = Date.now()) =>
    shifts.filter(s => new Date(s.clock_in_time).getTime() < end.getTime() && shiftEnd(s, now) >= start.getTime());

export type CoverageState = 'ok' | 'late' | 'none';

export interface Coverage {
    checkpoint: Checkpoint;
    count: number;
    last: Scan | null;
    state: CoverageState;
}

/**
 * How well each checkpoint was patrolled. A checkpoint is late when guards are on duty now and
 * it has gone longer than one and a half patrol intervals without a scan.
 */
export const patrolCoverage = (checkpoints: Checkpoint[], scans: Scan[], liveCheck: { onDuty: boolean; intervalMins: number }, now = Date.now()): Coverage[] =>
    checkpoints.map(checkpoint => {
        const mine = scans.filter(s => s.checkpoint_id === checkpoint.id);
        const last = mine[0] ?? null; // scans arrive newest first
        let state: CoverageState = last ? 'ok' : 'none';
        if (liveCheck.onDuty) {
            const since = last ? now - new Date(last.scanned_at).getTime() : Infinity;
            if (since > liveCheck.intervalMins * 1.5 * 60000) state = last ? 'late' : 'none';
        }
        return { checkpoint, count: mine.length, last, state };
    });

export type TimelineEvent =
    | { kind: 'in'; at: string; shift: Shift }
    | { kind: 'out'; at: string; shift: Shift }
    | { kind: 'scan'; at: string; scan: Scan; checkpoint: string };

export const buildTimeline = (shifts: Shift[], scans: Scan[], checkpointNames: Map<string, string>, start: Date, end: Date): TimelineEvent[] => {
    const inDay = (at: string) => {
        const t = new Date(at).getTime();
        return t >= start.getTime() && t < end.getTime();
    };
    const events: TimelineEvent[] = [];
    for (const shift of shifts) {
        if (inDay(shift.clock_in_time)) events.push({ kind: 'in', at: shift.clock_in_time, shift });
        if (shift.clock_out_time && inDay(shift.clock_out_time)) events.push({ kind: 'out', at: shift.clock_out_time, shift });
    }
    for (const scan of scans) {
        events.push({ kind: 'scan', at: scan.scanned_at, scan, checkpoint: checkpointNames.get(scan.checkpoint_id) ?? 'Checkpoint' });
    }
    return events.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
};

const csvCell = (value: string) => (/[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);

/** Builds the day report a client can download and keep. */
export const dayReportCsv = (site: PortalSite, day: string, shifts: Shift[], timeline: TimelineEvent[]) => {
    const rows: string[][] = [
        ['Eagle Eye Security Services: daily site report'],
        ['Site', site.name],
        ['Date', day],
        [],
        ['SHIFTS'],
        ['Guard', 'Clock in', 'Clock out', 'Hours', 'Note'],
        ...shifts.map(s => [
            s.guards?.name ?? 'Guard',
            formatTime(s.clock_in_time),
            s.clock_out_time ? formatTime(s.clock_out_time) : 'On duty',
            formatDuration(shiftEnd(s) - new Date(s.clock_in_time).getTime()),
            s.status === 'auto_clocked_out' ? 'Closed by system' : '',
        ]),
        [],
        ['ACTIVITY'],
        ['Time', 'Event', 'Guard'],
        ...[...timeline].reverse().map(e => [
            formatTime(e.at),
            e.kind === 'scan' ? `Patrol scan: ${e.checkpoint}` : e.kind === 'in' ? 'Clocked in' : 'Clocked out',
            (e.kind === 'scan' ? e.scan.guards?.name : e.shift.guards?.name) ?? 'Guard',
        ]),
    ];
    return rows.map(r => r.map(csvCell).join(',')).join('\n');
};

export const downloadText = (filename: string, text: string) => {
    const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
};
