// Search titles and descriptions for each public page.
// index.html carries the home page's tags, so search engines and link
// previews that don't run JavaScript still get sensible defaults.

export const SITE_URL = 'https://www.eagleeyesec.in';

export interface PageMeta {
    title: string;
    description: string;
}

export const PAGES: Record<string, PageMeta> = {
    '/': {
        title: 'Eagle Eye Security Services | Security Guards & Housekeeping in Moradabad',
        description: 'Trained security guards, bouncers and housekeeping staff for factories, hospitals, schools, hotels and events in Moradabad, Gajraula, Amroha, Rampur and Sambhal. QR-verified patrols and live attendance.',
    },
    '/about': {
        title: 'About Us | Eagle Eye Security Services, Moradabad',
        description: 'Meet Eagle Eye Security Services, led by director Sunil Kumar Gupta. Disciplined, verified guards and facility staff, with technology that proves every shift and patrol.',
    },
    '/services': {
        title: 'Security Guard, Housekeeping & Bouncer Services | Eagle Eye Moradabad',
        description: 'Guarding for commercial, industrial and residential sites, housekeeping and facility management, bouncers and event security, and investigation services across western Uttar Pradesh.',
    },
    '/clients': {
        title: 'Our Clients | Eagle Eye Security Services',
        description: 'Factories, hospitals, schools, hotels, showrooms and solar plants across Moradabad, Rampur and Sambhal trust Eagle Eye Security Services to guard their sites.',
    },
    '/gallery': {
        title: 'Gallery: Our Guards on Duty | Eagle Eye Security Services',
        description: 'Photos of Eagle Eye security guards, bouncers and housekeeping teams on duty at client sites in Moradabad and nearby districts.',
    },
    '/contact': {
        title: 'Contact Us | Security Agency in Moradabad | Eagle Eye',
        description: 'Call +91-8192005876 or email admin.eagleeye@gmail.com for a free security assessment. Office: Mandi Samiti Road, Majhola, Moradabad, Uttar Pradesh 244001.',
    },
};

/** Pages that should never appear in search results. */
const PRIVATE = /^\/(admin|guard|client)(\/|$)/;

const setTag = (selector: string, attr: string, value: string, create: () => HTMLElement) => {
    let el = document.head.querySelector<HTMLElement>(selector);
    if (!el) {
        el = create();
        document.head.appendChild(el);
    }
    el.setAttribute(attr, value);
};

const meta = (key: 'name' | 'property', name: string, content: string) =>
    setTag(`meta[${key}="${name}"]`, 'content', content, () => {
        const m = document.createElement('meta');
        m.setAttribute(key, name);
        return m;
    });

/** Points the page's title, description, canonical link and robots rule at the current route. */
export function applyPageMeta(pathname: string) {
    const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : '/';
    const page = PAGES[path];

    if (!page) {
        // Logins, portals and unknown addresses: keep them out of search results
        meta('name', 'robots', 'noindex, nofollow');
        if (PRIVATE.test(path)) document.title = 'Eagle Eye Security Services';
        else document.title = 'Page not found | Eagle Eye Security Services';
        document.head.querySelector('link[rel="canonical"]')?.remove();
        return;
    }

    const url = SITE_URL + (path === '/' ? '/' : path);
    document.title = page.title;
    meta('name', 'description', page.description);
    meta('name', 'robots', 'index, follow');
    meta('property', 'og:title', page.title);
    meta('property', 'og:description', page.description);
    meta('property', 'og:url', url);
    meta('name', 'twitter:title', page.title);
    meta('name', 'twitter:description', page.description);
    setTag('link[rel="canonical"]', 'href', url, () => {
        const l = document.createElement('link');
        l.setAttribute('rel', 'canonical');
        return l;
    });
}
