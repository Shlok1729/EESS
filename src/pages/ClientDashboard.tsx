import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    AlertTriangle, Building2, CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Clock, Download, LogIn, LogOut,
    MapPin, MessageCircle, Phone, QrCode, RefreshCw, ShieldCheck, User, Users, X,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { PHONE, WHATSAPP_NUMBER } from '../lib/site';
import {
    buildTimeline, dayBounds, dayReportCsv, downloadText, formatDay, formatDuration, formatTime, isOpenShift, overlapping,
    patrolCoverage, shiftDay, shiftEnd, timeAgo, todayIST,
    type Assignment, type Checkpoint, type Coverage, type PortalSite, type Scan, type Shift, type TimelineEvent,
} from '../lib/portal';

interface SiteData {
    shifts: Shift[];
    onDuty: Shift[];
    checkpoints: Checkpoint[];
    scans: Scan[];
    team: Assignment[];
}

const EMPTY: SiteData = { shifts: [], onDuty: [], checkpoints: [], scans: [], team: [] };
const SHIFT_FIELDS = 'id, guard_id, status, clock_in_time, clock_out_time, selfie_url, guards(name, phone)';

async function loadSiteData(site: PortalSite, day: string): Promise<SiteData> {
    const { start, end } = dayBounds(day);
    // Night shifts start the evening before, so look back far enough to catch them.
    const lookBack = new Date(start.getTime() - 16 * 3600000).toISOString();

    const [shiftsRes, onDutyRes, checkpointsRes, teamRes] = await Promise.all([
        supabase.from('attendance_logs').select(SHIFT_FIELDS).eq('site_id', site.id)
            .gte('clock_in_time', lookBack).lt('clock_in_time', end.toISOString()).order('clock_in_time', { ascending: false }),
        supabase.from('attendance_logs').select(SHIFT_FIELDS).eq('site_id', site.id).eq('status', 'clocked_in')
            .order('clock_in_time', { ascending: false }),
        supabase.from('checkpoints').select('id, name').eq('site_id', site.id).order('name'),
        supabase.from('site_assignments').select('shift_slot, guards(name, phone)').eq('site_id', site.id),
    ]);
    const failed = [shiftsRes, onDutyRes, checkpointsRes, teamRes].find(r => r.error);
    if (failed?.error) throw failed.error;

    const checkpoints = (checkpointsRes.data ?? []) as Checkpoint[];
    let scans: Scan[] = [];
    if (checkpoints.length) {
        const { data, error } = await supabase.from('patrol_logs').select('id, checkpoint_id, guard_id, scanned_at, guards(name)')
            .in('checkpoint_id', checkpoints.map(c => c.id))
            .gte('scanned_at', start.toISOString()).lt('scanned_at', end.toISOString())
            .order('scanned_at', { ascending: false }).limit(2000);
        if (error) throw error;
        scans = (data ?? []) as unknown as Scan[];
    }

    return {
        shifts: overlapping((shiftsRes.data ?? []) as unknown as Shift[], start, end),
        onDuty: (onDutyRes.data ?? []) as unknown as Shift[],
        checkpoints,
        scans,
        team: (teamRes.data ?? []) as unknown as Assignment[],
    };
}

