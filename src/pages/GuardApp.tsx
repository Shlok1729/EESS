import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Camera, ChevronRight, LogOut, QrCode, Search, UserRound } from 'lucide-react';
import { supabase } from '../lib/supabase';
import GuardShell, { BottomSheet, GuardButton, GuardLoading, GuardOffline } from '../components/guard/GuardShell';
import {
    checkShiftWindow, clearActiveSite, clearSession, describeShift, formatClock, formatDuration,
    getActiveGuard, getActiveSite, minutesSince, saveActiveGuard, saveActiveSite,
} from '../lib/guard';
import type { AttendanceLog, Guard, GuardSite } from '../lib/guard';

export default function GuardApp() {
    const [guard, setGuard] = useState<Guard | null>(getActiveGuard);
    const [site, setSite] = useState<GuardSite | null>(getActiveSite);

    const handleLogin = (chosen: Guard) => {
        saveActiveGuard(chosen);
        setGuard(chosen);
    };

    const handleSiteSelect = useCallback((chosen: GuardSite) => {
        saveActiveSite(chosen);
        setSite(chosen);
    }, []);

    const handleChangeSite = () => {
        clearActiveSite();
        setSite(null);
    };

    const handleLogout = () => {
        clearSession();
        setGuard(null);
        setSite(null);
    };

    if (!guard) return <SelectGuard onLogin={handleLogin} />;
    if (!site) return <SelectSite guard={guard} onSelect={handleSiteSelect} onLogout={handleLogout} />;
    return (
        <GuardHome
            guard={guard}
            site={site}
            onSiteUpdate={handleSiteSelect}
            onChangeSite={handleChangeSite}
            onLogout={handleLogout}
        />
    );
}

const fetchAssignedSites = async (guardId: string): Promise<GuardSite[] | null> => {
    const { data, error } = await supabase
        .from('site_assignments')
        .select('shift_slot, sites(id, name, address, lat, lng, radius_meters, shift_mode, patrol_interval_mins)')
        .eq('guard_id', guardId);
    if (error) return null;
    return (data as any[]).filter(row => row.sites).map(row => ({ ...row.sites, shift_slot: row.shift_slot }));
};

const Avatar = ({ name }: { name: string }) => (
    <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-slate-600 text-xl font-bold">
        {name.charAt(0).toUpperCase()}
    </span>
);

