// Contact details and shared helpers for the public website.

export const WHATSAPP_NUMBER = '919557765998';
export const PHONE = '+91-8192005876';
export const EMAIL = 'admin.eagleeye@gmail.com';
export const ADDRESS = ['Mandi Samiti Road, Majhola,', 'Moradabad, Uttar Pradesh 244001'];
export const MAPS_URL = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Mandi Samiti Road, Majhola, Moradabad, Uttar Pradesh 244001');

/** Agency credit shown in the footer. */
export const STUDIO = { name: 'TROYSTUDIO', url: 'https://troystudio.in' };

export type Sector = 'Aviation' | 'Industry & energy' | 'Corporate & export' | 'Healthcare' | 'Education' | 'Hospitality & leisure' | 'Real estate' | 'Retail';

export interface Client {
    name: string;
    sector: Sector;
    city: string;
    /** Shown first, with a photo from the site where we have one. */
    featured?: { image: string; caption: string };
}

export const CLIENTS: Client[] = [
    { name: 'Moradabad Airport', sector: 'Aviation', city: 'Moradabad' },
    { name: 'Tata Motors CNG', sector: 'Industry & energy', city: 'Moradabad', featured: { image: 'https://res.cloudinary.com/dhqqj1ehx/image/upload/v1782734999/887168c8-0619-4c26-8642-b8d20aefb6fe.png', caption: 'Eagle Eye guards at the Tata Motors plant gate' } },
    { name: 'Mannat Haveli', sector: 'Hospitality & leisure', city: 'Moradabad', featured: { image: '/gallery/guards-bouncers-mannat-haveli-800.webp', caption: 'Eagle Eye guards and bouncers on duty at Mannat Haveli' } },
    { name: 'G.K. Hospital', sector: 'Healthcare', city: 'Moradabad' },
    { name: 'Kaumo Solar Plant', sector: 'Industry & energy', city: 'Moradabad' },
    { name: 'Eastwood International Export', sector: 'Corporate & export', city: 'Moradabad' },
    { name: 'RR International', sector: 'Corporate & export', city: 'Moradabad' },
    { name: 'Sutra Luminis', sector: 'Corporate & export', city: 'Moradabad' },
    { name: 'SDM Inter College', sector: 'Education', city: 'Moradabad' },
    { name: 'Adam School', sector: 'Education', city: 'Rampur' },
    { name: 'Jungle Safari Water Park', sector: 'Hospitality & leisure', city: 'Moradabad' },
    { name: 'N.K. Gupta Builder', sector: 'Real estate', city: 'Moradabad' },
    { name: 'Rail Vihar Campus', sector: 'Real estate', city: 'Moradabad' },
    { name: 'Bajaj Showroom', sector: 'Retail', city: 'Sambhal' },
];
