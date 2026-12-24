import { Activity, Factory, GraduationCap, Plane, Tent } from 'lucide-react';
import Reveal from '../components/site/Reveal';
import TestimonialsCarousel from '../components/Testimonials';
import { CtaBand, PageHero } from '../components/site/ui';

const clientCategories = [
  { sector: 'Aviation & government', icon: Plane, description: 'Securing high-priority infrastructure and government facilities.', clients: ['Moradabad Airport'] },
  { sector: 'Healthcare', icon: Activity, description: 'Round-the-clock safety for medical professionals and patients.', clients: ['G.K. Hospital'] },
  { sector: 'Industrial & export', icon: Factory, description: 'Protecting valuable assets, manufacturing plants and export hubs.', clients: ['Tata Motors CNG', 'Eastwood International Export'] },
  { sector: 'Education', icon: GraduationCap, description: 'Secure, peaceful environments for students and staff.', clients: ['SDM Inter College'] },
  { sector: 'Hospitality & entertainment', icon: Tent, description: 'Managing crowds and securing recreational facilities.', clients: ['Jungle Safari Water Park'] },
];

const Clients = () => {
  return (
    <>
      <PageHero
        kicker="Clients"
        title="Trusted by the places Moradabad depends on."
        intro="From aviation infrastructure to hospitals and factories, leading organisations rely on Eagle Eye every day and night."
      />

      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-24">
        <ul className="divide-y divide-line border-y border-line">
          {clientCategories.map((c, i) => (
            <Reveal as="li" key={c.sector} delay={i * 50} className="grid gap-4 py-8 sm:py-10 md:grid-cols-12 md:items-baseline">
              <div className="flex items-center gap-4 md:col-span-4">
                <c.icon className="h-6 w-6 shrink-0 text-bronze" aria-hidden="true" />
                <h2 className="font-display text-xl font-bold text-navy sm:text-2xl">{c.sector}</h2>
              </div>
              <p className="leading-relaxed text-mute md:col-span-4">{c.description}</p>
              <ul className="space-y-1 md:col-span-4 md:text-right">
                {c.clients.map(client => (
                  <li key={client} className="font-display text-lg font-bold text-navy">{client}</li>
                ))}
              </ul>
            </Reveal>
          ))}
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
