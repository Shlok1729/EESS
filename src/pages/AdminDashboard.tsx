import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle, RefreshCw, ShieldAlert, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Guard, Notify, Site } from '../lib/admin';
import AdminShell, { type AdminTab } from '../components/admin/AdminShell';
import OverviewTab from '../components/admin/OverviewTab';
import SitesTab from '../components/admin/SitesTab';
import GuardsTab from '../components/admin/GuardsTab';
import BillingTab from '../components/admin/BillingTab';
import ReportsTab from '../components/admin/ReportsTab';

type Access = 'checking' | 'admin' | 'denied';

const savedTab = (): AdminTab => {
    const t = sessionStorage.getItem('admin_tab');
    return t === 'sites' || t === 'guards' || t === 'billing' || t === 'reports' ? t : 'overview';
};

export default function AdminDashboard() {
    const navigate = useNavigate();
    const [access, setAccess] = useState<Access>('checking');
    const [email, setEmail] = useState('');
    const [tab, setTab] = useState<AdminTab>(savedTab);
    const [sites, setSites] = useState<Site[]>([]);
    const [guards, setGuards] = useState<Guard[]>([]);
    const [selectedSiteId, setSelectedSiteId] = useState<string | null>(() => sessionStorage.getItem('admin_site'));
    const [financeMonth, setFinanceMonth] = useState(() => {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    });
    const [toast, setToast] = useState<{ text: string; tone: 'ok' | 'error' } | null>(null);

    const notify: Notify = useCallback((text, tone = 'ok') => setToast({ text, tone }), []);

    useEffect(() => {
        if (!toast) return;
        const t = setTimeout(() => setToast(null), toast.tone === 'error' ? 7000 : 3500);
        return () => clearTimeout(t);
    }, [toast]);

    // Signed in, and on the admin list?
    useEffect(() => {
        (async () => {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return navigate('/admin/login', { replace: true });
            setEmail(session.user.email ?? '');
            const { data, error } = await supabase.rpc('is_admin');
            // If the check itself fails, let the database rules decide what is visible.
            setAccess(error || data === true ? 'admin' : 'denied');
        })();
    }, [navigate]);

    const loadSites = useCallback(async () => {
        const { data, error } = await supabase.from('sites').select('*').order('name');
        if (error) return notify('Could not load sites. Check your connection.', 'error');
        setSites((data ?? []) as Site[]);
    }, [notify]);

    const loadGuards = useCallback(async () => {
        const { data, error } = await supabase.from('guards').select('*').order('name');
        if (error) return notify('Could not load guards. Check your connection.', 'error');
        setGuards((data ?? []) as Guard[]);
    }, [notify]);

    useEffect(() => {
        if (access !== 'admin') return;
        loadSites();
        loadGuards();
    }, [access, loadSites, loadGuards]);

    const changeTab = (next: AdminTab) => {
        setTab(next);
        sessionStorage.setItem('admin_tab', next);
        window.scrollTo({ top: 0 });
    };

    const selectSite = (id: string | null) => {
        setSelectedSiteId(id);
        if (id) sessionStorage.setItem('admin_site', id); else sessionStorage.removeItem('admin_site');
        window.scrollTo({ top: 0 });
    };

    const openSite = (id: string) => {
        selectSite(id);
        changeTab('sites');
    };

    const signOut = async () => {
        await supabase.auth.signOut();
        sessionStorage.removeItem('admin_tab');
        sessionStorage.removeItem('admin_site');
        navigate('/admin/login', { replace: true });
    };

    if (access === 'checking') {
        return (
            <div className="flex min-h-screen items-center justify-center bg-navy text-white" role="status">
                <RefreshCw className="mr-3 h-5 w-5 animate-spin text-gold" aria-hidden="true" /> Opening admin…
            </div>
        );
    }

    if (access === 'denied') {
        return (
            <div className="flex min-h-screen items-center justify-center bg-navy p-6 text-center text-white">
                <div className="max-w-sm">
                    <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-gold/40 text-gold"><ShieldAlert className="h-6 w-6" aria-hidden="true" /></span>
                    <h1 className="mt-6 font-display text-2xl font-bold">Not an admin account</h1>
                    <p className="mt-3 text-white/65"><span className="text-white">{email}</span> is signed in, but it is not on the admin list. Clients should use the client portal.</p>
                    <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
                        <button onClick={() => navigate('/client/dashboard')} className="h-11 rounded-md bg-gold px-5 text-sm font-semibold text-navy">Go to client portal</button>
                        <button onClick={signOut} className="h-11 rounded-md border border-white/25 px-5 text-sm font-semibold">Sign out</button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <AdminShell tab={tab} onTab={changeTab} email={email} onSignOut={signOut}>
            {tab === 'overview' && <OverviewTab sites={sites} guards={guards} onOpenSite={openSite} />}
            {tab === 'sites' && <SitesTab sites={sites} guards={guards} selectedId={selectedSiteId} onSelect={selectSite} onSitesChanged={loadSites} notify={notify} />}
            {tab === 'guards' && <GuardsTab guards={guards} sites={sites} onGuardsChanged={loadGuards} notify={notify} />}
            {tab === 'billing' && <BillingTab sites={sites} financeMonth={financeMonth} setFinanceMonth={setFinanceMonth} notify={notify} />}
            {tab === 'reports' && <ReportsTab sites={sites} financeMonth={financeMonth} setFinanceMonth={setFinanceMonth} />}

            {toast && (
                <div role={toast.tone === 'error' ? 'alert' : 'status'} className="fixed inset-x-4 bottom-24 z-[60] mx-auto flex max-w-md items-start gap-3 rounded-lg bg-navy px-4 py-3 text-sm text-white shadow-2xl lg:bottom-6">
                    {toast.tone === 'error'
                        ? <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-300" aria-hidden="true" />
                        : <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />}
                    <p className="flex-1">{toast.text}</p>
                    <button onClick={() => setToast(null)} aria-label="Dismiss" className="text-white/60 hover:text-white"><X className="h-4 w-4" /></button>
                </div>
            )}
        </AdminShell>
    );
}
