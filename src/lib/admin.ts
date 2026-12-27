// Shared types and helpers for the admin portal.

export interface Site {
    id: string;
    name: string;
    address: string | null;
    lat: number | null;
    lng: number | null;
    radius_meters: number | null;
    shift_mode: number | null;
    patrol_interval_mins: number | null;
    client_email: string | null;
    created_at?: string;
}

export interface Guard {
    id: string;
    name: string;
    phone: string | null;
    status: string | null;
}

export interface Checkpoint {
    id: string;
    site_id: string;
    name: string;
    created_at?: string;
}

export type Notify = (text: string, tone?: 'ok' | 'error') => void;

export const isActive = (g: Pick<Guard, 'status'>) => (g.status || '').toLowerCase() === 'active';

export const patrolInterval = (site: Pick<Site, 'patrol_interval_mins'> | undefined | null) => site?.patrol_interval_mins || 60;

/** Shift slots a site offers, with their hours (same hours the guard terminal uses). */
export const shiftSlots = (mode: number | null | undefined) =>
    mode === 8
        ? [
            { value: 'Morning', label: 'Morning', hours: '3 AM – 11 AM' },
            { value: 'Day', label: 'Day', hours: '11 AM – 7 PM' },
            { value: 'Night', label: 'Night', hours: '7 PM – 3 AM' },
        ]
        : [
            { value: 'Day', label: 'Day', hours: '7 AM – 7 PM' },
            { value: 'Night', label: 'Night', hours: '7 PM – 7 AM' },
        ];

/** Midnight today in India, as an instant. */
export const istDayStart = (now = new Date()) =>
    new Date(`${now.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })}T00:00:00+05:30`);

export const minutesSince = (iso: string, now = Date.now()) => Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000));

/**
 * Reads coordinates from a Google Maps link or a pasted "lat, lng".
 * Handles .../@28.83,78.77,17z, ?q=28.83,78.77, ll=..., and !3d28.83!4d78.77.
 */
export const parseCoordinates = (text: string): { lat: number; lng: number } | null => {
    const patterns = [
        /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/,
        /@(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/,
        /[?&](?:q|query|ll|destination)=(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/,
        /^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/,
    ];
    for (const re of patterns) {
        const m = text.match(re);
        if (m) {
            const lat = Number(m[1]);
            const lng = Number(m[2]);
            if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180) return { lat, lng };
        }
    }
    return null;
};

export const mapsUrl = (site: Pick<Site, 'lat' | 'lng'>) =>
    site.lat != null && site.lng != null ? `https://www.google.com/maps/search/?api=1&query=${site.lat},${site.lng}` : null;
