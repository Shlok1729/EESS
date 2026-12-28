import { useEffect } from 'react';
import { Check, Plus } from 'lucide-react';
import Reveal from '../components/site/Reveal';
import { CtaBand, PageHero, SectionHeading } from '../components/site/ui';
import { Link, useLocation } from 'react-router-dom';

const services = [
  {
    id: 'guarding-services',
    title: 'Guarding services',
    short: 'Commercial, industrial & residential protection',
    description: 'Our highly trained guarding personnel form the backbone of Eagle Eye Security. Whether securing a large industrial plant, a corporate office, or a residential complex, our guards follow strict protocols for zero-compromise safety, and every shift is GPS-verified.',
    features: ['24/7 perimeter patrols', 'Access control & logging', 'Emergency response trained', 'QR-verified patrol rounds'],
    image: 'https://res.cloudinary.com/dhqqj1ehx/image/upload/v1782734999/887168c8-0619-4c26-8642-b8d20aefb6fe.png',
  },
  {
    id: 'housekeeping-ifm',
    title: 'Housekeeping & IFM',
    short: 'Integrated facility management',
    description: 'Security goes hand-in-hand with a well-maintained environment. From deep cleaning routines to everyday maintenance, our dedicated staff use industry-standard equipment to keep your premises immaculate.',
    features: ['Daily maintenance & deep cleaning', 'Eco-friendly products', 'Waste management'],
    image: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=1200&q=80',
  },
  {
    id: 'bouncers-event-security',
    title: 'Bouncers & event security',
    short: 'Crowd control & VIP safety',
    description: 'Managing large crowds requires tact, strength and planning. Our event teams and bouncers handle high-profile events, concerts and VIP protection, with a focus on smooth crowd flow, access points and de-escalation.',
    features: ['VIP escort & protection', 'Crowd & queue management', 'Threat de-escalation'],
    image: 'https://res.cloudinary.com/dhqqj1ehx/image/upload/v1782735284/e741d607-37bf-4a2c-98ff-b2715576d99e.png',
  },
  {
    id: 'investigation',
    title: 'Investigation & detection',
    short: 'Discreet corporate & private screening',
    description: 'Knowledge is the ultimate security. Whether you are dealing with internal theft or corporate espionage, or need thorough pre-employment vetting, our investigators work discreetly to protect your business.',
    features: ['Pre-employment vetting', 'Corporate espionage audits', 'Asset verification'],
    image: 'https://images.unsplash.com/photo-1550565118-3a14e8d0386f?auto=format&fit=crop&w=1200&q=80',
  },
];

const FAQS = [
  {
    q: 'Which areas do you provide security guards in?',
    a: 'We deploy guards and facility staff in Moradabad, Gajraula, Amroha, Rampur and Sambhal, and nearby areas of western Uttar Pradesh.',
  },
  {
    q: 'What kind of sites do you guard?',
    a: 'Factories and plants, hospitals, schools and colleges, hotels and banquet venues, showrooms, solar plants, residential campuses and events.',
  },
  {
    q: 'How do I know the guards are really on duty?',
    a: 'Each guard clocks in on our app with a live selfie, and only from inside your site boundary. Patrol rounds are proved by scanning QR codes fixed at checkpoints. You can see who is on duty and every scan, live, in your client portal.',
  },
  {
    q: 'Do you provide housekeeping staff along with guards?',
    a: 'Yes. Our housekeeping and facility management teams can work alongside our guards, so one agency looks after both the safety and the upkeep of your site.',
  },
  {
    q: 'How do I get a quote?',
    a: 'Call +91-8192005876 or send your details from the contact page. We reply on WhatsApp with a deployment plan and a free quote.',
  },
];

const Services = () => {
  const location = useLocation();

  useEffect(() => {
    if (!location.hash) return;
    const timer = setTimeout(() => document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    return () => clearTimeout(timer);
  }, [location]);

  return (
    <>
      <PageHero
        kicker="Services"
        title="Everything your site needs, from one accountable team."
        intro="We don't just provide personnel. We plan, deploy and track complete security and facility operations."
      />

      <nav aria-label="Services" className="sticky top-20 z-30 border-b border-line bg-paper/95 backdrop-blur">
        <ul className="mx-auto flex max-w-7xl gap-8 overflow-x-auto px-5 [scrollbar-width:none] sm:px-8">
          {services.map((s, i) => (
            <li key={s.id} className="shrink-0">
              <a href={`#${s.id}`} className="flex h-14 items-center gap-2 text-sm font-semibold text-mute transition-colors hover:text-navy">
                <span className="tabular-nums text-bronze">0{i + 1}</span> {s.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mx-auto max-w-7xl divide-y divide-line px-5 sm:px-8">
        {services.map((s, i) => (
          <article key={s.id} id={s.id} className="grid scroll-mt-36 gap-10 py-16 sm:py-24 lg:grid-cols-12 lg:items-center">
            <Reveal className={`lg:col-span-6 ${i % 2 ? 'lg:order-2' : ''}`}>
              <img src={s.image} alt="" className="aspect-[4/3] w-full rounded-lg object-cover" />
            </Reveal>
            <Reveal delay={100} className={`lg:col-span-6 ${i % 2 ? 'lg:pr-6' : 'lg:pl-6'}`}>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-bronze"><span className="tabular-nums">0{i + 1}</span> · {s.short}</p>
              <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-navy sm:text-4xl">{s.title}</h2>
              <p className="mt-5 text-lg leading-relaxed text-mute">{s.description}</p>
              <ul className="mt-8 grid gap-3 border-t border-line pt-6 sm:grid-cols-2">
                {s.features.map(f => (
                  <li key={f} className="flex items-start gap-3 text-ink">
                    <Check className="mt-1 h-4 w-4 shrink-0 text-bronze" aria-hidden="true" /> {f}
                  </li>
                ))}
              </ul>
            </Reveal>
          </article>
        ))}
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: FAQS.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
        }) }}
      />
      <section aria-labelledby="faq" className="border-t border-line bg-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-20 sm:px-8 sm:py-24 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <SectionHeading kicker="Questions" title={<span id="faq">Frequently asked questions</span>} intro={<>Anything else? <Link to="/contact" className="font-semibold text-bronze underline-offset-4 hover:underline">Ask us directly</Link>.</>} />
          </div>
          <div className="divide-y divide-line border-y border-line lg:col-span-8">
            {FAQS.map(f => (
              <details key={f.q} className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 font-display text-lg font-semibold text-navy [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <Plus className="h-5 w-5 shrink-0 text-bronze transition-transform group-open:rotate-45" aria-hidden="true" />
                </summary>
                <p className="-mt-1 pb-6 pr-10 leading-relaxed text-mute">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
};

export default Services;
