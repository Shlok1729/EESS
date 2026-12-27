import Reveal from '../components/site/Reveal';
import { CtaBand, Kicker, PageHero, SectionHeading } from '../components/site/ui';

const VALUES = [
  { title: 'Fully compliant', text: 'Licensed and certified operations, run by the book.' },
  { title: 'Expert personnel', text: 'Highly trained, disciplined staff, including ex-military experts.' },
  { title: 'Corporate standard', text: 'Crisp uniforms, strict grooming and polite communication on every post.' },
  { title: 'Local employment', text: 'We up-skill local youth and ex-servicemen and pay them fairly and on time.' },
];

const About = () => {
  return (
    <>
      <PageHero
        kicker="About us"
        title="The discipline of the forces, with the tools of today."
        intro="Eagle Eye Security Services is a fully compliant, newly upgraded security setup delivering protection and facility management across western Uttar Pradesh."
      />

      <section className="mx-auto grid max-w-7xl items-center gap-14 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-12">
        <Reveal className="lg:col-span-5">
          <figure className="relative mx-auto max-w-md overflow-hidden rounded-lg bg-navy lg:max-w-none">
            <img
              src="/director-sunil-kumar-gupta.webp"
              srcSet="/director-sunil-kumar-gupta-600.webp 600w, /director-sunil-kumar-gupta.webp 890w"
              sizes="(min-width: 1024px) 40vw, (min-width: 640px) 28rem, 100vw"
              width={890}
              height={1114}
              alt="Sunil Kumar Gupta, Director of Eagle Eye Security Services, Moradabad"
              loading="lazy"
              className="aspect-[4/5] w-full object-cover object-left-top"
            />
            <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy via-navy/85 to-transparent px-6 pb-6 pt-16 text-white sm:px-8 sm:pb-8">
              <span className="block text-xs font-semibold uppercase tracking-[0.18em] text-gold">Director</span>
              <span className="mt-2 block font-display text-2xl font-bold">Sunil Kumar Gupta</span>
              <span className="mt-1 block text-sm text-white/70">Eagle Eye Security Services</span>
            </figcaption>
          </figure>
        </Reveal>
        <div className="lg:col-span-7 lg:pl-10">
          <SectionHeading
            kicker="Leadership"
            title="Led by Director Sunil Kumar Gupta."
            intro="Under his leadership we bring a zero-compromise approach to security. Our personnel are highly trained, disciplined, and include ex-military experts dedicated to safeguarding your assets."
          />
          <Reveal as="p" className="mt-6 border-l-2 border-bronze pl-5 text-lg leading-relaxed text-ink">
            We build long-lasting partnerships based on trust, quality and mutual growth. Your security team represents your brand, so we treat it that way.
          </Reveal>
        </div>
      </section>

      <section className="bg-navy text-white">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-12">
          <Reveal className="lg:col-span-4">
            <Kicker light>Our standards</Kicker>
            <h2 className="mt-5 font-display text-3xl font-bold leading-tight tracking-tight sm:text-[2.75rem]">Four promises on every post.</h2>
          </Reveal>
          <dl className="grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:col-span-8">
            {VALUES.map((v, i) => (
              <Reveal key={v.title} delay={i * 70} className="border-t border-white/15 pt-6">
                <dt className="font-display text-xl font-bold"><span className="mr-3 text-sm tabular-nums text-gold">0{i + 1}</span>{v.title}</dt>
                <dd className="mt-2 leading-relaxed text-white/65">{v.text}</dd>
              </Reveal>
            ))}
          </dl>
        </div>
      </section>

      <CtaBand />
    </>
  );
};

export default About;