// --- STEP 1: WHO ARE YOU? ---
function SelectGuard({ onLogin }: { onLogin: (guard: Guard) => void }) {
    const [guards, setGuards] = useState<Guard[]>([]);
    const [state, setState] = useState<'loading' | 'ready' | 'offline'>('loading');
    const [query, setQuery] = useState('');
    const [confirming, setConfirming] = useState<Guard | null>(null);

    const load = useCallback(async () => {
        setState('loading');
        const { data, error } = await supabase.from('guards').select('id, name').ilike('status', 'active').order('name');
        setGuards(data || []);
        setState(error ? 'offline' : 'ready');
    }, []);

    useEffect(() => { load(); }, [load]);

    const matches = guards.filter(g => g.name.toLowerCase().includes(query.trim().toLowerCase()));

    return (
        <GuardShell title="Eagle Eye" subtitle="Guard app" showTabs={false}>
            {state === 'loading' ? <GuardLoading label="Loading names" /> : state === 'offline' ? <GuardOffline onRetry={load} /> : (
                <>
                    <h2 className="text-2xl font-bold">Select your name</h2>
                    <label className="relative mt-4 block">
                        <span className="sr-only">Search your name</span>
                        <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                        <input
                            type="search"
                            value={query}
                            onChange={e => setQuery(e.target.value)}
                            placeholder="Search your name"
                            autoComplete="off"
                            className="h-14 w-full rounded-xl border border-slate-600 bg-slate-800 pl-12 pr-4 text-lg placeholder:text-slate-400 focus:border-white focus:outline-none"
                        />
                    </label>
                    {matches.length === 0 ? (
                        <p className="mt-8 text-center text-slate-300">
                            {guards.length === 0 ? 'No guards added yet. Ask your supervisor.' : 'Name not found. Check the spelling or ask your supervisor.'}
                        </p>
                    ) : (
                        <ul className="mt-4 space-y-2">
                            {matches.map(g => (
                                <li key={g.id}>
                                    <button onClick={() => setConfirming(g)} className="flex min-h-18 w-full items-center gap-4 rounded-xl bg-slate-800 p-3 text-left active:bg-slate-700">
                                        <Avatar name={g.name} />
                                        <span className="min-w-0 flex-1 break-words text-lg font-semibold">{g.name}</span>
                                        <ChevronRight className="h-6 w-6 shrink-0 text-slate-400" aria-hidden="true" />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </>
            )}

            {confirming && (
                <BottomSheet title={`Are you ${confirming.name}?`} onClose={() => setConfirming(null)}>
                    <p className="mt-1 text-slate-300">Your attendance will be saved under this name.</p>
                    <div className="mt-5 space-y-3">
                        <GuardButton onClick={() => onLogin(confirming)}>Yes, this is me</GuardButton>
                        <GuardButton variant="secondary" onClick={() => setConfirming(null)}>No, go back</GuardButton>
                    </div>
                </BottomSheet>
            )}
        </GuardShell>
    );
}

// --- STEP 2: WHERE ARE YOU WORKING? ---
function SelectSite({ guard, onSelect, onLogout }: { guard: Guard; onSelect: (site: GuardSite) => void; onLogout: () => void }) {
    const [sites, setSites] = useState<GuardSite[]>([]);
    const [state, setState] = useState<'loading' | 'ready' | 'offline'>('loading');

    const load = useCallback(async () => {
        setState('loading');
        const assigned = await fetchAssignedSites(guard.id);
        setSites(assigned || []);
        setState(assigned ? 'ready' : 'offline');
    }, [guard.id]);

    useEffect(() => { load(); }, [load]);

    return (
        <GuardShell
            title={guard.name}
            subtitle="Guard app"
            showTabs={false}
            footer={<GuardButton variant="secondary" onClick={onLogout}>Not you? Change name</GuardButton>}
        >
            {state === 'loading' ? <GuardLoading label="Loading your sites" /> : state === 'offline' ? <GuardOffline onRetry={load} /> : (
                <>
                    <h2 className="text-2xl font-bold">Where are you working today?</h2>
                    {sites.length === 0 ? (
                        <p className="mt-4 text-lg text-slate-300">You have no site yet. Ask your supervisor to assign one.</p>
                    ) : (
                        <ul className="mt-4 space-y-2">
                            {sites.map(s => {
                                const shift = describeShift(s);
                                return (
                                    <li key={s.id}>
                                        <button onClick={() => onSelect(s)} className="flex min-h-20 w-full items-center gap-4 rounded-xl bg-slate-800 p-4 text-left active:bg-slate-700">
                                            <Building2 className="h-7 w-7 shrink-0 text-slate-300" aria-hidden="true" />
                                            <span className="min-w-0 flex-1">
                                                <span className="block break-words text-lg font-semibold">{s.name}</span>
                                                <span className="block text-slate-300">{shift.name}, {shift.hours}</span>
                                            </span>
                                            <ChevronRight className="h-6 w-6 shrink-0 text-slate-400" aria-hidden="true" />
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </>
            )}
        </GuardShell>
    );
}

// --- STEP 3: TODAY'S DUTY ---
interface GuardHomeProps {
    guard: Guard;
    site: GuardSite;
    onSiteUpdate: (site: GuardSite) => void;
    onChangeSite: () => void;
    onLogout: () => void;
}

function GuardHome({ guard, site, onSiteUpdate, onChangeSite, onLogout }: GuardHomeProps) {
    const [latestLog, setLatestLog] = useState<AttendanceLog | null>(null);
    const [shiftsCount, setShiftsCount] = useState(0);
    const [lastScan, setLastScan] = useState<string | null>(null);
    const [checkpointCount, setCheckpointCount] = useState(0);
    const [state, setState] = useState<'loading' | 'ready' | 'offline'>('loading');
    const [showAccount, setShowAccount] = useState(false);
    const [now, setNow] = useState(() => Date.now());
    const navigate = useNavigate();

    const load = useCallback(async () => {
        const [latest, shifts, assignments, sites] = await Promise.all([
            supabase.from('attendance_logs').select('id, status, clock_in_time, clock_out_time, selfie_url')
                .eq('guard_id', guard.id).eq('site_id', site.id)
                .order('clock_in_time', { ascending: false }).limit(1),
            supabase.from('attendance_logs').select('id', { count: 'exact', head: true })
                .eq('guard_id', guard.id).eq('site_id', site.id)
                .in('status', ['clocked_out', 'auto_clocked_out']),
            supabase.from('checkpoint_assignments').select('checkpoint_id, checkpoints!inner(site_id)')
                .eq('guard_id', guard.id).eq('checkpoints.site_id', site.id),
            fetchAssignedSites(guard.id),
        ]);

        // Never guess "off duty" when the data could not be read
        if (latest.error || shifts.error || assignments.error) {
            setState('offline');
            return;
        }

        const checkpointIds = assignments.data.map((row: any) => row.checkpoint_id);
        let scan: string | null = null;
        if (checkpointIds.length > 0) {
            const { data, error } = await supabase.from('patrol_logs').select('scanned_at')
                .eq('guard_id', guard.id).in('checkpoint_id', checkpointIds)
                .order('scanned_at', { ascending: false }).limit(1);
            if (error) {
                setState('offline');
                return;
            }
            scan = data[0]?.scanned_at || null;
        }

        setLatestLog(latest.data[0] || null);
        setShiftsCount(shifts.count || 0);
        setCheckpointCount(checkpointIds.length);
        setLastScan(scan);
        setNow(Date.now());
        setState('ready');

        // Pick up shift or site changes made by the admin since the last visit
        const updated = sites?.find(s => s.id === site.id);
        if (updated && Object.entries(updated).some(([key, value]) => site[key as keyof GuardSite] !== value)) {
            onSiteUpdate(updated);
        }
    }, [guard.id, site, onSiteUpdate]);

    useEffect(() => {
        load();
        const timer = setInterval(() => setNow(Date.now()), 30000);
        const refreshOnReturn = () => { if (document.visibilityState === 'visible') load(); };
        document.addEventListener('visibilitychange', refreshOnReturn);
        return () => {
            clearInterval(timer);
            document.removeEventListener('visibilitychange', refreshOnReturn);
        };
    }, [load]);

    const retry = () => {
        setState('loading');
        load();
    };

    const onDuty = latestLog?.status === 'clocked_in';
    const shift = describeShift(site);
    const shiftWindow = checkShiftWindow(site, latestLog, new Date(now));

    // Same rule as the admin monitor: time since the last scan, or since clock-in if there is none
    const scannedThisShift = onDuty && lastScan && new Date(lastScan) >= new Date(latestLog.clock_in_time);
    const minsLeft = onDuty
        ? (site.patrol_interval_mins || 60) - minutesSince(scannedThisShift ? lastScan : latestLog.clock_in_time, now)
        : 0;
    const patrolLate = minsLeft < 0;

    const accountButton = (
        <button onClick={() => setShowAccount(true)} aria-label="Account" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-slate-700 active:bg-slate-600">
            <UserRound className="h-6 w-6" aria-hidden="true" />
        </button>
    );

    return (
        <GuardShell
            title={guard.name}
            subtitle={site.name}
            action={accountButton}
            footer={state !== 'ready' ? undefined : onDuty && checkpointCount > 0 ? (
                <GuardButton onClick={() => navigate('/guard/patrol')}>
                    <QrCode className="h-6 w-6" aria-hidden="true" /> Scan checkpoints
                </GuardButton>
            ) : !onDuty && shiftWindow.open ? (
                <GuardButton onClick={() => navigate('/guard/clock-in')}>
                    <Camera className="h-6 w-6" aria-hidden="true" /> Start shift
                </GuardButton>
            ) : undefined}
        >
            {state === 'loading' ? <GuardLoading label="Loading your shift" /> : state === 'offline' ? <GuardOffline onRetry={retry} /> : (
                <div className="space-y-4">
                    <section className={`rounded-2xl p-5 ${onDuty ? 'bg-green-800' : 'bg-slate-800'}`}>
                        <p className="text-3xl font-bold">{onDuty ? 'On duty' : 'Off duty'}</p>
                        <p className="mt-1 text-lg">{onDuty ? `Since ${formatClock(latestLog.clock_in_time)}` : shiftWindow.message}</p>
                        <p className={`mt-4 border-t pt-3 ${onDuty ? 'border-green-600' : 'border-slate-600 text-slate-300'}`}>{shift.name}, {shift.hours}</p>
                    </section>

                    {onDuty && (checkpointCount === 0 ? (
                        <section className="rounded-2xl bg-slate-800 p-5">
                            <p className="text-lg font-bold">No patrol assigned</p>
                            <p className="mt-1 text-slate-300">Ask your supervisor if you should be scanning checkpoints.</p>
                        </section>
                    ) : (
                        <section className={`rounded-2xl p-5 ${patrolLate ? 'bg-red-900' : 'bg-slate-800'}`}>
                            <p className="text-xl font-bold">
                                {patrolLate ? `Patrol late by ${formatDuration(-minsLeft)}` : minsLeft === 0 ? 'Patrol due now' : `Next patrol in ${formatDuration(minsLeft)}`}
                            </p>
                            <p className={`mt-1 ${patrolLate ? 'text-red-100' : 'text-slate-300'}`}>
                                {scannedThisShift ? `Last scan at ${formatClock(lastScan)}` : 'No scans yet in this shift'}
                            </p>
                        </section>
                    ))}

                    {onDuty && (
                        <button onClick={() => navigate('/guard/clock-in')} className="flex min-h-16 w-full items-center gap-4 rounded-2xl bg-slate-800 p-4 text-left active:bg-slate-700">
                            <LogOut className="h-6 w-6 shrink-0 text-slate-300" aria-hidden="true" />
                            <span className="min-w-0 flex-1">
                                <span className="block text-lg font-semibold">End shift</span>
                                <span className="block text-slate-300">{shiftWindow.message}</span>
                            </span>
                            <ChevronRight className="h-6 w-6 shrink-0 text-slate-400" aria-hidden="true" />
                        </button>
                    )}

                    <dl className="space-y-3 px-1 text-lg">
                        <div className="flex justify-between gap-4">
                            <dt className="text-slate-300">Shifts completed here</dt>
                            <dd className="font-bold tabular-nums">{shiftsCount}</dd>
                        </div>
                        {!onDuty && lastScan && (
                            <div className="flex justify-between gap-4">
                                <dt className="text-slate-300">Last patrol scan</dt>
                                <dd className="text-right font-bold">{formatDuration(minutesSince(lastScan, now))} ago</dd>
                            </div>
                        )}
                    </dl>
                </div>
            )}

            {showAccount && (
                <BottomSheet title={guard.name} onClose={() => setShowAccount(false)}>
                    <p className="mt-1 text-slate-300">{site.name}</p>
                    {state === 'ready' && !onDuty ? (
                        <div className="mt-5 space-y-3">
                            <GuardButton variant="secondary" onClick={onChangeSite}>Change site</GuardButton>
                            <GuardButton variant="secondary" onClick={onLogout}>Log out</GuardButton>
                        </div>
                    ) : (
                        <p className="mt-4 text-lg">
                            {onDuty ? 'End your shift before you change site or log out.' : 'Wait until your shift has loaded to change site or log out.'}
                        </p>
                    )}
                    <div className="mt-3">
                        <GuardButton variant="secondary" onClick={() => setShowAccount(false)}>Close</GuardButton>
                    </div>
                </BottomSheet>
            )}
        </GuardShell>
    );
}
