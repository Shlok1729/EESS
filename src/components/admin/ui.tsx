import { useEffect, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { X, type LucideIcon } from 'lucide-react';

/* Building blocks for the admin portal, in the site's midnight & gold style. */

export const inputClass =
    'h-11 w-full rounded-md border border-line bg-white px-3.5 text-[15px] text-ink outline-none transition placeholder:text-mute/70 focus:border-navy focus:ring-2 focus:ring-navy/10 disabled:bg-paper';

const BUTTONS = {
    primary: 'bg-navy text-white hover:bg-navy-2',
    gold: 'bg-gold text-navy hover:bg-[#e2b85f]',
    outline: 'border border-line bg-white text-navy hover:border-navy',
    ghost: 'text-navy hover:bg-navy/5',
    danger: 'border border-red-200 bg-white text-red-700 hover:border-red-400 hover:bg-red-50',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: keyof typeof BUTTONS;
    size?: 'sm' | 'md';
    icon?: LucideIcon;
}

export function Button({ variant = 'primary', size = 'md', icon: Icon, className = '', children, ...rest }: ButtonProps) {
    const sizing = size === 'sm' ? 'h-9 px-3 text-sm gap-1.5' : 'h-11 px-4 text-[15px] gap-2';
    return (
        <button
            type="button"
            {...rest}
            className={`inline-flex shrink-0 items-center justify-center rounded-md font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${sizing} ${BUTTONS[variant]} ${className}`}
        >
            {Icon && <Icon className={size === 'sm' ? 'h-4 w-4' : 'h-[18px] w-[18px]'} aria-hidden="true" />}
            {children}
        </button>
    );
}

export function IconButton({ icon: Icon, label, className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { icon: LucideIcon; label: string }) {
    return (
        <button
            type="button"
            aria-label={label}
            title={label}
            {...rest}
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-line bg-white text-navy transition-colors hover:border-navy disabled:opacity-40 ${className}`}
        >
            <Icon className="h-4 w-4" aria-hidden="true" />
        </button>
    );
}

export function Card({ title, meta, action, children, className = '' }: { title?: ReactNode; meta?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
    return (
        <section className={`overflow-hidden rounded-xl border border-line bg-white shadow-[0_1px_2px_rgba(11,22,38,0.04)] ${className}`}>
            {(title || action) && (
                <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
                    <div className="min-w-0">
                        {title && <h2 className="font-display text-base font-bold text-navy">{title}</h2>}
                        {meta && <p className="mt-0.5 text-xs text-mute">{meta}</p>}
                    </div>
                    {action}
                </header>
            )}
            {children}
        </section>
    );
}

export function PageHeader({ kicker, title, subtitle, actions }: { kicker?: string; title: ReactNode; subtitle?: ReactNode; actions?: ReactNode }) {
    return (
        <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
                {kicker && <p className="text-xs font-semibold uppercase tracking-[0.18em] text-bronze">{kicker}</p>}
                <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-navy sm:text-3xl">{title}</h1>
                {subtitle && <p className="mt-1.5 text-sm text-mute sm:text-[15px]">{subtitle}</p>}
            </div>
            {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>
    );
}

const TONES = {
    ok: 'bg-ok/10 text-ok',
    warn: 'bg-amber-50 text-amber-800',
    danger: 'bg-red-50 text-red-700',
    info: 'bg-navy/5 text-navy',
    neutral: 'bg-paper text-mute',
    gold: 'bg-gold/15 text-bronze',
};

export function Badge({ tone = 'neutral', children, dot }: { tone?: keyof typeof TONES; children: ReactNode; dot?: boolean }) {
    return (
        <span className={`inline-flex max-w-full shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${TONES[tone]}`}>
            {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />}
            {children}
        </span>
    );
}

export function Stat({ icon: Icon, label, value, note, tone }: { icon: LucideIcon; label: string; value: ReactNode; note?: ReactNode; tone?: 'ok' | 'warn' | 'danger' }) {
    const noteColor = tone === 'ok' ? 'text-ok' : tone === 'warn' ? 'text-amber-700' : tone === 'danger' ? 'text-red-700' : 'text-mute';
    return (
        <div className="min-w-0 rounded-xl border border-line bg-white p-4 shadow-[0_1px_2px_rgba(11,22,38,0.04)] sm:p-5">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-mute">
                <Icon className="h-4 w-4 shrink-0 text-bronze" aria-hidden="true" /> <span className="truncate">{label}</span>
            </p>
            <p className="mt-3 truncate font-display text-2xl font-bold text-navy sm:text-3xl">{value}</p>
            {note && <p className={`mt-1 truncate text-xs font-medium sm:text-sm ${noteColor}`}>{note}</p>}
        </div>
    );
}

export function Empty({ icon: Icon, title, text, action }: { icon: LucideIcon; title: string; text?: ReactNode; action?: ReactNode }) {
    return (
        <div className="flex flex-col items-center px-6 py-12 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-paper text-bronze">
                <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="mt-4 font-semibold text-navy">{title}</p>
            {text && <p className="mt-1 max-w-sm text-sm text-mute">{text}</p>}
            {action && <div className="mt-5">{action}</div>}
        </div>
    );
}

export function Field({ label, hint, children, className = '' }: { label: string; hint?: ReactNode; children: ReactNode; className?: string }) {
    return (
        <label className={`block ${className}`}>
            <span className="mb-1.5 block text-sm font-semibold text-navy">{label}</span>
            {children}
            {hint && <span className="mt-1.5 block text-xs text-mute">{hint}</span>}
        </label>
    );
}

export function Modal({ title, subtitle, onClose, children, footer, wide }: { title: string; subtitle?: ReactNode; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
        window.addEventListener('keydown', onKey);
        document.body.style.overflow = 'hidden';
        return () => {
            window.removeEventListener('keydown', onKey);
            document.body.style.overflow = '';
        };
    }, [onClose]);

    return (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-night/70 backdrop-blur-[2px] sm:items-center sm:p-6" onMouseDown={onClose}>
            <div
                role="dialog"
                aria-modal="true"
                aria-label={title}
                onMouseDown={e => e.stopPropagation()}
                className={`flex max-h-[92svh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-xl ${wide ? 'sm:max-w-2xl' : 'sm:max-w-lg'}`}
            >
                <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
                    <div className="min-w-0">
                        <h2 className="font-display text-lg font-bold text-navy">{title}</h2>
                        {subtitle && <p className="mt-0.5 text-sm text-mute">{subtitle}</p>}
                    </div>
                    <IconButton icon={X} label="Close" onClick={onClose} className="border-transparent" />
                </header>
                <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
                {footer && <footer className="flex flex-col-reverse gap-2 border-t border-line bg-paper/60 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">{footer}</footer>}
            </div>
        </div>
    );
}

export function Avatar({ name, src, size = 40, ring }: { name: string; src?: string | null; size?: number; ring?: 'ok' | 'danger' }) {
    const ringClass = ring === 'ok' ? 'ring-2 ring-ok ring-offset-2' : ring === 'danger' ? 'ring-2 ring-red-500 ring-offset-2' : '';
    return (
        <span className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-navy font-display font-bold text-white ${ringClass}`} style={{ width: size, height: size, fontSize: size * 0.4 }}>
            {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : (name || '?').charAt(0).toUpperCase()}
        </span>
    );
}
