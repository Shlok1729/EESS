import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowRight, Briefcase, Building2, Factory, GraduationCap, MapPin, Plane, Store, Tent, type LucideIcon } from 'lucide-react';
import Reveal from '../components/site/Reveal';
import TestimonialsCarousel from '../components/Testimonials';
import { CtaBand, Kicker, PageHero } from '../components/site/ui';
import { CLIENTS, type Sector } from '../lib/site';

const SECTOR_ICONS: Record<Sector, LucideIcon> = {
  Aviation: Plane,
  'Industry & energy': Factory,
  'Corporate & export': Briefcase,
  Healthcare: Activity,
  Education: GraduationCap,
  'Hospitality & leisure': Tent,
  'Real estate': Building2,
  Retail: Store,
};

// Shorter names for the filter buttons, so they fit on one line
const SHORT: Partial<Record<Sector, string>> = { 'Industry & energy': 'Industry', 'Corporate & export': 'Corporate', 'Hospitality & leisure': 'Hospitality' };

const sectors = [...new Set(CLIENTS.map(c => c.sector))];
const cities = [...new Set(CLIENTS.map(c => c.city))];
const featured = CLIENTS.filter(c => c.featured);

const STATS = [
  { value: String(CLIENTS.length), label: 'Active clients' },
  { value: String(sectors.length), label: 'Sectors served' },
  { value: String(cities.length), label: `Cities: ${cities.join(', ')}` },
  { value: '24/7', label: 'Cover at every site' },
];

const Clients = () => {
  const [sector, setSector] = useState<Sector | 'All'>('All');
  const shown = sector === 'All' ? CLIENTS : CLIENTS.filter(c => c.sector === sector);

  return (
    <>
      <PageHero
        kicker="Clients"
        title="Trusted by the places Moradabad depends on."
        intro="An airport, a hospital, factories, schools, a solar plant and some of the region's busiest venues. They all trust Eagle Eye, day and night."
      />

      {/* ---------- NUMBERS ---------- */}
      <section className="border-t border-white/10 bg-navy-2 text-white">
        <dl className="mx-auto grid max-w-7xl grid-cols-2 gap-px bg-white/10 lg:grid-cols-4">
          {STATS.map(s => (
            <div key={s.label} className="flex flex-col bg-navy-2 px-5 py-8 sm:px-8 sm:py-10">
              <dt className="order-last mt-2 text-sm text-white/65">{s.label}</dt>
              <dd className="font-display text-4xl font-bold text-gold sm:text-5xl">{s.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ---------- ON DUTY AT ---------- */}
      <section className="mx-auto max-w-7xl px-5 pt-20 sm:px-8 sm:pt-28">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <Reveal>
            <Kicker>On duty right now</Kicker>
            <h2 className="mt-5 font-display text-3xl font-bold leading-[1.15] tracking-tight text-navy sm:text-[2.75rem]">Our teams, at our clients' sites.</h2>
          </Reveal>
          <Link to="/gallery" className="group inline-flex shrink-0 items-center gap-2 font-semibold text-bronze hover:text-navy">
            See the gallery <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {featured.map((c, i) => {
            const Icon = SECTOR_ICONS[c.sector];
            return (
              <Reveal key={c.name} delay={i * 80}>
                <figure className="group relative overflow-hidden rounded-lg bg-navy">
                  <img src={c.featured!.image} alt={c.featured!.caption} loading="lazy" className="aspect-[4/3] w-full object-cover opacity-90 transition-transform duration-700 group-hover:scale-[1.03]" />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/30 to-transparent" aria-hidden="true" />
                  <figcaption className="absolute inset-x-0 bottom-0 p-6 text-white sm:p-8">
                    <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-gold">
                      <Icon className="h-4 w-4" aria-hidden="true" /> {c.sector}
                    </span>
                    <span className="mt-3 block font-display text-2xl font-bold sm:text-3xl">{c.name}</span>
                    <span className="mt-1 flex items-center gap-1.5 text-sm text-white/70">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" /> {c.city}
                    </span>
                  </figcaption>
                </figure>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* ---------- ALL CLIENTS ---------- */}
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-28" aria-labelledby="all-clients">
        <Reveal>
          <Kicker>Client list</Kicker>
          <h2 id="all-clients" className="mt-5 font-display text-3xl font-bold leading-[1.15] tracking-tight text-navy sm:text-[2.75rem]">Every client, every sector.</h2>
        </Reveal>

        <div className="-mx-5 mt-10 overflow-x-auto px-5 pb-2 sm:mx-0 sm:px-0" role="group" aria-label="Filter by sector">
          <div className="flex gap-2 sm:flex-wrap">
            {(['All', ...sectors] as const).map(s => {
              const count = s === 'All' ? CLIENTS.length : CLIENTS.filter(c => c.sector === s).length;
              const active = sector === s;
              return (
                <button
                  key={s}
                  onClick={() => setSector(s)}
                  aria-pressed={active}
                  className={`flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors ${active ? 'border-navy bg-navy text-white' : 'border-line bg-white text-navy hover:border-navy'}`}
                >
                  {s === 'All' ? 'All' : SHORT[s] ?? s}
                  <span className={`text-xs tabular-nums ${active ? 'text-gold' : 'text-mute'}`}>{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        <ul className="mt-8 grid border-l border-t border-line sm:grid-cols-2 lg:grid-cols-3">
          {shown.map(c => {
            const Icon = SECTOR_ICONS[c.sector];
            return (
              <li key={c.name} className="group relative border-b border-r border-line bg-white/40 p-6 transition-colors hover:bg-white sm:p-8">
                <span className="absolute inset-y-0 left-0 w-0.5 bg-gold opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
                <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-bronze">
                  <Icon className="h-4 w-4" aria-hidden="true" /> {c.sector}
                </span>
                <span className="mt-4 block font-display text-xl font-bold text-navy sm:text-2xl">{c.name}</span>
                <span className="mt-2 flex items-center gap-1.5 text-sm text-mute">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" /> {c.city}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="border-t border-line bg-white">
        <TestimonialsCarousel />
      </div>
      <CtaBand />
    </>
  );
};

export default Clients;
