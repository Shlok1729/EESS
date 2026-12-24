import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import Reveal from './Reveal';

export function Kicker({ children, light = false }: { children: ReactNode; light?: boolean }) {
    return (
        <p className={`flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.2em] ${light ? 'text-bronze-light' : 'text-bronze'}`}>
            <span className={`h-px w-8 ${light ? 'bg-bronze-light' : 'bg-bronze'}`} aria-hidden="true" />
            {children}
        </p>
    );
}

interface SectionHeadingProps {
    kicker: string;
    title: ReactNode;
    intro?: ReactNode;
    light?: boolean;
}

export function SectionHeading({ kicker, title, intro, light = false }: SectionHeadingProps) {
    return (
        <Reveal className="max-w-3xl">
            <Kicker light={light}>{kicker}</Kicker>
            <h2 className={`mt-5 font-display text-3xl font-bold leading-[1.15] tracking-tight sm:text-[2.75rem] ${light ? 'text-white' : 'text-navy'}`}>{title}</h2>
            {intro && <p className={`mt-5 text-lg leading-relaxed ${light ? 'text-white/70' : 'text-mute'}`}>{intro}</p>}
        </Reveal>
    );
}

const BUTTON_STYLES = {
    primary: 'bg-navy text-white hover:bg-navy-2',
    outline: 'border border-navy/25 text-navy hover:border-navy hover:bg-navy/[0.03]',
    light: 'bg-white text-navy hover:bg-paper',
    gold: 'bg-gold text-navy hover:bg-[#e2b85f]',
    'outline-light': 'border border-white/30 text-white hover:border-white hover:bg-white/5',
};

interface ButtonLinkProps {
    to: string;
    variant?: keyof typeof BUTTON_STYLES;
    children: ReactNode;
}

export function ButtonLink({ to, variant = 'primary', children }: ButtonLinkProps) {
    return (
        <Link to={to} className={`group inline-flex min-h-12 items-center justify-center gap-2 rounded-md px-6 text-[15px] font-semibold transition-colors ${BUTTON_STYLES[variant]}`}>
            {children}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
    );
}

export function PageHero({ kicker, title, intro }: { kicker: string; title: ReactNode; intro: ReactNode }) {
    return (
        <section className="relative overflow-hidden bg-navy pt-20 text-white">
            <div className="absolute -right-40 top-0 h-[480px] w-[480px] rounded-full bg-gold/10 blur-[120px]" aria-hidden="true" />
            <div className="relative mx-auto grid max-w-7xl gap-10 px-5 pb-16 pt-14 sm:px-8 sm:pb-24 sm:pt-20 lg:grid-cols-12 lg:items-end">
                <Reveal className="lg:col-span-7">
                    <Kicker light>{kicker}</Kicker>
                    <h1 className="mt-6 font-display text-4xl font-bold leading-[1.08] tracking-tight sm:text-6xl">{title}</h1>
                </Reveal>
                <Reveal delay={100} className="lg:col-span-5">
                    <p className="text-lg leading-relaxed text-white/70">{intro}</p>
                </Reveal>
            </div>
        </section>
    );
}

export function CtaBand() {
    return (
        <section className="relative overflow-hidden bg-navy text-white">
            <img
                src="https://res.cloudinary.com/dhqqj1ehx/image/upload/v1782735284/e741d607-37bf-4a2c-98ff-b2715576d99e.png"
                alt=""
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-navy via-navy/90 to-navy/70" aria-hidden="true" />
            <div className="relative mx-auto grid max-w-7xl gap-10 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-12 lg:items-center">
                <Reveal className="lg:col-span-8">
                    <Kicker light>Get started</Kicker>
                    <h2 className="mt-5 font-display text-3xl font-bold leading-tight tracking-tight sm:text-[2.75rem]">
                        Know your site is guarded, every hour of every shift.
                    </h2>
                    <p className="mt-5 max-w-2xl text-lg text-white/75">
                        Tell us about your premises. We'll plan the deployment and show you how you'll track every shift.
                    </p>
                </Reveal>
                <Reveal delay={100} className="flex flex-col gap-3 sm:flex-row lg:col-span-4 lg:flex-col lg:items-stretch">
                    <ButtonLink to="/contact" variant="gold">Request a free quote</ButtonLink>
                    <ButtonLink to="/services" variant="outline-light">View services</ButtonLink>
                </Reveal>
            </div>
        </section>
    );
}