export default function ClientDashboard() {
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [sites, setSites] = useState<PortalSite[] | null>(null);
    const [site, setSite] = useState<PortalSite | null>(null);
    const [day, setDay] = useState(todayIST());
    const [data, setData] = useState<SiteData>(EMPTY);
    const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
    const [refreshing, setRefreshing] = useState(false);
    const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
    const [now, setNow] = useState(Date.now());
    const [selfie, setSelfie] = useState<Shift | null>(null);
    const request = useRef(0);

    const isToday = day === todayIST();

    // Session and the client's sites
    useEffect(() => {
        (async () => {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return navigate('/client/login', { replace: true });
            const userEmail = session.user.email ?? '';
            setEmail(userEmail);
            const { data: rows, error } = await supabase.from('sites').select('id, name, address, shift_mode, patrol_interval_mins')
                .eq('client_email', userEmail).order('name');
            if (error) return setStatus('error');
            const list = (rows ?? []) as PortalSite[];
            setSites(list);
            const saved = localStorage.getItem('portal_site');
            setSite(list.find(s => s.id === saved) ?? list[0] ?? null);
            if (!list.length) setStatus('ready');
        })();
    }, [navigate]);

    const refresh = useCallback(async (quiet = false) => {
        if (!site) return;
        const id = ++request.current;
        if (quiet) setRefreshing(true); else setStatus('loading');
        try {
            const next = await loadSiteData(site, day);
            if (id !== request.current) return; // a newer request replaced this one
            setData(next);
            setStatus('ready');
            setUpdatedAt(new Date());
        } catch {
            if (id === request.current && !quiet) setStatus('error');
        } finally {
            if (id === request.current) setRefreshing(false);
        }
    }, [site, day]);

    useEffect(() => { refresh(); }, [refresh]);

    // Live updates while looking at today
    const checkpointIds = useMemo(() => new Set(data.checkpoints.map(c => c.id)), [data.checkpoints]);
    useEffect(() => {
        if (!site || !isToday) return;
        let timer: ReturnType<typeof setTimeout>;
        const soon = () => { clearTimeout(timer); timer = setTimeout(() => refresh(true), 600); };
        const channel = supabase.channel(`portal-${site.id}`)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance_logs', filter: `site_id=eq.${site.id}` }, soon)
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'patrol_logs' }, payload => {
                if (checkpointIds.has((payload.new as Scan).checkpoint_id)) soon();
            })
            .subscribe();
        return () => { clearTimeout(timer); supabase.removeChannel(channel); };
    }, [site, isToday, refresh, checkpointIds]);

    // Keeps "x min ago" and shift lengths current
    useEffect(() => {
        const t = setInterval(() => setNow(Date.now()), 30000);
        return () => clearInterval(t);
    }, []);

    const chooseSite = (next: PortalSite) => {
        localStorage.setItem('portal_site', next.id);
        setSite(next);
    };

    const signOut = async () => {
        await supabase.auth.signOut();
        localStorage.removeItem('portal_site');
        navigate('/client/login', { replace: true });
    };

    const view = useMemo(() => {
        const { start, end } = dayBounds(day);
        const names = new Map(data.checkpoints.map(c => [c.id, c.name]));
        const interval = site?.patrol_interval_mins || 60;
        const coverage = patrolCoverage(data.checkpoints, data.scans, { onDuty: isToday && data.onDuty.length > 0, intervalMins: interval }, now);
        return {
            coverage,
            covered: coverage.filter(c => c.count > 0).length,
            late: coverage.filter(c => c.state === 'late' || (c.state === 'none' && isToday && data.onDuty.length > 0)).length,
            timeline: buildTimeline(data.shifts, data.scans, names, start, end),
            interval,
        };
    }, [data, day, isToday, now, site]);

    const downloadReport = () => {
        if (!site) return;
        downloadText(`${site.name.replace(/[^\w]+/g, '-')}-${day}.csv`, dayReportCsv(site, day, data.shifts, view.timeline));
    };

    if (sites === null) return <FullScreen><Spinner label="Opening your portal" /></FullScreen>;
    if (!site) return <NoSites email={email} onSignOut={signOut} failed={status === 'error'} />;

    const lastScan = data.scans[0];

    return (
        <div className="min-h-screen bg-paper text-ink antialiased">
            <Header site={site} sites={sites} email={email} onChoose={chooseSite} onSignOut={signOut} />

            {/* Site band */}
            <section className="bg-navy pb-20 text-white">
                <div className="mx-auto max-w-7xl px-4 pt-7 sm:px-8 sm:pt-10">
                    <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                        <div className="min-w-0">
                            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-gold">
                                {isToday ? (
                                    <><span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400/70 motion-reduce:hidden" /><span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" /></span> Live</>
                                ) : 'Records'}
                            </p>
                            <h1 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl">{site.name}</h1>
                            {site.address && (
                                <p className="mt-2 flex items-start gap-1.5 text-sm text-white/65">
                                    <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {site.address}
                                </p>
                            )}
                        </div>
                        <DayPicker day={day} onChange={setDay} />
                    </div>
                </div>
            </section>

            <main className="mx-auto -mt-14 max-w-7xl px-4 pb-16 sm:px-8">
                {status === 'error' ? (
                    <Card className="p-10 text-center">
                        <AlertTriangle className="mx-auto h-8 w-8 text-amber-600" aria-hidden="true" />
                        <p className="mt-4 font-semibold text-navy">We could not load this site's records.</p>
                        <p className="mt-1 text-sm text-mute">Check your internet connection and try again.</p>
                        <button onClick={() => refresh()} className="mt-6 inline-flex h-11 items-center gap-2 rounded-md bg-navy px-5 text-sm font-semibold text-white hover:bg-navy-2">
                            <RefreshCw className="h-4 w-4" aria-hidden="true" /> Try again
                        </button>
                    </Card>
                ) : status === 'loading' ? (
                    <Card className="flex justify-center py-24"><Spinner label="Loading records" /></Card>
                ) : (
                    <>
                        {/* Summary */}
                        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 [&>*]:min-w-0">
                            {isToday ? (
                                <Stat icon={ShieldCheck} label="On duty now" value={String(data.onDuty.length)} note={data.team.length ? `${data.team.length} guards appointed` : 'No guards appointed'} tone={data.onDuty.length ? 'ok' : 'warn'} />
                            ) : (
                                <Stat icon={Users} label="Shifts worked" value={String(data.shifts.length)} note={`${new Set(data.shifts.map(s => s.guard_id)).size} guards`} />
                            )}
                            <Stat icon={QrCode} label="Patrol scans" value={String(data.scans.length)} note={formatDay(day)} />
                            <Stat
                                icon={MapPin}
                                label="Checkpoints"
                                value={data.checkpoints.length ? `${view.covered}/${data.checkpoints.length}` : '–'}
                                note={view.late ? `${view.late} need a visit` : data.checkpoints.length ? 'All on track' : 'None set up'}
                                tone={view.late ? 'warn' : data.checkpoints.length && view.covered === data.checkpoints.length ? 'ok' : undefined}
                            />
                            <Stat icon={Clock} label="Last scan" value={lastScan ? formatTime(lastScan.scanned_at) : '–'} note={lastScan ? (isToday ? timeAgo(lastScan.scanned_at, now) : lastScan.guards?.name ?? '') : 'No scans'} />
                        </div>

                        <div className="mt-6 grid gap-6 lg:grid-cols-3 [&>*]:min-w-0">
                            <div className="space-y-6 lg:col-span-2 [&>*]:min-w-0">
                                {isToday && <OnDuty shifts={data.onDuty} now={now} onSelfie={setSelfie} />}
                                <CoverageCard coverage={view.coverage} interval={view.interval} isToday={isToday} now={now} />
                                <TimelineCard events={view.timeline} onSelfie={setSelfie} />
                            </div>
                            <div className="space-y-6 [&>*]:min-w-0">
                                <ShiftRegister shifts={data.shifts} now={now} onDownload={downloadReport} />
                                <Team team={data.team} />
                                <Help />
                            </div>
                        </div>

                        <p className="mt-8 flex items-center justify-center gap-2 text-xs text-mute">
                            {refreshing ? <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : null}
                            {updatedAt && `Updated at ${formatTime(updatedAt)}`}
                            <button onClick={() => refresh(true)} className="font-semibold text-bronze hover:text-navy">Refresh</button>
                        </p>
                    </>
                )}
            </main>

            {selfie && <SelfieViewer shift={selfie} onClose={() => setSelfie(null)} />}
        </div>
    );
}

