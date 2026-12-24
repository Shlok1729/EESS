import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import Reveal from '../components/site/Reveal';
import { CtaBand, PageHero } from '../components/site/ui';

const images = [
  { src: 'https://res.cloudinary.com/dhqqj1ehx/image/upload/v1782734999/887168c8-0619-4c26-8642-b8d20aefb6fe.png', alt: 'Perimeter security guarding', client: 'Tata Motors Plant' },
  { src: 'https://res.cloudinary.com/dhqqj1ehx/image/upload/v1782735085/02168ad0-f6ee-4f67-ae6f-4140d81d49ca.png', alt: 'Skilled security guards', client: 'Tata Motors Plant' },
  { src: 'https://res.cloudinary.com/dhqqj1ehx/image/upload/v1782735832/34bddb7a-99f6-4663-8166-09fafa5b161f.png', alt: 'Security at schools', client: 'SDM School' },
  { src: 'https://res.cloudinary.com/dhqqj1ehx/image/upload/v1782736118/72f8fdc1-c4cf-41e0-9519-6892a5441e66.png', alt: 'Housekeeping and facility management', client: 'Adam School Rampur' },
  { src: 'https://res.cloudinary.com/dhqqj1ehx/image/upload/v1782735284/e741d607-37bf-4a2c-98ff-b2715576d99e.png', alt: 'Event security & crowd control', client: 'Sunburn Festival' },
  { src: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80', alt: 'Commercial building patrol', client: 'Hydel Contractor' },
  { src: 'https://res.cloudinary.com/dhqqj1ehx/image/upload/v1783020626/2025-05-15_jzw8qj.png', alt: 'Executive protection', client: 'RR International' },
  { src: 'https://images.unsplash.com/photo-1517048676732-d65bc937f952?auto=format&fit=crop&w=1200&q=80', alt: 'Corporate meet security', client: 'Seagull Maritime Agencies' },
  { src: 'https://images.unsplash.com/photo-1621905252507-b35492cc74b4?auto=format&fit=crop&w=1200&q=80', alt: 'Night patrol operations', client: 'Rail Vihar Campus' },
];

const Gallery = () => {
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
        <div className="columns-1 gap-6 sm:columns-2 lg:columns-3">
          {images.map((img, i) => failed.includes(img.src) ? null : (
            <Reveal key={img.src} delay={(i % 3) * 70} className="mb-8 break-inside-avoid">
              <button onClick={() => setOpen(i)} className="group block w-full text-left">
                <span className="block overflow-hidden rounded-lg bg-paper-2">
                  <img src={img.src} alt={img.alt} loading="lazy" onError={() => setFailed(f => [...f, img.src])} className="w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
                </span>
                <span className="mt-3 block font-display font-bold text-navy">{img.alt}</span>
                <span className="block text-sm text-mute">{img.client}</span>
              </button>
            </Reveal>
          ))}
        </div>
      </section>

      {current && (
        <div role="dialog" aria-modal="true" aria-label={current.alt} className="fixed inset-0 z-[70] flex flex-col bg-navy/95" onClick={() => setOpen(null)}>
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
            <p className="font-display text-xl font-bold text-white">{current.alt}</p>
            <p className="mt-1 text-white/60">{current.client}</p>
          </div>
        </div>
      )}

      <CtaBand />
    </>
  );
};

export default Gallery;
