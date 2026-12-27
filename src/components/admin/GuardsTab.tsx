import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Pencil, Phone, Search, UserPlus, Users } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { isActive, type Guard, type Notify, type Site } from '../../lib/admin';
import { Avatar, Badge, Button, Card, Empty, Field, IconButton, Modal, PageHeader, inputClass } from './ui';

interface Props {
    guards: Guard[];
    sites: Site[];
    onGuardsChanged: () => Promise<void>;
    notify: Notify;
}

type Filter = 'active' | 'inactive' | 'all';

export default function GuardsTab({ guards, sites, onGuardsChanged, notify }: Props) {
    const [assignments, setAssignments] = useState<{ guard_id: string; site_id: string; shift_slot: string | null }[]>([]);
    const [onDuty, setOnDuty] = useState<Set<string>>(new Set());
    const [query, setQuery] = useState('');
    const [filter, setFilter] = useState<Filter>('active');
    const [editing, setEditing] = useState<Guard | 'new' | null>(null);

    const load = useCallback(async () => {
        const [a, d] = await Promise.all([
            supabase.from('site_assignments').select('guard_id, site_id, shift_slot'),
            supabase.from('attendance_logs').select('guard_id').eq('status', 'clocked_in'),
        ]);
        setAssignments(a.data ?? []);
        setOnDuty(new Set((d.data ?? []).map((r: { guard_id: string }) => r.guard_id)));
    }, []);

    useEffect(() => { load(); }, [load, guards]);

    const siteName = useMemo(() => new Map(sites.map(s => [s.id, s.name])), [sites]);
    const counts = { active: guards.filter(isActive).length, inactive: guards.filter(g => !isActive(g)).length, all: guards.length };
    const shown = guards
        .filter(g => filter === 'all' || (filter === 'active') === isActive(g))
        .filter(g => `${g.name} ${g.phone ?? ''}`.toLowerCase().includes(query.toLowerCase()))
        .sort((a, b) => a.name.localeCompare(b.name));

    const setStatus = async (g: Guard, status: 'active' | 'inactive') => {
        if (status === 'inactive' && !window.confirm(`Deactivate ${g.name}? They will disappear from the guard terminal and cannot clock in. Their history is kept.`)) return;
        const { error } = await supabase.from('guards').update({ status }).eq('id', g.id);
        if (error) return notify('Could not update the guard.', 'error');
        await onGuardsChanged();
        notify(status === 'active' ? `${g.name} is active again` : `${g.name} deactivated`);
    };

    return (
        <>
            <PageHeader
                kicker="People"
                title="Guards"
                subtitle="Everyone who can clock in on the guard terminal."
                actions={<Button variant="gold" icon={UserPlus} onClick={() => setEditing('new')}>Add guard</Button>}
            />

            <Card>
                <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex gap-1.5" role="group" aria-label="Show guards">
                        {(['active', 'inactive', 'all'] as const).map(f => (
                            <button key={f} onClick={() => setFilter(f)} aria-pressed={filter === f} className={`h-9 rounded-full border px-3.5 text-sm font-semibold capitalize ${filter === f ? 'border-navy bg-navy text-white' : 'border-line bg-white text-navy hover:border-navy'}`}>
                                {f} <span className={filter === f ? 'text-gold' : 'text-mute'}>{counts[f]}</span>
                            </button>
                        ))}
                    </div>
                    <label className="relative block sm:w-64">
                        <span className="sr-only">Search guards</span>
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" aria-hidden="true" />
                        <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search by name or phone" className={`${inputClass} h-10 pl-9`} />
                    </label>
                </div>

                {guards.length === 0 ? (
                    <Empty icon={Users} title="No guards yet" text="Add your guards so you can appoint them to sites." action={<Button variant="gold" icon={UserPlus} onClick={() => setEditing('new')}>Add guard</Button>} />
                ) : shown.length === 0 ? (
                    <Empty icon={Search} title="No guards match" />
                ) : (
                    <ul className="divide-y divide-line">
                        {shown.map(g => {
                            const posts = assignments.filter(a => a.guard_id === g.id);
                            const active = isActive(g);
                            return (
                                <li key={g.id} className={`flex flex-wrap items-center gap-3 px-5 py-4 sm:flex-nowrap ${active ? '' : 'opacity-60'}`}>
                                    <Avatar name={g.name} ring={onDuty.has(g.id) ? 'ok' : undefined} />
                                    <div className="min-w-0 flex-1">
                                        <p className="flex items-center gap-2 font-semibold text-navy">
                                            <span className="truncate">{g.name}</span>
                                            {onDuty.has(g.id) && <Badge tone="ok" dot>On duty</Badge>}
                                            {!active && <Badge>Inactive</Badge>}
                                        </p>
                                        <p className="truncate text-sm text-mute">
                                            {posts.length ? posts.map(p => `${siteName.get(p.site_id) ?? 'Site'} (${p.shift_slot ?? 'Day'})`).join(' · ') : 'Not appointed to any site'}
                                        </p>
                                    </div>
                                    <div className="flex w-full items-center justify-end gap-1.5 sm:w-auto">
                                        {g.phone && (
                                            <a href={`tel:${g.phone}`} className="mr-auto flex h-9 items-center gap-1.5 rounded-md px-2 text-sm text-mute hover:text-navy sm:mr-2">
                                                <Phone className="h-4 w-4" aria-hidden="true" /> {g.phone}
                                            </a>
                                        )}
                                        <IconButton icon={Pencil} label={`Edit ${g.name}`} onClick={() => setEditing(g)} />
                                        {active
                                            ? <Button size="sm" variant="outline" onClick={() => setStatus(g, 'inactive')}>Deactivate</Button>
                                            : <Button size="sm" variant="outline" onClick={() => setStatus(g, 'active')}>Activate</Button>}
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </Card>

            {editing && (
                <GuardForm
                    guard={editing === 'new' ? null : editing}
                    onClose={() => setEditing(null)}
                    onSaved={async name => {
                        setEditing(null);
                        await onGuardsChanged();
                        notify(editing === 'new' ? `${name} added. Appoint them to a site in Sites.` : 'Guard updated');
                    }}
                    notify={notify}
                />
            )}
        </>
    );
}

function GuardForm({ guard, onClose, onSaved, notify }: { guard: Guard | null; onClose: () => void; onSaved: (name: string) => void; notify: Notify }) {
    const [name, setName] = useState(guard?.name ?? '');
    const [phone, setPhone] = useState(guard?.phone ?? '');
    const [saving, setSaving] = useState(false);

    const submit = async (e: FormEvent) => {
        e.preventDefault();
        const clean = name.trim().replace(/\s+/g, ' ');
        if (!clean) return;
        const digits = phone.replace(/\D/g, '');
        if (digits && digits.length !== 10 && !(digits.length === 12 && digits.startsWith('91'))) {
            return notify('Enter a 10-digit mobile number.', 'error');
        }
        setSaving(true);
        const row = { name: clean, phone: digits ? digits.slice(-10) : null };
        const { error } = guard
            ? await supabase.from('guards').update(row).eq('id', guard.id)
            : await supabase.from('guards').insert([{ ...row, status: 'active' }]);
        setSaving(false);
        if (error) return notify(`Could not save. ${error.message}`, 'error');
        onSaved(clean);
    };

    return (
        <Modal
            title={guard ? `Edit ${guard.name}` : 'Add a guard'}
            subtitle="The name appears on the guard terminal, so use the name the guard will recognise."
            onClose={onClose}
            footer={<><Button variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" form="guard-form" disabled={saving}>{saving ? 'Saving…' : guard ? 'Save changes' : 'Add guard'}</Button></>}
        >
            <form id="guard-form" onSubmit={submit} className="space-y-5">
                <Field label="Full name *">
                    <input required autoFocus value={name} onChange={e => setName(e.target.value)} className={inputClass} placeholder="e.g. Ajay Kumar" />
                </Field>
                <Field label="Mobile number" hint="Used for missed-patrol wake-up calls.">
                    <input type="tel" inputMode="tel" value={phone} onChange={e => setPhone(e.target.value)} className={inputClass} placeholder="98765 43210" />
                </Field>
            </form>
        </Modal>
    );
}