/* ---------------- Layout pieces ---------------- */

function Header({ site, sites, email, onChoose, onSignOut }: {
    site: PortalSite; sites: PortalSite[]; email: string; onChoose: (s: PortalSite) => void; onSignOut: () => void;
}) {
    return (
        <header className="sticky top-0 z-30 border-b border-white/10 bg-navy/95 text-white backdrop-blur">
            <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-8">
                <Link to="/" className="flex shrink-0 items-center gap-3" aria-label="Eagle Eye home">
                    <span className="flex h-10 w-10 items-center justify-center rounded-md bg-white p-1">
                        <img src="/logo.png" alt="" className="h-full w-full object-contain" />
                    </span>
                    <span className="hidden leading-tight sm:block">
                        <span className="block font-display text-sm font-bold tracking-wide">EAGLE EYE</span>
                        <span className="block text-[11px] uppercase tracking-[0.18em] text-white/55">Client portal</span>
                    </span>
                </Link>

                {sites.length > 1 && (
                    <label className="relative ml-1 min-w-0 flex-1 sm:ml-6 sm:max-w-xs">
                        <span className="sr-only">Choose site</span>
                        <select
                            value={site.id}
                            onChange={e => onChoose(sites.find(s => s.id === e.target.value)!)}
                            className="h-10 w-full appearance-none truncate rounded-md border border-white/15 bg-white/5 pl-3 pr-9 text-sm font-semibold text-white outline-none focus:border-gold"
                        >
                            {sites.map(s => <option key={s.id} value={s.id} className="text-ink">{s.name}</option>)}
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/60" aria-hidden="true" />
                    </label>
                )}

                <div className="ml-auto flex items-center gap-3">
                    <span className="hidden max-w-[220px] truncate text-sm text-white/60 md:block">{email}</span>
                    <button onClick={onSignOut} className="flex h-10 items-center gap-2 rounded-md border border-white/15 px-3 text-sm font-semibold hover:border-white/40" aria-label="Sign out">
                        <LogOut className="h-4 w-4" aria-hidden="true" /><span className="hidden sm:inline">Sign out</span>
                    </button>
                </div>
            </div>
        </header>
    );
}

