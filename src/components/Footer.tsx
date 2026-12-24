import { Link } from 'react-router-dom';
import { ArrowUp, ArrowUpRight, Phone } from 'lucide-react';
import { ButtonLink } from './site/ui';
import { ADDRESS, EMAIL, MAPS_URL, PHONE, STUDIO, WHATSAPP_NUMBER } from '../lib/site';

const COLUMNS = [
  {
    title: 'Services',
    links: [
      { name: 'Guarding services', to: '/services#guarding-services' },
      { name: 'Housekeeping & IFM', to: '/services#housekeeping-ifm' },
      { name: 'Bouncers & event security', to: '/services#bouncers-event-security' },
      { name: 'Investigation & detection', to: '/services#investigation' },
    ],
  },
  {
    title: 'Company',
    links: [
      { name: 'About us', to: '/about' },
      { name: 'Our clients', to: '/clients' },
      { name: 'Gallery', to: '/gallery' },
      { name: 'Contact', to: '/contact' },
    ],
  },
  {
    title: 'For clients',
    links: [
      { name: 'Client portal login', to: '/client/login' },
      { name: 'Request a quote', to: '/contact' },
      { name: 'Chat on WhatsApp', href: `https://wa.me/${WHATSAPP_NUMBER}` },
    ],
  },
];

const SERVICE_AREAS = ['Moradabad', 'Gajraula', 'Amroha', 'Rampur', 'Sambhal'];

const Footer = () => {
  const phoneHref = `tel:${PHONE.replace(/-/g, '')}`;

  return (
    <footer className="bg-night text-white/65">
      {/* Brand and helpline */}
      <div className="border-b border-white/10">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:px-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6">
            <Link to="/" className="inline-flex items-center gap-4">
              <span className="flex h-16 w-16 items-center justify-center rounded-md bg-white p-1">
                <img src="/logo.png" alt="" className="h-full w-full object-contain" />
              </span>
              <span className="leading-tight">
                <span className="block font-display text-2xl font-extrabold tracking-wide text-white">EAGLE EYE</span>
                <span className="block text-xs font-semibold uppercase tracking-[0.25em] text-white/55">Security Services</span>
              </span>
            </Link>
            <p className="mt-6 max-w-md leading-relaxed">
              Guarding, facility management, event security and investigation, with every shift and patrol on record.
            </p>
          </div>

          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between lg:col-span-6 lg:justify-end lg:gap-10">
            <a href={phoneHref} className="group flex items-center gap-4">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-gold/40 text-gold transition-colors group-hover:bg-gold group-hover:text-navy">
                <Phone className="h-6 w-6" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-xs font-semibold uppercase tracking-[0.2em] text-gold">24/7 helpline</span>
                <span className="mt-1 block font-display text-2xl font-bold tabular-nums text-white">{PHONE}</span>
              </span>
            </a>
            <ButtonLink to="/contact" variant="gold">Request a quote</ButtonLink>
          </div>
        </div>
      </div>

      {/* Link columns */}
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-12 px-5 py-14 sm:px-8 lg:grid-cols-12">
        {COLUMNS.map(col => (
          <nav key={col.title} aria-label={col.title} className="lg:col-span-2 max-sm:first:col-span-2 lg:first:col-span-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-white">{col.title}</h2>
            <ul className="mt-6 space-y-3.5">
              {col.links.map(link => (
                <li key={link.name}>
                  {'href' in link
                    ? <a href={link.href} target="_blank" rel="noreferrer" className="transition-colors hover:text-gold">{link.name}</a>
                    : <Link to={link.to} className="transition-colors hover:text-gold">{link.name}</Link>}
                </li>
              ))}
            </ul>
          </nav>
        ))}

        <div className="max-sm:col-span-2 lg:col-span-5 lg:border-l lg:border-white/10 lg:pl-12">
          <h2 className="text-xs font-semibold uppercase tracking-[0.2em] text-white">Head office</h2>
          <address className="mt-6 space-y-3.5 not-italic">
            <a href={MAPS_URL} target="_blank" rel="noreferrer" className="block leading-relaxed transition-colors hover:text-gold">
              {ADDRESS[0]}<br />{ADDRESS[1]}
            </a>
            <a href={`mailto:${EMAIL}`} className="block break-all transition-colors hover:text-gold">{EMAIL}</a>
            <p>Director: <span className="text-white">Sunil Kumar Gupta</span></p>
          </address>
          <p className="mt-8 text-xs font-semibold uppercase tracking-[0.2em] text-white">Service areas</p>
          <p className="mt-3">{SERVICE_AREAS.join(' · ')}</p>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-7 text-sm sm:px-8 lg:flex-row lg:items-center lg:justify-between">
          <p>&copy; {new Date().getFullYear()} Eagle Eye Security Services. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
            <p className="flex items-center gap-1.5 whitespace-nowrap">
              Designed &amp; built by{' '}
              <a href={STUDIO.url} target="_blank" rel="noreferrer" className="group inline-flex items-center gap-1 font-semibold tracking-wider text-white transition-colors hover:text-gold">
                {STUDIO.name}
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
              </a>
            </p>
            <button
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="flex items-center gap-2 whitespace-nowrap font-semibold text-white transition-colors hover:text-gold"
            >
              Back to top
              <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20">
                <ArrowUp className="h-4 w-4" aria-hidden="true" />
              </span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
