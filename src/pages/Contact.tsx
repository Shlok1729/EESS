import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import type { FormEvent } from 'react';
import Reveal from '../components/site/Reveal';
import { PageHero } from '../components/site/ui';
import { ADDRESS, EMAIL, MAPS_URL, PHONE, WHATSAPP_NUMBER } from '../lib/site';

const SERVICE_OPTIONS = ['Guarding services', 'Housekeeping & IFM', 'Bouncers & event security', 'Investigation', 'Other'];

const inputClass = 'mt-2 h-13 w-full rounded-md border border-line bg-white px-4 text-base text-ink placeholder:text-mute/60 outline-none transition focus:border-navy focus:ring-2 focus:ring-navy/10';

const Contact = () => {
  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const message =
      `Hello Eagle Eye Security! 🛡️\n\nI would like to request a free quote.\n\n*Name:* ${formData.get('fullName')}\n*Phone:* ${formData.get('phoneNumber')}\n*Service Required:* ${formData.get('serviceRequired')}\n\nPlease get in touch with me.`;
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, '_blank');
  };

  const details = [
    { icon: MapPin, label: 'Office', value: <>{ADDRESS[0]}<br />{ADDRESS[1]}</>, href: MAPS_URL },
    { icon: Phone, label: 'Phone', value: PHONE, href: `tel:${PHONE.replace(/-/g, '')}` },
    { icon: Mail, label: 'Email', value: EMAIL, href: `mailto:${EMAIL}` },
    { icon: Clock, label: 'Command desk', value: 'Open 24/7' },
  ];

  return (
    <>
      <PageHero
        kicker="Contact"
        title="Let's discuss your site."
        intro="Share a few details and we'll reply on WhatsApp with a deployment plan and a free quote."
      />

      <section className="mx-auto grid max-w-7xl gap-14 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-12 [&>*]:min-w-0">
        <Reveal className="lg:col-span-7">
          <form onSubmit={handleSubmit} className="rounded-lg border border-line bg-white p-6 sm:p-10">
            <h2 className="font-display text-2xl font-bold text-navy">Request a free quote</h2>
            <p className="mt-2 text-mute">We usually reply within a few hours.</p>
            <div className="mt-8 grid gap-5 sm:grid-cols-2">
              <label className="block text-sm font-semibold text-navy">
                Full name
                <input type="text" name="fullName" required autoComplete="name" placeholder="Rahul Kapoor" className={inputClass} />
              </label>
              <label className="block text-sm font-semibold text-navy">
                Phone number
                <input type="tel" name="phoneNumber" required autoComplete="tel" placeholder="+91 98765 43210" className={inputClass} />
              </label>
              <fieldset className="sm:col-span-2">
                <legend className="text-sm font-semibold text-navy">Service required</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {SERVICE_OPTIONS.map((option, i) => (
                    <label key={option} className="cursor-pointer">
                      <input type="radio" name="serviceRequired" value={option} defaultChecked={i === 0} className="peer sr-only" />
                      <span className="inline-flex min-h-11 items-center rounded-md border border-line px-4 text-sm font-medium text-ink transition peer-checked:border-navy peer-checked:bg-navy peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-navy/30">
                        {option}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
            <button type="submit" className="mt-9 flex min-h-13 w-full items-center justify-center gap-3 rounded-md bg-navy font-semibold text-white transition-colors hover:bg-navy-2 sm:w-auto sm:px-8">
              <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" /></svg>
              Send on WhatsApp
            </button>
          </form>
        </Reveal>

        <div className="lg:col-span-5">
          <ul className="divide-y divide-line border-y border-line">
            {details.map((d, i) => {
              const body = (
                <>
                  <d.icon className="mt-0.5 h-5 w-5 shrink-0 text-bronze" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold uppercase tracking-[0.2em] text-mute">{d.label}</span>
                    <span className="mt-1.5 block break-words font-semibold text-navy">{d.value}</span>
                  </span>
                </>
              );
              return (
                <Reveal as="li" key={d.label} delay={i * 60}>
                  {d.href
                    ? <a href={d.href} target={d.href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" className="flex gap-5 py-6 transition-colors hover:bg-white/60">{body}</a>
                    : <div className="flex gap-5 py-6">{body}</div>}
                </Reveal>
              );
            })}
          </ul>
          <Reveal as="p" className="mt-6 text-mute">Director: <span className="font-semibold text-navy">Sunil Kumar Gupta</span></Reveal>
        </div>
      </section>
    </>
  );
};

export default Contact;