function DayPicker({ day, onChange }: { day: string; onChange: (d: string) => void }) {
    const today = todayIST();
    return (
        <div className="flex items-center gap-2">
            <button onClick={() => onChange(shiftDay(day, -1))} className="flex h-11 w-11 items-center justify-center rounded-md border border-white/15 hover:border-white/40" aria-label="Previous day">
                <ChevronLeft className="h-5 w-5" />
            </button>
            <label className="relative flex h-11 min-w-0 flex-1 items-center gap-2 rounded-md border border-white/15 px-4 text-sm font-semibold hover:border-white/40 lg:w-56 lg:flex-none">
                <CalendarDays className="h-4 w-4 text-gold" aria-hidden="true" />
                {formatDay(day)}
                <input
                    type="date"
                    value={day}
                    max={today}
                    onChange={e => e.target.value && onChange(e.target.value)}
                    className="absolute inset-0 cursor-pointer opacity-0"
                    aria-label="Choose date"
                />
            </label>
            <button onClick={() => onChange(shiftDay(day, 1))} disabled={day >= today} className="flex h-11 w-11 items-center justify-center rounded-md border border-white/15 hover:border-white/40 disabled:opacity-30" aria-label="Next day">
                <ChevronRight className="h-5 w-5" />
            </button>
            {day !== today && (
                <button onClick={() => onChange(today)} className="h-11 rounded-md bg-gold px-4 text-sm font-semibold text-navy hover:bg-[#e2b85f]">Today</button>
            )}
        </div>
    );
}

function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
    return <div className={`overflow-hidden rounded-xl border border-line bg-white shadow-[0_1px_2px_rgba(11,22,38,0.04)] ${className}`}>{children}</div>;
}

function CardHead({ title, meta }: { title: string; meta?: ReactNode }) {
    return (
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
            <h2 className="font-display text-base font-bold text-navy">{title}</h2>
            {meta}
        </div>
    );
}

function Stat({ icon: Icon, label, value, note, tone }: { icon: typeof Clock; label: string; value: string; note: string; tone?: 'ok' | 'warn' }) {
    return (
        <Card className="p-4 sm:p-5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-mute">
                <Icon className="h-4 w-4 shrink-0 text-bronze" aria-hidden="true" /> <span className="truncate">{label}</span>
            </div>
            <p className="mt-3 truncate font-display text-2xl font-bold text-navy sm:text-3xl">{value}</p>
            <p className={`mt-1 truncate text-xs font-medium sm:text-sm ${tone === 'ok' ? 'text-ok' : tone === 'warn' ? 'text-amber-700' : 'text-mute'}`}>{note}</p>
        </Card>
    );
}

function Empty({ children }: { children: ReactNode }) {
    return <p className="px-5 py-10 text-center text-sm text-mute">{children}</p>;
}

function ShowMore({ total, shown, open, onToggle }: { total: number; shown: number; open: boolean; onToggle: () => void }) {
    if (total <= shown) return null;
    return (
        <button onClick={onToggle} className="w-full border-t border-line py-3.5 text-sm font-semibold text-bronze hover:bg-paper hover:text-navy">
            {open ? 'Show less' : `Show all ${total}`}
        </button>
    );
}

/* ---------------- Sections ---------------- */

