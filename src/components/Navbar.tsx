import { useEffect, useState } from 'react';
import { Menu, Phone, X } from 'lucide-react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ButtonLink } from './site/ui';
import { PHONE } from '../lib/site';

const LINKS = [
  { name: 'Home', path: '/' },
  { name: 'About', path: '/about' },
  { name: 'Services', path: '/services' },
  { name: 'Clients', path: '/clients' },
  { name: 'Gallery', path: '/gallery' },
  { name: 'Contact', path: '/contact' },
];

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => setIsOpen(false), [location.pathname]);

  useEffect(() => {
    document.body.style.overflow = isOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  return (
    <header className={`fixed inset-x-0 top-0 z-50 border-b transition-colors ${scrolled || isOpen ? 'border-white/10 bg-navy/95 backdrop-blur' : 'border-transparent bg-navy'}`}>
      <nav aria-label="Main" className="mx-auto flex h-20 max-w-7xl items-center gap-6 px-5 sm:px-8">
        <Link to="/" className="flex shrink-0 items-center gap-3" aria-label="Eagle Eye Security Services, home">
          <span className="flex h-11 w-11 items-center justify-center rounded-md bg-white p-0.5 sm:h-12 sm:w-12">
            <img src="/logo.png" alt="" className="h-full w-full object-contain" />
          </span>
          <span className="leading-tight">
            <span className="block font-display text-base font-extrabold tracking-wide text-white">EAGLE EYE</span>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-white/60">Security Services</span>
          </span>
        </Link>

        <div className="ml-auto hidden items-center gap-8 lg:flex">
          {LINKS.map(link => (
            <NavLink
              key={link.path}
              to={link.path}
              end
              className={({ isActive }) => `relative py-2 text-[15px] font-medium transition-colors after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:bg-gold after:transition-transform ${isActive ? 'text-white after:scale-x-100' : 'text-white/65 after:scale-x-0 hover:text-white'}`}
            >
              {link.name}
            </NavLink>
          ))}
        </div>

        <div className="ml-auto hidden items-center gap-5 lg:ml-4 lg:flex">
          <Link to="/client/login" className="text-[15px] font-medium text-white/65 transition-colors hover:text-white">Client login</Link>
          <ButtonLink to="/contact" variant="gold">Get a quote</ButtonLink>
        </div>

        <div className="ml-auto flex items-center gap-2 lg:hidden">
          <a href={`tel:${PHONE.replace(/-/g, '')}`} aria-label="Call us" className="flex h-11 w-11 items-center justify-center rounded-md border border-white/20 text-white">
            <Phone className="h-5 w-5" />
          </a>
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="flex h-11 w-11 items-center justify-center rounded-md border border-white/20 text-white"
            aria-expanded={isOpen}
            aria-controls="mobile-menu"
            aria-label={isOpen ? 'Close menu' : 'Open menu'}
          >
            {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {isOpen && (
        <div id="mobile-menu" className="h-[calc(100dvh-5rem)] overflow-y-auto border-t border-white/10 bg-navy px-5 pb-8 lg:hidden">
          <ul className="divide-y divide-white/10">
            {LINKS.map(link => (
              <li key={link.path}>
                <NavLink
                  to={link.path}
                  end
                  className={({ isActive }) => `block py-4 font-display text-2xl font-bold ${isActive ? 'text-gold' : 'text-white'}`}
                >
                  {link.name}
                </NavLink>
              </li>
            ))}
          </ul>
          <div className="mt-6 grid gap-3">
            <ButtonLink to="/contact" variant="gold">Request a free quote</ButtonLink>
            <ButtonLink to="/client/login" variant="outline-light">Client login</ButtonLink>
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
