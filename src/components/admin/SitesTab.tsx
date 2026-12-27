import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
    ArrowLeft, Building2, Check, Crosshair, Download, ExternalLink, Link2, Mail, MapPin, Pencil, Phone, Plus, Printer,
    QrCode, Search, ShieldCheck, Trash2, UserPlus, Users,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { formatDuration, formatTime, timeAgo } from '../../lib/portal';
import { downloadQRCode, printQRCode } from '../../lib/qr';
import {
    isActive, mapsUrl, minutesSince, parseCoordinates, patrolInterval, shiftSlots,
    type Checkpoint, type Guard, type Notify, type Site,
} from '../../lib/admin';
import { Avatar, Badge, Button, Card, Empty, Field, IconButton, Modal, PageHeader, inputClass } from './ui';

interface Props {
    sites: Site[];
    guards: Guard[];
    selectedId: string | null;
    onSelect: (id: string | null) => void;
    onSitesChanged: () => Promise<void>;
    notify: Notify;
}

export default function SitesTab({ sites, guards, selectedId, onSelect, onSitesChanged, notify }: Props) {
    const [query, setQuery] = useState('');
    const [form, setForm] = useState<Site | 'new' | null>(null);
    const selected = sites.find(s => s.id === selectedId) ?? null;
    const shown = sites.filter(s => `${s.name} ${s.address ?? ''}`.toLowerCase().includes(query.toLowerCase()));

    const list = (
        <Card
            title={`All sites (${sites.length})`}
            action={<Button size="sm" variant="gold" icon={Plus} onClick={() => setForm('new')}>Add site</Button>}
        >
            {sites.length > 4 && (
                <div className="border-b border-line p-3">
                    <label className="relative block">
                        <span className="sr-only">Search sites</span>
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" aria-hidden="true" />
                        <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search sites" className={`${inputClass} h-10 pl-9`} />
                    </label>
                </div>
            )}
            {sites.length === 0 ? (
                <Empty icon={Building2} title="No sites yet" text="Add a site to start appointing guards and printing checkpoint QR codes." action={<Button variant="gold" icon={Plus} onClick={() => setForm('new')}>Add site</Button>} />
            ) : (
                <ul className="divide-y divide-line">
                    {shown.map(site => {
                        const active = site.id === selectedId;
                        return (
                            <li key={site.id}>
                                <button onClick={() => onSelect(site.id)} className={`relative block w-full px-5 py-3.5 text-left transition-colors ${active ? 'bg-paper' : 'hover:bg-paper/60'}`}>
                                    {active && <span className="absolute inset-y-0 left-0 w-0.5 bg-gold" aria-hidden="true" />}
                                    <span className="block truncate font-semibold text-navy">{site.name}</span>
                                    <span className="mt-1 flex min-w-0 items-center gap-2 text-xs text-mute">
                                        <Badge tone="info">{site.shift_mode || 12}-hour</Badge>
                                        <span className="min-w-0 truncate">{site.address || 'No address'}</span>
                                    </span>
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}
        </Card>
    );

    return (
        <>
            {!selected && <PageHeader kicker="Operations" title="Sites" subtitle="Locations, teams, shifts and patrol checkpoints." />}

            <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
                <div className={`min-w-0 ${selected ? 'hidden lg:block' : ''}`}>{list}</div>
                {selected ? (
                    <SiteDetail key={selected.id} site={selected} guards={guards} onBack={() => onSelect(null)} onEdit={() => setForm(selected)} notify={notify} />
                ) : (
                    sites.length > 0 && (
                        <div className="hidden lg:block">
                            <Card><Empty icon={Building2} title="Choose a site" text="Pick a site on the left to see its team, checkpoints and live patrols." /></Card>
                        </div>
                    )
                )}
            </div>

            {form && (
                <SiteForm
                    site={form === 'new' ? null : form}
                    onClose={() => setForm(null)}
                    onSaved={async saved => {
                        setForm(null);
                        await onSitesChanged();
                        onSelect(saved.id);
                        notify(form === 'new' ? `${saved.name} added` : 'Site updated');
                    }}
                    notify={notify}
                />
            )}
        </>
    );
}

/* ---------------- Add / edit site ---------------- */

function SiteForm({ site, onClose, onSaved, notify }: { site: Site | null; onClose: () => void; onSaved: (s: Site) => void; notify: Notify }) {
    const [values, setValues] = useState({
        name: site?.name ?? '',
        address: site?.address ?? '',
        lat: site?.lat != null ? String(site.lat) : '',
        lng: site?.lng != null ? String(site.lng) : '',
        radius: String(site?.radius_meters ?? 100),
        shift_mode: site?.shift_mode ?? 12,
        interval: String(site?.patrol_interval_mins ?? 60),
        client_email: site?.client_email ?? '',
    });
    const [link, setLink] = useState('');
    const [saving, setSaving] = useState(false);
    const [locating, setLocating] = useState(false);
    const set = (patch: Partial<typeof values>) => setValues(v => ({ ...v, ...patch }));

    const readLink = (text: string) => {
        setLink(text);
        const c = parseCoordinates(text);
        if (c) set({ lat: c.lat.toFixed(6), lng: c.lng.toFixed(6) });
    };

    const useMyLocation = () => {
        if (!navigator.geolocation) return notify('This device cannot share its location.', 'error');
        setLocating(true);
        navigator.geolocation.getCurrentPosition(
            pos => { set({ lat: pos.coords.latitude.toFixed(6), lng: pos.coords.longitude.toFixed(6) }); setLocating(false); },
            () => { notify('Could not get your location. Allow location access and try again.', 'error'); setLocating(false); },
            { enableHighAccuracy: true, timeout: 15000 },
        );
    };

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        if (!values.name.trim()) return;
        setSaving(true);
        const row = {
            name: values.name.trim(),
            address: values.address.trim() || null,
            lat: values.lat ? Number(values.lat) : null,
            lng: values.lng ? Number(values.lng) : null,
            radius_meters: Number(values.radius) || 100,
            shift_mode: values.shift_mode,
            patrol_interval_mins: Number(values.interval) || 60,
            client_email: values.client_email.trim().toLowerCase() || null,
        };
        const res = site
            ? await supabase.from('sites').update(row).eq('id', site.id).select().single()
            : await supabase.from('sites').insert([row]).select().single();
        setSaving(false);
        if (res.error || !res.data) return notify(`Could not save the site. ${res.error?.message ?? ''}`, 'error');
        onSaved(res.data as Site);
    };

    const hasCoords = values.lat !== '' && values.lng !== '';
    const preview = hasCoords ? mapsUrl({ lat: Number(values.lat), lng: Number(values.lng) }) : null;

    return (
        <Modal
            title={site ? `Edit ${site.name}` : 'Add a site'}
            subtitle="Guards can only clock in inside the geo-fence around this location."
            onClose={onClose}
            wide
            footer={
                <>
                    <Button variant="outline" onClick={onClose}>Cancel</Button>
                    <Button type="submit" form="site-form" disabled={saving}>{saving ? 'Saving…' : site ? 'Save changes' : 'Add site'}</Button>
                </>
            }
        >
            <form id="site-form" onSubmit={submit} className="grid gap-5 sm:grid-cols-2">
                <Field label="Site name *" className="sm:col-span-2">
                    <input required value={values.name} onChange={e => set({ name: e.target.value })} className={inputClass} placeholder="e.g. Mannat Haveli" />
                </Field>
                <Field label="Address" className="sm:col-span-2">
                    <input value={values.address} onChange={e => set({ address: e.target.value })} className={inputClass} placeholder="e.g. NH-9, Moradabad" />
                </Field>

                <fieldset className="rounded-lg border border-line bg-paper/50 p-4 sm:col-span-2">
                    <legend className="px-1 text-sm font-semibold text-navy">Location and geo-fence</legend>
                    <Field label="Paste a Google Maps link" hint="Drop a pin in Google Maps, tap Share, copy the link and paste it here. Long links work best.">
                        <input value={link} onChange={e => readLink(e.target.value)} className={inputClass} placeholder="https://www.google.com/maps/…@28.83,78.77…" />
                    </Field>
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                        <Button size="sm" variant="outline" icon={Crosshair} onClick={useMyLocation} disabled={locating}>{locating ? 'Locating…' : 'Use my current location'}</Button>
                        <span className="text-xs text-mute">Best done standing at the site gate.</span>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                        <Field label="Latitude"><input value={values.lat} onChange={e => set({ lat: e.target.value })} inputMode="decimal" className={inputClass} placeholder="28.8386" /></Field>
                        <Field label="Longitude"><input value={values.lng} onChange={e => set({ lng: e.target.value })} inputMode="decimal" className={inputClass} placeholder="78.7733" /></Field>
                        <Field label="Radius (metres)" className="col-span-2 sm:col-span-1"><input type="number" min={20} max={2000} value={values.radius} onChange={e => set({ radius: e.target.value })} className={inputClass} /></Field>
                    </div>
                    {preview ? (
                        <a href={preview} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-bronze hover:text-navy">
                            <MapPin className="h-4 w-4" aria-hidden="true" /> Check this point on Google Maps <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                    ) : (
                        <p className="mt-3 text-xs text-amber-700">Without a location, guards will not be able to clock in here.</p>
                    )}
                </fieldset>

                <Field label="Shift pattern">
                    <select value={values.shift_mode} onChange={e => set({ shift_mode: Number(e.target.value) })} className={inputClass}>
                        <option value={12}>12-hour: Day and Night</option>
                        <option value={8}>8-hour: Morning, Day and Night</option>
                    </select>
                </Field>
                <Field label="Patrol round every (minutes)" hint="A guard is flagged when they go longer than this without a scan.">
                    <input type="number" min={10} max={480} value={values.interval} onChange={e => set({ interval: e.target.value })} className={inputClass} />
                </Field>
                <Field label="Client login email" hint="The client signs in to the client portal with this email. Leave blank for now if not needed." className="sm:col-span-2">
                    <input type="email" value={values.client_email} onChange={e => set({ client_email: e.target.value })} className={inputClass} placeholder="manager@client.com" />
                </Field>
            </form>
        </Modal>
    );
}

/* ---------------- One site ---------------- */

interface TeamMember extends Guard {
    shift_slot: string;
    completed_shifts: number;
    on_duty: boolean;
    selfie: string | null;
    clock_in_time: string | null;
}

interface Scan {
    id: string;
    guard_id: string;
    checkpoint_id: string;
    scanned_at: string;
}

function SiteDetail({ site, guards, onBack, onEdit, notify }: { site: Site; guards: Guard[]; onBack: () => void; onEdit: () => void; notify: Notify }) {
    const [team, setTeam] = useState<TeamMember[]>([]);
    const [checkpoints, setCheckpoints] = useState<Checkpoint[]>([]);
    const [cpGuards, setCpGuards] = useState<Record<string, string[]>>({});
    const [scans, setScans] = useState<Scan[]>([]);
    const [now, setNow] = useState(Date.now());
    const [newCheckpoint, setNewCheckpoint] = useState('');
    const [showTeam, setShowTeam] = useState(false);
    const [linkFor, setLinkFor] = useState<Checkpoint | null>(null);

    const load = useCallback(async () => {
        const { data: cpData } = await supabase.from('checkpoints').select('*').eq('site_id', site.id).order('created_at');
        const cps = (cpData ?? []) as Checkpoint[];
        const cpIds = cps.map(c => c.id);

        const since = new Date(Date.now() - 24 * 3600000).toISOString();
        const [assignRes, cpAssignRes, scanRes, attRes] = await Promise.all([
            supabase.from('site_assignments').select('guard_id, shift_slot, guards(*)').eq('site_id', site.id),
            cpIds.length ? supabase.from('checkpoint_assignments').select('checkpoint_id, guard_id').in('checkpoint_id', cpIds) : Promise.resolve({ data: [] }),
            cpIds.length ? supabase.from('patrol_logs').select('id, guard_id, checkpoint_id, scanned_at').in('checkpoint_id', cpIds).gte('scanned_at', since).order('scanned_at', { ascending: false }) : Promise.resolve({ data: [] }),
            supabase.from('attendance_logs').select('guard_id, status, selfie_url, clock_in_time').eq('site_id', site.id),
        ]);

        const map: Record<string, string[]> = {};
        (cpAssignRes.data ?? []).forEach((r: { checkpoint_id: string; guard_id: string }) => { (map[r.checkpoint_id] ??= []).push(r.guard_id); });

        const attendance = (attRes.data ?? []) as { guard_id: string; status: string; selfie_url: string | null; clock_in_time: string }[];
        const members = ((assignRes.data ?? []) as unknown as { guard_id: string; shift_slot: string | null; guards: Guard | null }[])
            .filter(a => a.guards)
            .map(a => {
                const logs = attendance.filter(l => l.guard_id === a.guard_id);
                const open = logs.find(l => l.status === 'clocked_in');
                return {
                    ...(a.guards as Guard),
                    shift_slot: a.shift_slot || 'Day',
                    completed_shifts: logs.filter(l => l.status === 'clocked_out' || l.status === 'auto_clocked_out').length,
                    on_duty: !!open,
                    selfie: open?.selfie_url ?? null,
                    clock_in_time: open?.clock_in_time ?? null,
                };
            })
            .sort((x, y) => Number(y.on_duty) - Number(x.on_duty) || x.name.localeCompare(y.name));

        setCheckpoints(cps);
        setCpGuards(map);
        setScans((scanRes.data ?? []) as Scan[]);
        setTeam(members);
        setNow(Date.now());
    }, [site.id]);

    useEffect(() => { load(); }, [load]);

    const checkpointIds = useMemo(() => new Set(checkpoints.map(c => c.id)), [checkpoints]);
    useEffect(() => {
        let timer: ReturnType<typeof setTimeout>;
        const soon = () => { clearTimeout(timer); timer = setTimeout(load, 600); };
        const channel = supabase.channel(`admin-site-${site.id}`)
            .on('postgres_changes', { event: '*', schema: 'public', table: 'attendance_logs', filter: `site_id=eq.${site.id}` }, soon)
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'patrol_logs' }, p => { if (checkpointIds.has((p.new as Scan).checkpoint_id)) soon(); })
            .subscribe();
        const tick = setInterval(() => setNow(Date.now()), 30000);
        return () => { clearTimeout(timer); clearInterval(tick); supabase.removeChannel(channel); };
    }, [site.id, load, checkpointIds]);

    const nameOf = (id: string) => team.find(g => g.id === id)?.name ?? guards.find(g => g.id === id)?.name;
    const cpName = (id: string) => checkpoints.find(c => c.id === id)?.name ?? 'Checkpoint';
    const namesFor = (cpId: string) => (cpGuards[cpId] ?? []).map(nameOf).filter(Boolean) as string[];

    const addCheckpoint = async (e: FormEvent) => {
        e.preventDefault();
        const name = newCheckpoint.trim();
        if (!name) return;
        const { data, error } = await supabase.from('checkpoints').insert([{ site_id: site.id, name }]).select().single();
        if (error || !data) return notify(`Could not add the checkpoint. ${error?.message ?? ''}`, 'error');
        setCheckpoints(c => [...c, data as Checkpoint]);
        setNewCheckpoint('');
    };

    const deleteCheckpoint = async (cp: Checkpoint) => {
        if (!window.confirm(`Delete the checkpoint "${cp.name}"? Its printed QR code will stop working.`)) return;
        await supabase.from('checkpoint_assignments').delete().eq('checkpoint_id', cp.id);
        const { error } = await supabase.from('checkpoints').delete().eq('id', cp.id);
        if (error) {
            notify('This checkpoint has patrol history, so it cannot be deleted. Rename it instead or leave it unassigned.', 'error');
            load();
            return;
        }
        setCheckpoints(c => c.filter(x => x.id !== cp.id));
        notify('Checkpoint deleted');
    };

    const onDuty = team.filter(g => g.on_duty);
    const interval = patrolInterval(site);
    const map = mapsUrl(site);

    return (
        <div className="min-w-0 space-y-6">
            {/* Header */}
            <div>
                <button onClick={onBack} className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-bronze hover:text-navy lg:hidden">
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All sites
                </button>
                <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-bronze">Site</p>
                        <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-navy sm:text-3xl">{site.name}</h1>
                        {site.address && <p className="mt-1.5 flex items-start gap-1.5 text-sm text-mute"><MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {site.address}</p>}
                    </div>
                    <Button variant="outline" size="sm" icon={Pencil} onClick={onEdit} aria-label="Edit site"><span className="sm:hidden">Edit</span><span className="hidden sm:inline">Edit site</span></Button>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                    <Badge tone="info">{site.shift_mode || 12}-hour shifts</Badge>
                    <Badge tone="info">Round every {interval} min</Badge>
                    {map ? (
                        <a href={map} target="_blank" rel="noreferrer"><Badge tone="info"><MapPin className="h-3 w-3" aria-hidden="true" /> Geo-fence {site.radius_meters ?? 100} m ↗</Badge></a>
                    ) : (
                        <Badge tone="warn">No location set: guards cannot clock in</Badge>
                    )}
                    {site.client_email ? <Badge tone="gold"><Mail className="h-3 w-3 shrink-0" aria-hidden="true" /> <span className="truncate">{site.client_email}</span></Badge> : <Badge>No client login</Badge>}
                </div>
            </div>

            {/* Live patrol */}
            <Card title="Live patrol" meta={`${onDuty.length} on duty · flagged after ${interval} min without a scan`}>
                {onDuty.length === 0 ? (
                    <Empty icon={ShieldCheck} title="Nobody on duty here" text="When a guard clocks in, their patrol status shows here live." />
                ) : (
                    <ul className="grid grid-cols-1 gap-px bg-line sm:grid-cols-2 [&>*]:min-w-0">
                        {onDuty.map(g => {
                            const last = scans.find(s => s.guard_id === g.id && g.clock_in_time && s.scanned_at >= g.clock_in_time);
                            const idle = minutesSince(last?.scanned_at ?? g.clock_in_time ?? new Date().toISOString(), now);
                            const late = idle > interval;
                            return (
                                <li key={g.id} className={`flex items-start gap-3 p-4 ${late ? 'bg-red-50' : 'bg-white'}`}>
                                    <Avatar name={g.name} src={g.selfie} size={44} ring={late ? 'danger' : 'ok'} />
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate font-semibold text-navy">{g.name}</p>
                                        <p className="truncate text-xs text-mute">{last ? `${cpName(last.checkpoint_id)} · ${timeAgo(last.scanned_at, now)}` : 'No scans yet this shift'}</p>
                                        <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                                            {late ? <Badge tone="danger">Overdue {formatDuration(idle * 60000)}</Badge> : <Badge tone="ok">On track</Badge>}
                                            <span className="text-xs text-mute">In at {g.clock_in_time ? formatTime(g.clock_in_time) : '–'}</span>
                                        </div>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </Card>

            <div className="grid gap-6 2xl:grid-cols-2">
                {/* Team */}
                <Card
                    title={`Team (${team.length})`}
                    meta="Guards appointed to this site and their shift"
                    action={<Button size="sm" variant="outline" icon={Users} onClick={() => setShowTeam(true)}>Manage team</Button>}
                >
                    {team.length === 0 ? (
                        <Empty icon={Users} title="No guards appointed" text="Appoint guards so they can clock in at this site." action={<Button size="sm" icon={UserPlus} onClick={() => setShowTeam(true)}>Appoint guards</Button>} />
                    ) : (
                        <ul className="divide-y divide-line">
                            {team.map(g => {
                                const qrCount = Object.values(cpGuards).filter(ids => ids.includes(g.id)).length;
                                return (
                                    <li key={g.id} className="flex items-center gap-3 px-4 py-3.5 sm:px-5">
                                        <Avatar name={g.name} src={g.selfie} ring={g.on_duty ? 'ok' : undefined} />
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate font-semibold text-navy">{g.name}</p>
                                            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                                                {g.on_duty ? <Badge tone="ok" dot>On duty</Badge> : <Badge>Off duty</Badge>}
                                                <span className="text-xs font-medium text-ink">{g.shift_slot} shift</span>
                                            </div>
                                            <p className="mt-1 text-xs text-mute">
                                                {g.completed_shifts} {g.completed_shifts === 1 ? 'shift' : 'shifts'} done
                                                <span aria-hidden="true"> · </span>
                                                <span className={qrCount ? '' : 'text-red-700'}>{qrCount} {qrCount === 1 ? 'checkpoint' : 'checkpoints'}</span>
                                            </p>
                                        </div>
                                        {g.phone && <a href={`tel:${g.phone}`} aria-label={`Call ${g.name}`} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-line text-navy hover:border-navy"><Phone className="h-4 w-4" /></a>}
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </Card>

                {/* Checkpoints */}
                <Card title={`Checkpoints (${checkpoints.length})`} meta="Print the QR codes and fix them at each point">
                    <form onSubmit={addCheckpoint} className="flex gap-2 border-b border-line p-4">
                        <label className="sr-only" htmlFor="new-checkpoint">New checkpoint name</label>
                        <input id="new-checkpoint" value={newCheckpoint} onChange={e => setNewCheckpoint(e.target.value)} placeholder="e.g. Back wall" className={`${inputClass} h-10`} />
                        <Button type="submit" size="sm" icon={Plus} className="h-10" disabled={!newCheckpoint.trim()}>Add</Button>
                    </form>
                    {checkpoints.length === 0 ? (
                        <Empty icon={QrCode} title="No checkpoints yet" text="Add the points guards must scan on each round." />
                    ) : (
                        <ul className="divide-y divide-line">
                            {checkpoints.map(cp => {
                                const names = namesFor(cp.id);
                                return (
                                    <li key={cp.id} className="flex flex-wrap items-center gap-x-3 gap-y-3 px-4 py-3.5 sm:flex-nowrap sm:px-5 sm:py-3">
                                        <span className="shrink-0 rounded border border-line bg-white p-1"><QRCodeSVG value={cp.id} size={40} /></span>
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate font-semibold text-navy">{cp.name}</p>
                                            <p className={`truncate text-xs ${names.length ? 'text-mute' : 'text-red-700'}`}>{names.length ? names.join(', ') : 'No guards linked'}</p>
                                        </div>
                                        <div className="grid w-full grid-cols-3 gap-2 sm:hidden">
                                            <Button size="sm" variant="outline" icon={Link2} onClick={() => setLinkFor(cp)} aria-label={`Link guards to ${cp.name}`}>Guards</Button>
                                            <Button size="sm" variant="outline" icon={Printer} onClick={() => printQRCode(cp.id, cp.name, names)} aria-label={`Print QR for ${cp.name}`}>Print</Button>
                                            <Button size="sm" variant="outline" icon={Trash2} onClick={() => deleteCheckpoint(cp)} aria-label={`Delete ${cp.name}`} className="hover:border-red-400 hover:text-red-700">Delete</Button>
                                        </div>
                                        <div className="hidden shrink-0 gap-1.5 sm:flex">
                                            <IconButton icon={Link2} label={`Link guards to ${cp.name}`} onClick={() => setLinkFor(cp)} />
                                            <IconButton icon={Download} label={`Download QR for ${cp.name}`} onClick={() => downloadQRCode(cp.id, cp.name, names)} className="hidden sm:flex" />
                                            <IconButton icon={Printer} label={`Print QR for ${cp.name}`} onClick={() => printQRCode(cp.id, cp.name, names)} />
                                            <IconButton icon={Trash2} label={`Delete ${cp.name}`} onClick={() => deleteCheckpoint(cp)} className="hover:border-red-400 hover:text-red-700" />
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </Card>
            </div>

            {showTeam && <TeamModal site={site} guards={guards} team={team} onClose={() => { setShowTeam(false); load(); }} notify={notify} />}
            {linkFor && (
                <LinkGuardsModal
                    checkpoint={linkFor}
                    team={team}
                    linked={cpGuards[linkFor.id] ?? []}
                    onChange={ids => setCpGuards(m => ({ ...m, [linkFor.id]: ids }))}
                    onClose={() => setLinkFor(null)}
                    notify={notify}
                />
            )}
        </div>
    );
}

/* ---------------- Appoint guards and shifts ---------------- */

function TeamModal({ site, guards, team, onClose, notify }: { site: Site; guards: Guard[]; team: TeamMember[]; onClose: () => void; notify: Notify }) {
    const [slots, setSlots] = useState<Record<string, string>>(() => Object.fromEntries(team.map(g => [g.id, g.shift_slot])));
    const [query, setQuery] = useState('');
    const options = shiftSlots(site.shift_mode);
    const active = guards.filter(isActive).filter(g => g.name.toLowerCase().includes(query.toLowerCase()));

    const toggle = async (guard: Guard) => {
        if (slots[guard.id]) {
            const { error } = await supabase.from('site_assignments').delete().match({ site_id: site.id, guard_id: guard.id });
            if (error) return notify(`Could not remove ${guard.name}.`, 'error');
            setSlots(s => { const next = { ...s }; delete next[guard.id]; return next; });
        } else {
            const slot = options[0].value;
            const { error } = await supabase.from('site_assignments').insert([{ site_id: site.id, guard_id: guard.id, shift_slot: slot }]);
            if (error) return notify(`Could not appoint ${guard.name}.`, 'error');
            setSlots(s => ({ ...s, [guard.id]: slot }));
        }
    };

    const changeSlot = async (guardId: string, slot: string) => {
        setSlots(s => ({ ...s, [guardId]: slot }));
        const { error } = await supabase.from('site_assignments').update({ shift_slot: slot }).match({ site_id: site.id, guard_id: guardId });
        if (error) notify('Could not change the shift.', 'error');
    };

    return (
        <Modal title="Manage team" subtitle={`${site.name} · ${site.shift_mode || 12}-hour shifts`} onClose={onClose} footer={<Button onClick={onClose}>Done</Button>}>
            <label className="relative mb-4 block">
                <span className="sr-only">Search guards</span>
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" aria-hidden="true" />
                <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search guards" className={`${inputClass} pl-9`} />
            </label>
            {active.length === 0 ? (
                <p className="py-8 text-center text-sm text-mute">No active guards. Add guards in the Guards tab first.</p>
            ) : (
                <ul className="space-y-2">
                    {active.map(g => {
                        const slot = slots[g.id];
                        return (
                            <li key={g.id} className={`rounded-lg border p-3 transition-colors ${slot ? 'border-navy bg-paper/50' : 'border-line'}`}>
                                <button onClick={() => toggle(g)} className="flex w-full items-center gap-3 text-left" aria-pressed={!!slot}>
                                    <Avatar name={g.name} size={36} />
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate font-semibold text-navy">{g.name}</span>
                                        <span className="block text-xs text-mute">{g.phone || 'No phone'}</span>
                                    </span>
                                    <span className={`flex h-6 w-6 items-center justify-center rounded-md border ${slot ? 'border-navy bg-navy text-white' : 'border-line'}`}>
                                        {slot && <Check className="h-4 w-4" aria-hidden="true" />}
                                    </span>
                                </button>
                                {slot && (
                                    <div className="mt-3 flex flex-wrap gap-1.5 border-t border-line pt-3" role="radiogroup" aria-label={`Shift for ${g.name}`}>
                                        {options.map(o => (
                                            <button
                                                key={o.value}
                                                role="radio"
                                                aria-checked={slot === o.value}
                                                onClick={() => changeSlot(g.id, o.value)}
                                                className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${slot === o.value ? 'border-navy bg-navy text-white' : 'border-line bg-white text-navy hover:border-navy'}`}
                                            >
                                                {o.label} <span className={slot === o.value ? 'text-gold' : 'text-mute'}>{o.hours}</span>
                                            </button>
                                        ))}
                                        {!options.some(o => o.value === slot) && <Badge tone="warn">{slot} is not a shift at this site</Badge>}
                                    </div>
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}
        </Modal>
    );
}

/* ---------------- Link guards to a checkpoint ---------------- */

function LinkGuardsModal({ checkpoint, team, linked, onChange, onClose, notify }: {
    checkpoint: Checkpoint; team: TeamMember[]; linked: string[]; onChange: (ids: string[]) => void; onClose: () => void; notify: Notify;
}) {
    const toggle = async (guardId: string) => {
        if (linked.includes(guardId)) {
            const { error } = await supabase.from('checkpoint_assignments').delete().match({ checkpoint_id: checkpoint.id, guard_id: guardId });
            if (error) return notify('Could not unlink the guard.', 'error');
            onChange(linked.filter(id => id !== guardId));
        } else {
            const { error } = await supabase.from('checkpoint_assignments').insert([{ checkpoint_id: checkpoint.id, guard_id: guardId }]);
            if (error) return notify('Could not link the guard.', 'error');
            onChange([...linked, guardId]);
        }
    };
    const linkAll = async () => {
        const missing = team.filter(g => !linked.includes(g.id));
        if (!missing.length) return;
        const { error } = await supabase.from('checkpoint_assignments').insert(missing.map(g => ({ checkpoint_id: checkpoint.id, guard_id: g.id })));
        if (error) return notify('Could not link everyone.', 'error');
        onChange([...linked, ...missing.map(g => g.id)]);
    };

    return (
        <Modal
            title={`Who scans "${checkpoint.name}"?`}
            subtitle="Only linked guards see this checkpoint in their patrol round."
            onClose={onClose}
            footer={<>{team.length > 1 && <Button variant="outline" onClick={linkAll}>Link whole team</Button>}<Button onClick={onClose}>Done</Button></>}
        >
            {team.length === 0 ? (
                <p className="py-8 text-center text-sm text-mute">Appoint guards to this site first.</p>
            ) : (
                <ul className="space-y-2">
                    {team.map(g => {
                        const on = linked.includes(g.id);
                        return (
                            <li key={g.id}>
                                <button onClick={() => toggle(g.id)} aria-pressed={on} className={`flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors ${on ? 'border-navy bg-paper/50' : 'border-line hover:border-navy/40'}`}>
                                    <Avatar name={g.name} size={36} />
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate font-semibold text-navy">{g.name}</span>
                                        <span className="block text-xs text-mute">{g.shift_slot} shift</span>
                                    </span>
                                    <span className={`flex h-6 w-6 items-center justify-center rounded-md border ${on ? 'border-navy bg-navy text-white' : 'border-line'}`}>{on && <Check className="h-4 w-4" aria-hidden="true" />}</span>
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}
        </Modal>
    );
}
