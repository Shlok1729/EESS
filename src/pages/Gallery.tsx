import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import Reveal from '../components/site/Reveal';
import { CtaBand, PageHero } from '../components/site/ui';

// Every caption has the same three parts: service label, tagline, and the site when we know it.
type Photo = { src: string; srcSet?: string; width?: number; height?: number; service: string; title: string; site?: string; alt: string };

// Our own photos, sized for the web, in public/gallery
const own = (name: string, width: number, height: number, caption: Pick<Photo, 'service' | 'title' | 'site' | 'alt'>): Photo => ({
  src: `/gallery/${name}.webp`,
  srcSet: width > 800 ? `/gallery/${name}-800.webp 800w, /gallery/${name}.webp ${width}w` : undefined,
  width,
  height,
  ...caption,
});

const cloud = (path: string, caption: Pick<Photo, 'service' | 'title' | 'site' | 'alt'>): Photo => ({
  src: `https://res.cloudinary.com/dhqqj1ehx/image/upload/${path}`,
  ...caption,
});

const images: Photo[] = [
  own('guards-bouncers-mannat-haveli', 1600, 1090, {
    service: 'Guarding', title: 'Guards and bouncers on duty', site: 'Mannat Haveli',
    alt: 'Eagle Eye uniformed security guards and bouncers on duty at the Mannat Haveli entrance',
  }),
  own('vip-protection-bouncer-team', 1600, 1200, {
    service: 'Bouncers & PSO', title: 'VIP protection team',
    alt: 'Eagle Eye bouncer and personal security team on a VIP protection assignment',
  }),
  own('night-traffic-marshals-mannat-haveli', 1600, 1090, {
    service: 'Guarding', title: 'Night traffic marshals', site: 'Mannat Haveli',
    alt: 'Eagle Eye security guards with light batons managing night traffic and parking at Mannat Haveli',
  }),
  own('bouncer-event-security', 655, 872, {
    service: 'Event security', title: 'Bouncer on event duty',
    alt: 'Eagle Eye bouncer in uniform with radio at an event venue',
  }),
  own('day-shift-guards-mannat-haveli', 1600, 713, {
    service: 'Guarding', title: 'Day shift team', site: 'Mannat Haveli',
    alt: 'Eagle Eye day shift security guards in uniform at Mannat Haveli',
  }),
  own('personal-security-officer', 720, 719, {
    service: 'Bouncers & PSO', title: 'Personal security officer',
    alt: 'Eagle Eye personal security officer in uniform with radio',
  }),
  cloud('v1782734999/887168c8-0619-4c26-8642-b8d20aefb6fe.png', {
    service: 'Guarding', title: 'Plant gate team', site: 'Tata Motors Plant',
    alt: 'Eagle Eye security guards at the gate of the Tata Motors plant',
  }),
  cloud('v1782735085/02168ad0-f6ee-4f67-ae6f-4140d81d49ca.png', {
    service: 'Guarding', title: 'Guard on post', site: 'Tata Motors Plant',
    alt: 'Eagle Eye security guard in uniform on post at the Tata Motors plant',
  }),
  cloud('v1782735832/34bddb7a-99f6-4663-8166-09fafa5b161f.png', {
    service: 'Guarding', title: 'School campus security', site: 'SDM School',
    alt: 'Eagle Eye security guard on duty at SDM School campus',
  }),
  cloud('v1782736118/72f8fdc1-c4cf-41e0-9519-6892a5441e66.png', {
    service: 'Housekeeping & IFM', title: 'Housekeeping staff', site: 'Adam School Rampur',
    alt: 'Eagle Eye housekeeping and facility management staff at Adam School, Rampur',
  }),
  cloud('v1782735284/e741d607-37bf-4a2c-98ff-b2715576d99e.png', {
    service: 'Event security', title: 'Crowd control team', site: 'Sunburn Festival',
    alt: 'Eagle Eye event security and crowd control team at Sunburn Festival',
  }),
  cloud('v1783020626/2025-05-15_jzw8qj.png', {
    service: 'Bouncers & PSO', title: 'Executive protection', site: 'RR International',
    alt: 'Eagle Eye personal security officer on executive protection duty for RR International',
  }),
];

