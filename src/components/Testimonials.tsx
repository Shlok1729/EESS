import Reveal from './site/Reveal';
import { Kicker } from './site/ui';

const testimonials = [
  {
    name: 'Tata Motors CNG',
    role: 'Plant Manager · Industrial sector',
    quote: 'Their smart QR patrol system gives us total peace of mind during night shifts. Excellent deployment and complete transparency.',
  },
  {
    name: 'G.K. Hospital',
    role: 'Medical Director · Moradabad',
    quote: 'Punctual, well-behaved guards. Crucial for our round-the-clock hospital operations. Their swift response during emergencies is commendable.',
  },
  {
    name: 'SDM Inter College',
    role: 'Educational institute · Moradabad',
    quote: 'Eagle Eye has completely transformed the safety protocols on our campus. The guards are vigilant, polite to students, and extremely reliable.',
  },
  {
    name: 'Nirmal Fibres Pvt Ltd.',
    role: 'Factory client · Moradabad',
    quote: 'Pleasant and professional services, quality & dedication of security guards is well up to the mark. Highly recommend Eagle Eye for factory security.',
  },
];

export default function TestimonialsCarousel() {
  const [featured, ...rest] = testimonials;
  return (
    <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-28" aria-label="Customer testimonials">
      <div className="grid gap-12 lg:grid-cols-12">
        <Reveal className="lg:col-span-4">
          <Kicker>Client voices</Kicker>
          <h2 className="mt-5 font-display text-3xl font-bold leading-tight tracking-tight text-navy sm:text-[2.75rem]">Trusted where it matters most.</h2>
        </Reveal>
        <Reveal as="figure" delay={100} className="lg:col-span-8">
          <blockquote className="font-display text-2xl font-semibold leading-snug text-navy sm:text-[2rem]">
            <span className="text-bronze" aria-hidden="true">“</span>{featured.quote}<span className="text-bronze" aria-hidden="true">”</span>
          </blockquote>
          <figcaption className="mt-6 text-mute"><span className="font-semibold text-navy">{featured.name}</span> · {featured.role}</figcaption>
        </Reveal>
      </div>
      <div className="mt-16 grid gap-10 border-t border-line pt-12 md:grid-cols-3">
        {rest.map((t, i) => (
          <Reveal as="figure" key={t.name} delay={i * 80}>
            <blockquote className="leading-relaxed text-ink">“{t.quote}”</blockquote>
            <figcaption className="mt-5 text-sm">
              <span className="block font-semibold text-navy">{t.name}</span>
              <span className="text-mute">{t.role}</span>
            </figcaption>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
