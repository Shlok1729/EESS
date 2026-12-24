import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, Lock, Mail, MessageCircle, QrCode, ShieldCheck, FileDown } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { WHATSAPP_NUMBER } from '../lib/site';
import { Kicker } from '../components/site/ui';

const PROMISES = [
    { icon: ShieldCheck, text: 'See who is on duty right now, with their clock-in selfie' },
    { icon: QrCode, text: 'Every patrol scan at every checkpoint, as it happens' },
    { icon: FileDown, text: 'Download a daily report for your records' },
];

const ACCESS_MESSAGE = encodeURIComponent('Hello Eagle Eye, I need access to the client portal for my site.');

export default function ClientLogin() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    useEffect(() => {
        supabase.auth.getSession().then(({ data: { session } }) => {
            if (session) navigate('/client/dashboard', { replace: true });
        });
    }, [navigate]);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) {
            setError(error.message.toLowerCase().includes('fetch') ? 'Could not connect. Check your internet and try again.' : 'That email and password do not match our records.');
            setLoading(false);
            return;
        }
        navigate('/client/dashboard', { replace: true });
    };

    return (
        <section className="relative overflow-hidden bg-navy pt-20 text-white">
            <div className="absolute -left-40 top-20 h-[420px] w-[420px] rounded-full bg-gold/10 blur-[120px]" aria-hidden="true" />
            <div className="relative mx-auto grid min-h-[calc(100svh-5rem)] max-w-7xl items-center gap-12 px-5 py-14 sm:px-8 lg:grid-cols-12 lg:gap-16 lg:py-20">
                <div className="lg:col-span-6">
                    <Kicker light>Client portal</Kicker>
                    <h1 className="mt-5 font-display text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl">
                        Your site, <span className="text-gold">on record.</span>
                    </h1>
                    <p className="mt-5 max-w-lg text-lg leading-relaxed text-white/70">
                        Sign in to see your guards, patrols and shift history, live from your phone or computer.
                    </p>
                    <ul className="mt-10 hidden space-y-5 sm:block">
                        {PROMISES.map(({ icon: Icon, text }) => (
                            <li key={text} className="flex items-center gap-4 text-white/85">
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gold/40 text-gold">
                                    <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                                </span>
                                {text}
                            </li>
                        ))}
                    </ul>
                </div>

                <div className="lg:col-span-5 lg:col-start-8">
                    <form onSubmit={handleLogin} className="rounded-xl bg-paper p-6 text-ink shadow-2xl shadow-black/30 sm:p-9">
                        <h2 className="font-display text-2xl font-bold text-navy">Sign in</h2>
                        <p className="mt-1.5 text-sm text-mute">Use the email you gave us when your site was set up.</p>

                        {error && (
                            <p role="alert" className="mt-6 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                                {error}
                            </p>
                        )}

                        <label className="mt-7 block text-sm font-semibold text-navy" htmlFor="portal-email">Email</label>
                        <div className="relative mt-2">
                            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-mute" aria-hidden="true" />
                            <input
                                id="portal-email"
                                type="email"
                                autoComplete="email"
                                required
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                className="h-12 w-full rounded-md border border-line bg-white pl-11 pr-4 text-[15px] outline-none transition focus:border-navy focus:ring-2 focus:ring-navy/10"
                                placeholder="you@company.com"
                            />
                        </div>

                        <label className="mt-5 block text-sm font-semibold text-navy" htmlFor="portal-password">Password</label>
                        <div className="relative mt-2">
                            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-mute" aria-hidden="true" />
                            <input
                                id="portal-password"
                                type={showPassword ? 'text' : 'password'}
                                autoComplete="current-password"
                                required
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                className="h-12 w-full rounded-md border border-line bg-white pl-11 pr-12 text-[15px] outline-none transition focus:border-navy focus:ring-2 focus:ring-navy/10"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(v => !v)}
                                className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded text-mute hover:text-navy"
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                            >
                                {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                            </button>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="mt-8 flex h-12 w-full items-center justify-center gap-2 rounded-md bg-navy text-[15px] font-semibold text-white transition-colors hover:bg-navy-2 disabled:opacity-70"
                        >
                            {loading ? <Loader2 className="h-5 w-5 animate-spin" aria-label="Signing in" /> : 'Sign in'}
                        </button>

                        <div className="mt-7 border-t border-line pt-6 text-sm text-mute">
                            New client, or forgot your password?
                            <a
                                href={`https://wa.me/${WHATSAPP_NUMBER}?text=${ACCESS_MESSAGE}`}
                                target="_blank"
                                rel="noreferrer"
                                className="mt-2 flex items-center gap-2 font-semibold text-bronze hover:text-navy"
                            >
                                <MessageCircle className="h-4 w-4" aria-hidden="true" /> Ask us on WhatsApp
                            </a>
                        </div>
                    </form>
                </div>
            </div>
        </section>
    );
}