// Fills columns left to right, so the first photos form the top row
const useColumnCount = () => {
  const count = () => (window.matchMedia('(min-width: 1024px)').matches ? 3 : window.matchMedia('(min-width: 640px)').matches ? 2 : 1);
  const [columns, setColumns] = useState(count);
  useEffect(() => {
    const onResize = () => setColumns(count());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return columns;
};

const Gallery = () => {
  const columns = useColumnCount();
  const [open, setOpen] = useState<number | null>(null);
  const [failed, setFailed] = useState<string[]>([]); // photos whose link stopped working

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null);
      if (e.key === 'ArrowRight') setOpen(i => (i! + 1) % images.length);
      if (e.key === 'ArrowLeft') setOpen(i => (i! - 1 + images.length) % images.length);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const current = open !== null ? images[open] : null;

  return (
    <>
      <PageHero
        kicker="Gallery"
        title="On the ground, on duty."
        intro="A look at our deployments, training and events across the region."
      />

      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-24">
        <div className="flex items-start gap-6">
          {Array.from({ length: columns }, (_, col) => (
            <div key={col} className="flex min-w-0 flex-1 flex-col gap-8">
              {images.map((img, i) => i % columns !== col || failed.includes(img.src) ? null : (
                <Reveal key={img.src} delay={(i % columns) * 70}>
                  <button onClick={() => setOpen(i)} className="group block w-full text-left">
                    <span className="block overflow-hidden rounded-lg bg-paper-2">
                      <img src={img.src} srcSet={img.srcSet} sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw" width={img.width} height={img.height} alt={img.alt} loading="lazy" decoding="async" onError={() => setFailed(f => [...f, img.src])} className="w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
                    </span>
                    <span className="mt-4 block text-[11px] font-semibold uppercase tracking-[0.18em] text-bronze">{img.service}</span>
                    <span className="mt-1.5 block font-display font-bold text-navy">{img.title}</span>
                    {img.site && <span className="block text-sm text-mute">{img.site}</span>}
                  </button>
                </Reveal>
              ))}
            </div>
          ))}
        </div>
      </section>

      {current && (
        <div role="dialog" aria-modal="true" aria-label={current.title} className="fixed inset-0 z-[70] flex flex-col bg-navy/95" onClick={() => setOpen(null)}>
          <div className="flex items-center justify-between p-4 text-white/70 sm:p-6">
            <p className="text-sm tabular-nums">{open! + 1} / {images.length}</p>
            <button onClick={() => setOpen(null)} aria-label="Close" className="flex h-11 w-11 items-center justify-center rounded-md border border-white/20 text-white">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 sm:px-20" onClick={e => e.stopPropagation()}>
            <img key={current.src} src={current.src} alt={current.alt} className="animate-feed-in max-h-full max-w-full rounded-md object-contain" />
            <button onClick={() => setOpen((open! - 1 + images.length) % images.length)} aria-label="Previous photo" className="absolute left-2 flex h-12 w-12 items-center justify-center rounded-md bg-white/10 text-white hover:bg-white/20 sm:left-6">
              <ChevronLeft className="h-6 w-6" />
            </button>
            <button onClick={() => setOpen((open! + 1) % images.length)} aria-label="Next photo" className="absolute right-2 flex h-12 w-12 items-center justify-center rounded-md bg-white/10 text-white hover:bg-white/20 sm:right-6">
              <ChevronRight className="h-6 w-6" />
            </button>
          </div>
          <div className="p-6 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">{current.service}</p>
            <p className="mt-2 font-display text-xl font-bold text-white">{current.title}</p>
            {current.site && <p className="mt-1 text-white/60">{current.site}</p>}
          </div>
        </div>
      )}

      <CtaBand />
    </>
  );
};

export default Gallery;