function OnDuty({ shifts, now, onSelfie }: { shifts: Shift[]; now: number; onSelfie: (s: Shift) => void }) {
    return (
        <Card>
            <CardHead title="On duty now" meta={<span className="rounded-full bg-ok/10 px-2.5 py-1 text-xs font-semibold text-ok">{shifts.length} active</span>} />
            {shifts.length === 0 ? (
                <Empty>No guard is clocked in at the moment.</Empty>
            ) : (
                <ul className="grid gap-px bg-line sm:grid-cols-2">
                    {shifts.map(s => (
                        <li key={s.id} className="flex items-center gap-4 bg-white px-5 py-4">
                            <button
                                onClick={() => s.selfie_url && onSelfie(s)}
                                disabled={!s.selfie_url}
                                className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full bg-paper ring-2 ring-ok/70 ring-offset-2"
                                aria-label={s.selfie_url ? `View clock-in photo of ${s.guards?.name ?? 'guard'}` : undefined}
                            >
                                {s.selfie_url ? <img src={s.selfie_url} alt="" className="h-full w-full object-cover" /> : <User className="h-full w-full p-3 text-mute" aria-hidden="true" />}
                            </button>
                            <div className="min-w-0">
                                <p className="truncate font-semibold text-navy">{s.guards?.name ?? 'Guard'}</p>
                                <p className="mt-0.5 text-sm text-mute">Since {formatTime(s.clock_in_time)}</p>
                                <p className="text-xs font-medium text-ok">{formatDuration(now - new Date(s.clock_in_time).getTime())} on duty</p>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </Card>
    );
}

const COVERAGE_STYLE: Record<string, { dot: string; text: string }> = {
    ok: { dot: 'bg-ok', text: 'text-ok' },
    late: { dot: 'bg-amber-500', text: 'text-amber-700' },
    none: { dot: 'bg-line', text: 'text-mute' },
};

function CoverageCard({ coverage, interval, isToday, now }: { coverage: Coverage[]; interval: number; isToday: boolean; now: number }) {
    const [open, setOpen] = useState(false);
    const shown = open ? coverage : coverage.slice(0, 6);
    const busiest = Math.max(1, ...coverage.map(c => c.count));
    return (
        <Card>
            <CardHead title="Patrol coverage" meta={<span className="text-xs text-mute">Round every {interval} min</span>} />
            {coverage.length === 0 ? (
                <Empty>No checkpoints are set up for this site yet.</Empty>
            ) : (
                <>
                    <ul className="divide-y divide-line">
                        {shown.map(({ checkpoint, count, last, state }) => {
                            const style = COVERAGE_STYLE[state];
                            return (
                                <li key={checkpoint.id} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-5 py-3.5 sm:grid-cols-[minmax(0,1fr)_140px_120px]">
                                    <div className="flex min-w-0 items-center gap-3">
                                        <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${style.dot}`} aria-hidden="true" />
                                        <span className="truncate font-medium text-navy">{checkpoint.name}</span>
                                    </div>
                                    <div className="order-last col-span-2 flex items-center gap-3 pl-5 sm:order-none sm:col-span-1 sm:pl-0">
                                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-paper-2">
                                            <div className="h-full rounded-full bg-navy" style={{ width: `${(count / busiest) * 100}%` }} />
                                        </div>
                                        <span className="w-6 text-right text-xs tabular-nums text-mute">{count}</span>
                                    </div>
                                    <span className={`text-right text-sm font-medium tabular-nums ${style.text}`}>
                                        {last ? (isToday && state === 'late' ? timeAgo(last.scanned_at, now) : formatTime(last.scanned_at)) : 'Not scanned'}
                                    </span>
                                </li>
                            );
                        })}
                    </ul>
                    <ShowMore total={coverage.length} shown={6} open={open} onToggle={() => setOpen(v => !v)} />
                </>
            )}
        </Card>
    );
}

function TimelineCard({ events, onSelfie }: { events: TimelineEvent[]; onSelfie: (s: Shift) => void }) {
    const [open, setOpen] = useState(false);
    const shown = open ? events : events.slice(0, 12);
    return (
        <Card>
            <CardHead title="Activity" meta={<span className="text-xs text-mute">{events.length} events</span>} />
            {events.length === 0 ? (
                <Empty>Nothing was recorded on this day.</Empty>
            ) : (
                <>
                    <ol className="px-5 py-2">
                        {shown.map((e, i) => {
                            const guard = (e.kind === 'scan' ? e.scan.guards?.name : e.shift.guards?.name) ?? 'Guard';
                            const auto = e.kind === 'out' && e.shift.status === 'auto_clocked_out';
                            const Icon = e.kind === 'scan' ? QrCode : e.kind === 'in' ? LogIn : LogOut;
                            return (
                                <li key={`${e.kind}-${e.kind === 'scan' ? e.scan.id : e.shift.id}`} className="relative flex gap-4 py-3">
                                    {i < shown.length - 1 && <span className="absolute left-[15px] top-11 h-[calc(100%-2rem)] w-px bg-line" aria-hidden="true" />}
                                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${e.kind === 'scan' ? 'bg-paper text-navy' : e.kind === 'in' ? 'bg-ok/10 text-ok' : auto ? 'bg-amber-50 text-amber-700' : 'bg-navy/5 text-navy'}`}>
                                        <Icon className="h-4 w-4" aria-hidden="true" />
                                    </span>
                                    <div className="min-w-0 flex-1 pt-1">
                                        <p className="text-sm text-ink">
                                            <span className="font-semibold text-navy">{guard}</span>{' '}
                                            {e.kind === 'scan' ? <>scanned <span className="font-medium">{e.checkpoint}</span></> : e.kind === 'in' ? 'clocked in' : auto ? 'was clocked out by the system' : 'clocked out'}
                                        </p>
                                        {e.kind === 'in' && e.shift.selfie_url && (
                                            <button onClick={() => onSelfie(e.shift)} className="mt-1 text-xs font-semibold text-bronze hover:text-navy">View photo</button>
                                        )}
                                    </div>
                                    <time className="shrink-0 pt-1 text-sm tabular-nums text-mute" dateTime={e.at}>{formatTime(e.at)}</time>
                                </li>
                            );
                        })}
                    </ol>
                    <ShowMore total={events.length} shown={12} open={open} onToggle={() => setOpen(v => !v)} />
                </>
            )}
        </Card>
    );
}

function ShiftRegister({ shifts, now, onDownload }: { shifts: Shift[]; now: number; onDownload: () => void }) {
    const [open, setOpen] = useState(false);
    const shown = open ? shifts : shifts.slice(0, 5);
    return (
        <Card>
            <CardHead
                title="Shift register"
                meta={
                    <button onClick={onDownload} className="flex items-center gap-1.5 rounded-md border border-line px-3 py-1.5 text-xs font-semibold text-navy hover:border-navy">
                        <Download className="h-3.5 w-3.5" aria-hidden="true" /> Report
                    </button>
                }
            />
            {shifts.length === 0 ? (
                <Empty>No shifts on this day.</Empty>
            ) : (
                <>
                    <ul className="divide-y divide-line">
                        {shown.map(s => (
                            <li key={s.id} className="px-5 py-3.5">
                                <div className="flex items-baseline justify-between gap-3">
                                    <p className="truncate font-medium text-navy">{s.guards?.name ?? 'Guard'}</p>
                                    <p className="shrink-0 text-sm tabular-nums text-mute">{formatDuration(shiftEnd(s, now) - new Date(s.clock_in_time).getTime())}</p>
                                </div>
                                <p className="mt-1 text-sm tabular-nums text-mute">
                                    {formatTime(s.clock_in_time)} – {isOpenShift(s) ? <span className="font-medium text-ok">on duty</span> : s.clock_out_time ? formatTime(s.clock_out_time) : '–'}
                                    {s.status === 'auto_clocked_out' && <span className="ml-2 rounded bg-amber-50 px-1.5 py-0.5 text-xs font-medium text-amber-700">auto</span>}
                                </p>
                            </li>
                        ))}
                    </ul>
                    <ShowMore total={shifts.length} shown={5} open={open} onToggle={() => setOpen(v => !v)} />
                </>
            )}
        </Card>
    );
}

function Team({ team }: { team: Assignment[] }) {
    const [open, setOpen] = useState(false);
    const shown = open ? team : team.slice(0, 5);
    return (
        <Card>
            <CardHead title="Appointed team" meta={<span className="text-xs text-mute">{team.length} guards</span>} />
            {team.length === 0 ? (
                <Empty>No guards appointed yet.</Empty>
            ) : (
                <>
                    <ul className="divide-y divide-line">
                        {shown.map((a, i) => (
                            <li key={`${a.guards?.name}-${i}`} className="flex items-center gap-3 px-5 py-3">
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-paper font-display text-sm font-bold text-navy">
                                    {(a.guards?.name ?? '?').charAt(0).toUpperCase()}
                                </span>
                                <div className="min-w-0 flex-1">
                                    <p className="truncate font-medium text-navy">{a.guards?.name ?? 'Guard'}</p>
                                    <p className="text-xs text-mute">{a.shift_slot ? `${a.shift_slot} shift` : 'Shift not set'}</p>
                                </div>
                                {a.guards?.phone && (
                                    <a href={`tel:${a.guards.phone}`} className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-navy hover:border-navy" aria-label={`Call ${a.guards.name}`}>
                                        <Phone className="h-4 w-4" aria-hidden="true" />
                                    </a>
                                )}
                            </li>
                        ))}
                    </ul>
                    <ShowMore total={team.length} shown={5} open={open} onToggle={() => setOpen(v => !v)} />
                </>
            )}
        </Card>
    );
}

function Help() {
    return (
        <div className="rounded-xl bg-navy p-6 text-white">
            <p className="font-display text-lg font-bold">Need something at your site?</p>
            <p className="mt-1.5 text-sm text-white/65">Our control room answers 24 hours a day.</p>
            <div className="mt-5 grid gap-2.5">
                <a href={`tel:${PHONE}`} className="flex h-11 items-center justify-center gap-2 rounded-md bg-gold text-sm font-semibold text-navy hover:bg-[#e2b85f]">
                    <Phone className="h-4 w-4" aria-hidden="true" /> Call {PHONE}
                </a>
                <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noreferrer" className="flex h-11 items-center justify-center gap-2 rounded-md border border-white/25 text-sm font-semibold hover:border-white/60">
                    <MessageCircle className="h-4 w-4" aria-hidden="true" /> WhatsApp us
                </a>
            </div>
        </div>
    );
}

function SelfieViewer({ shift, onClose }: { shift: Shift; onClose: () => void }) {
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-night/90 p-4" onClick={onClose} role="dialog" aria-modal="true" aria-label="Clock-in photo">
            <figure className="w-full max-w-sm overflow-hidden rounded-xl bg-white" onClick={e => e.stopPropagation()}>
                <img src={shift.selfie_url ?? ''} alt={`Clock-in photo of ${shift.guards?.name ?? 'guard'}`} className="aspect-[3/4] w-full bg-paper object-cover" />
                <figcaption className="flex items-center justify-between gap-3 p-4">
                    <div className="min-w-0">
                        <p className="truncate font-semibold text-navy">{shift.guards?.name ?? 'Guard'}</p>
                        <p className="text-sm text-mute">Clocked in at {formatTime(shift.clock_in_time)}</p>
                    </div>
                    <button onClick={onClose} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line" aria-label="Close">
                        <X className="h-4 w-4" />
                    </button>
                </figcaption>
            </figure>
        </div>
    );
}

/* ---------------- Full-screen states ---------------- */

function FullScreen({ children }: { children: ReactNode }) {
    return <div className="flex min-h-screen items-center justify-center bg-navy p-6 text-white">{children}</div>;
}

function Spinner({ label }: { label: string }) {
    return (
        <div className="flex flex-col items-center gap-4" role="status">
            <RefreshCw className="h-7 w-7 animate-spin text-gold" aria-hidden="true" />
            <p className="text-sm font-medium opacity-70">{label}</p>
        </div>
    );
}

function NoSites({ email, onSignOut, failed }: { email: string; onSignOut: () => void; failed: boolean }) {
    return (
        <FullScreen>
            <div className="max-w-md text-center">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-gold/40 text-gold">
                    <Building2 className="h-6 w-6" aria-hidden="true" />
                </span>
                <h1 className="mt-6 font-display text-2xl font-bold">{failed ? 'Could not load your sites' : 'No site linked yet'}</h1>
                <p className="mt-3 text-white/65">
                    {failed
                        ? 'Check your internet connection and try again.'
                        : <>Your account <span className="text-white">{email}</span> is not linked to a site. Ask us and we will connect it.</>}
                </p>
                <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                    <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noreferrer" className="flex h-11 items-center justify-center gap-2 rounded-md bg-gold px-5 text-sm font-semibold text-navy">
                        <MessageCircle className="h-4 w-4" aria-hidden="true" /> WhatsApp us
                    </a>
                    <button onClick={onSignOut} className="h-11 rounded-md border border-white/25 px-5 text-sm font-semibold">Sign out</button>
                </div>
            </div>
        </FullScreen>
    );
}
