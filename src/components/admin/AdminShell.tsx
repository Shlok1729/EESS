import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, Building2, LayoutDashboard, LogOut, Receipt, Users, type LucideIcon } from 'lucide-react';

export type AdminTab = 'overview' | 'sites' | 'guards' | 'billing' | 'reports';

const ADMIN_TABS: { id: AdminTab; label: string; icon: LucideIcon }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'sites', label: 'Sites', icon: Building2 },
    { id: 'guards', label: 'Guards', icon: Users },
    { id: 'billing', label: 'Billing', icon: Receipt },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
];

interface Props {
    tab: AdminTab;
    onTab: (tab: AdminTab) => void;
    email: string;
    onSignOut: () => void;
    children: ReactNode;
}

function Brand() {
    return (
        <Link to="/" className="flex items-center gap-3" aria-label="Eagle Eye website">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-white p-1">
                <img src="/logo.png" alt="" className="h-full w-full object-contain" />
            </span>
            <span className="leading-tight">
                <span className="block font-display text-sm font-bold tracking-wide text-white">EAGLE EYE</span>
                <span className="block text-[11px] uppercase tracking-[0.18em] text-gold">Admin</span>
            </span>
        </Link>
    );
}

export default function AdminShell({ tab, onTab, email, onSignOut, children }: Props) {
    return (
        <div className="min-h-screen bg-paper text-ink antialiased lg:flex">
            {/* Desktop sidebar */}
            <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-navy text-white lg:flex">
                <div className="px-6 py-6">
                    <Brand />
                </div>
                <nav className="flex-1 space-y-1 px-3" aria-label="Admin sections">
                    {ADMIN_TABS.map(({ id, label, icon: Icon }) => {
                        const active = tab === id;
                        return (
                            <button
                                key={id}
                                onClick={() => onTab(id)}
                                aria-current={active ? 'page' : undefined}
                                className={`relative flex h-11 w-full items-center gap-3 rounded-md px-3 text-sm font-semibold transition-colors ${active ? 'bg-white/10 text-white' : 'text-white/60 hover:bg-white/5 hover:text-white'}`}
                            >
                                {active && <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-gold" aria-hidden="true" />}
                                <Icon className={`h-[18px] w-[18px] ${active ? 'text-gold' : ''}`} aria-hidden="true" />
                                {label}
                            </button>
                        );
                    })}
                </nav>
                <div className="border-t border-white/10 p-4">
                    <p className="truncate px-2 text-xs text-white/50" title={email}>{email}</p>
                    <button onClick={onSignOut} className="mt-2 flex h-10 w-full items-center gap-3 rounded-md px-2 text-sm font-semibold text-white/70 hover:bg-white/5 hover:text-white">
                        <LogOut className="h-4 w-4" aria-hidden="true" /> Sign out
                    </button>
                </div>
            </aside>

            {/* Phone top bar */}
            <header className="sticky top-0 z-30 flex h-16 items-center justify-between bg-navy px-4 lg:hidden">
                <Brand />
                <button onClick={onSignOut} className="flex h-10 items-center gap-2 rounded-md border border-white/15 px-3 text-sm font-semibold text-white" aria-label="Sign out">
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                </button>
            </header>

            <main className="min-w-0 flex-1 px-4 pb-28 pt-6 sm:px-8 sm:pt-8 lg:pb-12">
                <div className="mx-auto max-w-6xl">{children}</div>
            </main>

            {/* Phone bottom tabs */}
            <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-white/10 bg-navy pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Admin sections">
                {ADMIN_TABS.map(({ id, label, icon: Icon }) => {
                    const active = tab === id;
                    return (
                        <button key={id} onClick={() => onTab(id)} aria-current={active ? 'page' : undefined} className={`flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold ${active ? 'text-gold' : 'text-white/55'}`}>
                            <Icon className="h-5 w-5" aria-hidden="true" />
                            {label}
                        </button>
                    );
                })}
            </nav>
        </div>
    );
}
