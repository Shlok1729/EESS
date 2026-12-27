import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Building2, ChevronRight, Clock, QrCode, RefreshCw, ShieldCheck, Users } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { formatDuration, formatTime, timeAgo } from '../../lib/portal';
import { istDayStart, isActive, minutesSince, patrolInterval, type Guard, type Site } from '../../lib/admin';
import { Avatar, Badge, Button, Card, Empty, PageHeader, Stat } from './ui';

interface OpenShift {
    id: string;
    guard_id: string;
    site_id: string;
    clock_in_time: string;
    selfie_url: string | null;
}

interface Scan {
    guard_id: string;
    checkpoint_id: string;
    scanned_at: string;
}

interface Props {
    sites: Site[];
    guards: Guard[];
    onOpenSite: (siteId: string) => void;
}

export default function OverviewTab({ sites, guards, onOpenSite }: Props) {
    const [shifts, setShifts] = useState<OpenShift[]>([]);
    const [scans, setScans] = useState<Scan[]>([]);
    const [checkpointNames, setCheckpointNames] = useState<Map<string, string>>(new Map());
    const [loading, setLoading] = useState(true);
    const [now, setNow] = useState(Date.now());

    const load = useCallback(async () => {
        const [shiftRes, scanRes, cpRes] = await Promise.all([
            supabase.from('attendance_logs').select('id, guard_id, site_id, clock_in_time, selfie_url').eq('status', 'clocked_in').order('clock_in_time'),
            supabase.from('patrol_logs').select('guard_id, checkpoint_id, scanned_at').gte('scanned_at', istDayStart().toISOString()).order('scanned_at', { ascending: false }).limit(5000),
            supabase.from('checkpoints').select('id, name'),
        ]);
        setShifts((shiftRes.data ?? []) as OpenShift[]);
        setScans((scanRes.data ?? []) as Scan[]);
        setCheckpointNames(new Map((cpRes.data ?? []).map((c: { id: string; name: string }) => [c.id, c.name])));
        setNow(Date.now());
        setLoading(false);
    }, []);

    useEffect(() => { load(); }, [load]);

    // Live: refresh on any clock-in, clock-out or scan
    useEffect(() => {
        let timer: ReturnType<typeof setTimeout>;
        const soon = () => { clearTimeout(timer); timer = setTimeout(load, 800); };
        const channel = supabase.channel('admin-overview')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance_logs' }, soon)
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'patrol_logs' }, soon)
            .subscribe();
        const tick = setInterval(() => setNow(Date.now()), 30000);
        return () => { clearTimeout(timer); clearInterval(tick); supabase.removeChannel(channel); };
    }, [load]);

    const guardName = useMemo(() => new Map(guards.map(g => [g.id, g.name])), [guards]);
    const siteById = useMemo(() => new Map(sites.map(s => [s.id, s])), [sites]);

    const onDuty = useMemo(() => shifts.map(shift => {
        const site = siteById.get(shift.site_id);
        const last = scans.find(s => s.guard_id === shift.guard_id && s.scanned_at >= shift.clock_in_time) ?? null;
        const idle = minutesSince(last?.scanned_at ?? shift.clock_in_time, now);
        return { shift, site, last, idle, overdue: idle > patrolInterval(site) };
    }).sort((a, b) => Number(b.overdue) - Number(a.overdue) || b.idle - a.idle), [shifts, scans, siteById, now]);

    const overdue = onDuty.filter(d => d.overdue).length;

    return (
        <>
            <PageHeader
                kicker="Control room"
                title="Overview"
                subtitle={`Live across all sites · ${new Date(now).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'long' })}`}
                actions={<Button variant="outline" size="sm" icon={RefreshCw} onClick={load}>Refresh</Button>}
            />

            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                <Stat icon={ShieldCheck} label="On duty now" value={shifts.length} note={`${new Set(shifts.map(s => s.site_id)).size} of ${sites.length} sites covered`} tone={shifts.length ? 'ok' : undefined} />
                <Stat icon={AlertTriangle} label="Overdue" value={overdue} note={overdue ? 'Needs a call' : 'All on track'} tone={overdue ? 'danger' : 'ok'} />
                <Stat icon={QrCode} label="Scans today" value={scans.length} note="Since midnight" />
                <Stat icon={Users} label="Active guards" value={guards.filter(isActive).length} note={`${sites.length} sites`} />
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-3">
                <Card className="lg:col-span-2" title="On duty now" meta="Most overdue first" action={overdue > 0 ? <Badge tone="danger" dot>{overdue} overdue</Badge> : undefined}>
                    {loading ? (
                        <p className="px-5 py-10 text-center text-sm text-mute">Loading…</p>
                    ) : onDuty.length === 0 ? (
                        <Empty icon={ShieldCheck} title="Nobody is clocked in" text="Guards appear here the moment they clock in on the guard terminal." />
                    ) : (
                        <ul className="divide-y divide-line">
                            {onDuty.map(({ shift, site, last, idle, overdue: late }) => (
                                <li key={shift.id}>
                                    <button onClick={() => onOpenSite(shift.site_id)} className="flex w-full items-center gap-4 px-5 py-3.5 text-left transition-colors hover:bg-paper/60">
                                        <Avatar name={guardName.get(shift.guard_id) ?? '?'} src={shift.selfie_url} ring={late ? 'danger' : 'ok'} />
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate font-semibold text-navy">{guardName.get(shift.guard_id) ?? 'Guard'}</p>
                                            <p className="truncate text-sm text-mute">
                                                {site?.name ?? 'Site'} · in at {formatTime(shift.clock_in_time)} · {formatDuration(now - new Date(shift.clock_in_time).getTime())}
                                            </p>
                                            <p className="truncate text-xs text-mute">
                                                {last ? `Last scan: ${checkpointNames.get(last.checkpoint_id) ?? 'checkpoint'}, ${timeAgo(last.scanned_at, now)}` : 'No scans yet this shift'}
                                            </p>
                                        </div>
                                        {late ? <Badge tone="danger">{formatDuration(idle * 60000)} idle</Badge> : <Badge tone="ok">On track</Badge>}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </Card>

                <Card title="Sites" meta="Guards on duty per site">
                    {sites.length === 0 ? (
                        <Empty icon={Building2} title="No sites yet" text="Add your first site from the Sites tab." />
                    ) : (
                        <ul className="divide-y divide-line">
                            {sites.map(site => {
                                const here = onDuty.filter(d => d.shift.site_id === site.id);
                                const lateHere = here.filter(d => d.overdue).length;
                                return (
                                    <li key={site.id}>
                                        <button onClick={() => onOpenSite(site.id)} className="flex w-full items-center gap-3 px-5 py-3.5 text-left transition-colors hover:bg-paper/60">
                                            <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${lateHere ? 'bg-red-500' : here.length ? 'bg-ok' : 'bg-line'}`} aria-hidden="true" />
                                            <span className="min-w-0 flex-1">
                                                <span className="block truncate font-medium text-navy">{site.name}</span>
                                                <span className="flex items-center gap-1 text-xs text-mute"><Clock className="h-3 w-3" aria-hidden="true" /> {here.length} on duty{lateHere ? `, ${lateHere} overdue` : ''}</span>
                                            </span>
                                            <ChevronRight className="h-4 w-4 text-mute" aria-hidden="true" />
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </Card>
            </div>
        </>
    );
}
