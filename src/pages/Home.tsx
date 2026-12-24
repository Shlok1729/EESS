import { Link } from 'react-router-dom';
import { ArrowRight, Check, MapPin, PhoneCall, QrCode, Smartphone } from 'lucide-react';
import Reveal from '../components/site/Reveal';
import TestimonialsCarousel from '../components/Testimonials';
import { ButtonLink, CtaBand, Kicker, SectionHeading } from '../components/site/ui';
import { CLIENTS } from '../lib/site';

const SERVICES = [
  { id: 'guarding-services', title: 'Guarding', text: 'Trained and ex-military guards for factories, offices, hospitals and homes.', image: 'https://res.cloudinary.com/dhqqj1ehx/image/upload/v1782734999/887168c8-0619-4c26-8642-b8d20aefb6fe.png' },
  { id: 'housekeeping-ifm', title: 'Housekeeping & IFM', text: 'Facility teams that keep your premises clean and running, every day.', image: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=900&q=80' },
  { id: 'bouncers-event-security', title: 'Events & bouncers', text: 'Crowd control, entry management and VIP protection for any event size.', image: 'https://res.cloudinary.com/dhqqj1ehx/image/upload/v1782735284/e741d607-37bf-4a2c-98ff-b2715576d99e.png' },
  { id: 'investigation', title: 'Investigation', text: 'Discreet background checks, pre-employment vetting and corporate audits.', image: 'https://images.unsplash.com/photo-1550565118-3a14e8d0386f?auto=format&fit=crop&w=900&q=80' },
];

const FEATURES = [
  { icon: QrCode, title: 'QR-verified patrols', text: 'Guards scan checkpoints placed across your site on every round. Paper registers can be faked. Scans cannot.' },
  { icon: MapPin, title: 'Geo-fenced attendance', text: 'A guard can only clock in from inside your site boundary, with a live selfie. No proxies.' },
  { icon: PhoneCall, title: 'Automatic wake-up calls', text: 'If a night round runs late, the system phones the guard and records whether they answered.' },
  { icon: Smartphone, title: 'Your own client portal', text: 'See who is on duty and every patrol scan, live, from your phone.' },
];

const PROCESS = [
  { title: 'Site survey', text: 'We walk your premises, find the weak points and plan guard posts and checkpoints.' },
  { title: 'Vetted deployment', text: 'Verified, uniformed personnel are assigned to your site and shifts.' },
  { title: 'Tracked every shift', text: 'Attendance, patrols and wake-up checks run on our platform around the clock.' },
  { title: 'Monthly reporting', text: 'Clear records of attendance and patrols, ready whenever you need them.' },
];

const FACTS = [
  { value: '24/7', label: 'Command desk in Moradabad' },
  { value: '100%', label: 'Shifts GPS and selfie verified' },
  { value: '4', label: 'Service lines under one contract' },
  { value: '6+', label: 'Flagship organisations served' },
];

const Home = () => {
  return (
    <>
      {/* ---------- HERO ---------- */}
      <section className="relative overflow-hidden bg-navy pt-20 text-white lg:min-h-[min(92vh,820px)]">
        <div className="mx-auto flex max-w-7xl px-5 sm:px-8 lg:min-h-[calc(min(92vh,820px)-5rem)] lg:items-center">
          <Reveal className="relative z-10 py-14 sm:py-20 lg:w-[46%] lg:py-24 lg:pr-12">
            <Kicker light>Moradabad · Gajraula · Amroha</Kicker>
            <h1 className="mt-6 font-display text-[2.75rem] font-extrabold leading-[1.04] tracking-tight sm:text-6xl xl:text-7xl">
              Security you can verify, <span className="text-gold">not just trust.</span>
            </h1>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-white/70">
              Trained and ex-military guards, housekeeping and event security for businesses across western Uttar Pradesh.
            </p>
            <div className="mt-10 flex flex-col gap-3 sm:flex-row">
              <ButtonLink to="/contact" variant="gold">Request a free quote</ButtonLink>
              <ButtonLink to="/services" variant="outline-light">Our services</ButtonLink>
            </div>
          </Reveal>
        </div>

        <div className="relative h-[62vw] max-h-[520px] min-h-[300px] lg:absolute lg:inset-y-0 lg:right-0 lg:top-20 lg:h-auto lg:max-h-none lg:w-[52%]">
          <img
            src="/hero.jpg"
            srcSet="/hero-sm.jpg 1000w, /hero.jpg 2000w"
            sizes="(min-width: 1024px) 52vw, 100vw"
            alt="An Eagle Eye guard scanning a QR checkpoint during a night patrol"
            fetchPriority="high"
            className="h-full w-full object-cover object-[72%_center]"
          />
          {/* Blend the photo into the background */}
          <div className="absolute inset-0 bg-[linear-gradient(to_bottom,var(--color-navy),transparent_22%)] lg:bg-[linear-gradient(to_right,var(--color-navy),transparent_28%)]" aria-hidden="true" />
        </div>
      </section>

      {/* ---------- CLIENTS ---------- */}
      <section className="border-t border-white/10 bg-navy-2 py-9" aria-labelledby="clients-title">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 sm:px-8 lg:flex-row lg:items-center">
          <h2 id="clients-title" className="shrink-0 text-xs font-semibold uppercase tracking-[0.2em] text-gold lg:w-52">
            Trusted by leading organisations
          </h2>
          <div className="flex overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
            {[0, 1].map(i => (
              <ul key={i} aria-hidden={i === 1} className="animate-marquee flex shrink-0 items-center gap-12 pr-12">
                {[...CLIENTS, ...CLIENTS].map((client, j) => (
                  <li key={j} className="whitespace-nowrap font-display text-lg font-bold text-white/55">{client}</li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- TECHNOLOGY ---------- */}
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-28">
        <div className="grid gap-14 lg:grid-cols-12 lg:items-center">
          <Reveal className="lg:col-span-6">
            <div className="relative">
              <img src="/geo-fence.jpg" alt="An Eagle Eye guard clocking in on the company app inside the site geo-fence" className="aspect-[4/3] w-full rounded-lg object-cover" />
              <div className="absolute -bottom-6 left-6 right-6 flex items-center gap-4 rounded-md border border-line bg-white p-4 shadow-lg sm:left-auto sm:w-72">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ok/10 text-ok">
                  <Check className="h-5 w-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-navy">Shift started</span>
                  <span className="block text-xs text-mute">Selfie and GPS location verified</span>
                </span>
              </div>
            </div>
          </Reveal>
          <div className="lg:col-span-6 lg:pl-6">
            <SectionHeading
              kicker="Our technology"
              title="Every guard, every patrol, on record."
              intro="Most agencies ask you to take their word for it. Every Eagle Eye deployment runs on our own platform, so you can check for yourself."
            />
            <ul className="mt-10 divide-y divide-line border-y border-line">
              {FEATURES.map((f, i) => (
                <Reveal as="li" key={f.title} delay={i * 60} className="flex gap-5 py-6">
                  <f.icon className="mt-1 h-6 w-6 shrink-0 text-bronze" aria-hidden="true" />
                  <div>
                    <h3 className="font-display text-lg font-bold text-navy">{f.title}</h3>
                    <p className="mt-1.5 leading-relaxed text-mute">{f.text}</p>
                  </div>
                </Reveal>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ---------- FACTS ---------- */}
      <section className="bg-navy text-white">
        <dl className="mx-auto grid max-w-7xl grid-cols-2 px-5 sm:px-8 lg:grid-cols-4">
          {FACTS.map((f, i) => (
            <Reveal key={f.label} delay={i * 60} className="flex flex-col-reverse border-white/15 py-10 pr-4 max-lg:[&:nth-child(-n+2)]:border-b sm:py-14 lg:border-l lg:pl-8 lg:first:border-l-0 lg:first:pl-0">
              <dt className="mt-2 text-sm leading-snug text-white/65">{f.label}</dt>
              <dd className="font-display text-4xl font-extrabold tracking-tight text-gold sm:text-5xl">{f.value}</dd>
            </Reveal>
          ))}
        </dl>
      </section>

      {/* ---------- SERVICES ---------- */}
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-28">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <SectionHeading kicker="Services" title="One accountable partner for your whole site." />
          <Reveal><ButtonLink to="/services" variant="outline">All services</ButtonLink></Reveal>
        </div>
        <div className="mt-12 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {SERVICES.map((s, i) => (
            <Reveal key={s.id} delay={i * 70}>
              <Link to={`/services#${s.id}`} className="group block">
                <div className="overflow-hidden rounded-lg">
                  <img src={s.image} alt="" className="aspect-[4/3] w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
                </div>
                <p className="mt-5 text-xs font-semibold tabular-nums text-bronze">0{i + 1}</p>
                <h3 className="mt-1 font-display text-xl font-bold text-navy">{s.title}</h3>
                <p className="mt-2 leading-relaxed text-mute">{s.text}</p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-navy">
                  Learn more <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------- PROCESS ---------- */}
      <section className="bg-navy-2 text-white">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-28">
          <SectionHeading
            light
            kicker="How we work"
            title="From the first visit to full visibility."
            intro="A clear process, so you always know what is happening on your premises."
          />
          <ol className="mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
            {PROCESS.map((p, i) => (
              <Reveal as="li" key={p.title} delay={i * 70} className="border-t-2 border-gold pt-6">
                <span className="font-display text-sm font-bold tabular-nums text-gold">Step 0{i + 1}</span>
                <h3 className="mt-3 font-display text-xl font-bold">{p.title}</h3>
                <p className="mt-2 leading-relaxed text-white/65">{p.text}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <TestimonialsCarousel />
      <CtaBand />
    </>
  );
};

export default Home;
