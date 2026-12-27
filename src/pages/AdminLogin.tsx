import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2, Lock, Mail, ShieldCheck } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Kicker } from '../components/site/ui';

export default function AdminLogin() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    useEffect(() => {
        supabase.auth.getSession().then(({ data: { session } }) => {
            if (session) navigate('/admin', { replace: true });
        });
    }, [navigate]);

    const handleLogin = async (e: FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) {
            setError(error.message.toLowerCase().includes('fetch') ? 'Could not connect. Check your internet and try again.' : 'That email and password do not match.');
            setLoading(false);
            return;
        }
        navigate('/admin', { replace: true });
    };

    return (
        <section className="relative overflow-hidden bg-navy pt-20 text-white">
            <div className="absolute -right-40 top-10 h-[420px] w-[420px] rounded-full bg-gold/10 blur-[120px]" aria-hidden="true" />
            <div className="relative mx-auto flex min-h-[calc(100svh-5rem)] max-w-md flex-col justify-center px-5 py-14">
                <Kicker light>Staff only</Kicker>
                <h1 className="mt-5 font-display text-4xl font-bold leading-tight tracking-tight">Admin <span className="text-gold">sign in</span></h1>
                <p className="mt-3 text-white/65">Sites, guards, patrols, billing and reports.</p>

                <form onSubmit={handleLogin} className="mt-8 rounded-xl bg-paper p-6 text-ink shadow-2xl shadow-black/30 sm:p-8">
                    {error && <p role="alert" className="mb-6 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</p>}

                    <label className="block text-sm font-semibold text-navy" htmlFor="admin-email">Email</label>
                    <div className="relative mt-2">
                        <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-mute" aria-hidden="true" />
                        <input id="admin-email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)}
                            className="h-12 w-full rounded-md border border-line bg-white pl-11 pr-4 text-[15px] outline-none transition focus:border-navy focus:ring-2 focus:ring-navy/10" />
                    </div>

                    <label className="mt-5 block text-sm font-semibold text-navy" htmlFor="admin-password">Password</label>
                    <div className="relative mt-2">
                        <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-mute" aria-hidden="true" />
                        <input id="admin-password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)}
                            className="h-12 w-full rounded-md border border-line bg-white pl-11 pr-12 text-[15px] outline-none transition focus:border-navy focus:ring-2 focus:ring-navy/10" />
                        <button type="button" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'}
                            className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded text-mute hover:text-navy">
                            {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                        </button>
                    </div>

                    <button type="submit" disabled={loading} className="mt-8 flex h-12 w-full items-center justify-center gap-2 rounded-md bg-navy text-[15px] font-semibold text-white transition-colors hover:bg-navy-2 disabled:opacity-70">
                        {loading ? <Loader2 className="h-5 w-5 animate-spin" aria-label="Signing in" /> : <><ShieldCheck className="h-[18px] w-[18px]" aria-hidden="true" /> Sign in</>}
                    </button>
                </form>
            </div>
        </section>
    );
}
