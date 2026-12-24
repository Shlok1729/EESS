import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';
import { Analytics } from '@vercel/analytics/react';

const Layout = () => {
  const { pathname, hash } = useLocation();

  // Start each new page at the top (pages handle their own #anchors)
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);

  return (
    <div className="site flex min-h-screen flex-col">
      <a href="#main" className="sr-only z-[60] rounded-md bg-navy px-4 py-2 font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Skip to content
      </a>
      <Navbar />
      <main id="main" className="flex-grow">
        <Analytics />
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};

export default Layout;
