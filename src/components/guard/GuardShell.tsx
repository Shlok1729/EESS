import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { House, Camera, QrCode, Loader2, WifiOff } from 'lucide-react';

const TABS = [
    { to: '/guard', label: 'Home', icon: House },
    { to: '/guard/clock-in', label: 'Attendance', icon: Camera },
    { to: '/guard/patrol', label: 'Patrol', icon: QrCode },
];

interface GuardShellProps {
    title: string;
    subtitle?: string;
    /** Optional button on the right of the header. */
    action?: ReactNode;
    /** Main action, pinned above the tabs where a thumb can reach it. */
    footer?: ReactNode;
    showTabs?: boolean;
    children: ReactNode;
}

/** Full-height phone layout used by every guard screen. */
export default function GuardShell({ title, subtitle, action, footer, showTabs = true, children }: GuardShellProps) {
    return (
        <div className="h-dvh bg-ees-dark text-white">
            <div className="mx-auto flex h-full max-w-md flex-col bg-ees-navy">
                <header className="flex shrink-0 items-center gap-3 border-b border-slate-700 px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))]">
                    <img src="/logo.png" alt="" className="h-10 w-10 shrink-0 rounded-lg bg-white object-contain p-0.5" />
                    <div className="min-w-0 flex-1">
                        <h1 className="truncate text-lg font-bold leading-tight">{title}</h1>
                        {subtitle && <p className="truncate text-sm text-slate-300">{subtitle}</p>}
                    </div>
                    {action}
                </header>

                <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">{children}</main>

                {footer && (
                    <div className={`shrink-0 px-4 pt-3 ${showTabs ? 'pb-3' : 'pb-[calc(0.75rem+env(safe-area-inset-bottom))]'}`}>
                        {footer}
                    </div>
                )}

                {showTabs && (
                    <nav aria-label="Guard menu" className="grid shrink-0 grid-cols-3 border-t border-slate-700 bg-ees-dark pb-[env(safe-area-inset-bottom)]">
                        {TABS.map(({ to, label, icon: Icon }) => (
                            <NavLink
                                key={to}
                                to={to}
                                end
                                className={({ isActive }) =>
                                    `flex min-h-16 flex-col items-center justify-center gap-1 border-t-2 text-sm font-semibold ${isActive ? 'border-ees-red text-white' : 'border-transparent text-slate-400 active:text-white'}`
                                }
                            >
                                <Icon className="h-6 w-6" aria-hidden="true" />
                                {label}
                            </NavLink>
                        ))}
                    </nav>
                )}
            </div>
        </div>
    );
}

const BUTTON_STYLES = {
    primary: 'bg-ees-red text-white active:bg-red-700',
    secondary: 'bg-slate-700 text-white active:bg-slate-600',
};

interface GuardButtonProps {
    variant?: keyof typeof BUTTON_STYLES;
    disabled?: boolean;
    onClick?: () => void;
    children: ReactNode;
}

export function GuardButton({ variant = 'primary', disabled, onClick, children }: GuardButtonProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            className={`flex min-h-14 w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-lg font-bold disabled:opacity-60 ${BUTTON_STYLES[variant]}`}
        >
            {children}
        </button>
    );
}

/** Panel that slides over the bottom of the screen for quick choices. */
export function BottomSheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
    return (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70" onClick={onClose}>
            <div
                role="dialog"
                aria-modal="true"
                aria-label={title}
                onClick={(e) => e.stopPropagation()}
                className="max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-slate-800 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
            >
                <h2 className="text-xl font-bold">{title}</h2>
                {children}
            </div>
        </div>
    );
}

export function GuardLoading({ label }: { label: string }) {
    return (
        <div role="status" className="flex h-full flex-col items-center justify-center gap-4 text-slate-300">
            <Loader2 className="h-10 w-10 animate-spin" aria-hidden="true" />
            <p className="text-lg">{label}</p>
        </div>
    );
}

export function GuardOffline({ onRetry }: { onRetry: () => void }) {
    return (
        <div role="alert" className="flex h-full flex-col items-center justify-center gap-4 text-center">
            <WifiOff className="h-12 w-12 text-amber-400" aria-hidden="true" />
            <div>
                <p className="text-xl font-bold">Cannot connect</p>
                <p className="mt-1 text-slate-300">Check your internet and try again.</p>
            </div>
            <div className="w-full max-w-xs">
                <GuardButton onClick={onRetry}>Try again</GuardButton>
            </div>
        </div>
    );
}
