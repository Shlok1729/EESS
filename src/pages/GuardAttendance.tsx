import { useCallback, useEffect, useState } from 'react';
import type { ChangeEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { getDistance } from 'geolib';
import { Camera, CheckCircle, Clock, Loader2, LogOut, MapPin, TriangleAlert } from 'lucide-react';
import { supabase } from '../lib/supabase';
import GuardShell, { BottomSheet, GuardButton, GuardLoading, GuardOffline } from '../components/guard/GuardShell';
import { checkShiftWindow, describeShift, formatClock, getActiveGuard, getActiveSite, getPosition } from '../lib/guard';
import type { AttendanceLog, Guard, GuardSite } from '../lib/guard';

export default function GuardAttendance() {
    const [guard] = useState(getActiveGuard);
    const [site] = useState(getActiveSite);
    if (!guard || !site) return <Navigate to="/guard" replace />;
    return <Attendance guard={guard} site={site} />;
}

/** An error whose message is written for the guard to read. */
class GuardError extends Error { }

const verifyAtSite = async (site: GuardSite) => {
    if (site.lat == null || site.lng == null) {
        throw new GuardError('This site has no location saved. Please call your supervisor.');
    }
    const { coords } = await getPosition().catch((err: Error) => { throw new GuardError(err.message); });
    const distance = getDistance(
        { latitude: coords.latitude, longitude: coords.longitude },
        { latitude: site.lat, longitude: site.lng }
    );
    if (distance > (site.radius_meters || 100)) {
        const away = distance >= 1000 ? `${(distance / 1000).toFixed(1)} km` : `${distance} metres`;
        throw new GuardError(`You are ${away} from the site. Go to the site and try again.`);
    }
    return coords;
};

const getDeviceId = () => {
    let deviceId = localStorage.getItem('device_id');
    if (!deviceId) {
        deviceId = 'DEV-' + Math.random().toString(36).substring(2, 15);
        localStorage.setItem('device_id', deviceId);
    }
    return deviceId;
};

function Attendance({ guard, site }: { guard: Guard; site: GuardSite }) {
    const [latestLog, setLatestLog] = useState<AttendanceLog | null>(null);
    const [state, setState] = useState<'loading' | 'offline' | 'ready' | 'done'>('loading');
    const [progress, setProgress] = useState('');
    const [error, setError] = useState('');
    const [doneAt, setDoneAt] = useState('');
    const [confirmingEnd, setConfirmingEnd] = useState(false);
    const [now, setNow] = useState(() => new Date());
    const navigate = useNavigate();

    const load = useCallback(async () => {
        setState('loading');
        const { data, error: dbError } = await supabase
            .from('attendance_logs')
            .select('id, status, clock_in_time, clock_out_time, selfie_url')
            .eq('guard_id', guard.id)
            .eq('site_id', site.id)
            .order('clock_in_time', { ascending: false })
            .limit(1);
        if (dbError) {
            setState('offline');
            return;
        }
        setLatestLog(data[0] || null);
        setNow(new Date());
        setState('ready');
    }, [guard.id, site.id]);

    useEffect(() => {
        load();
        // Unlocks the button on time while the screen stays open
        const timer = setInterval(() => setNow(new Date()), 30000);
        return () => clearInterval(timer);
    }, [load]);

    useEffect(() => {
        if (state !== 'done') return;
        const timer = setTimeout(() => navigate('/guard'), 3000);
        return () => clearTimeout(timer);
    }, [state, navigate]);

    const activeShift = latestLog?.status === 'clocked_in' ? latestLog : null;
    const shift = describeShift(site);
    const shiftWindow = checkShiftWindow(site, latestLog, now);

    const run = async (action: () => Promise<void>) => {
        setError('');
        try {
            await action();
            setDoneAt(formatClock(new Date()));
            setState('done');
            navigator.vibrate?.(200);
        } catch (err) {
            setError(err instanceof GuardError ? err.message : 'Not saved. Check your internet and try again.');
        } finally {
            setProgress('');
        }
    };

    const clockIn = (file: File) => run(async () => {
        setProgress('Checking your location');
        const coords = await verifyAtSite(site);

        // Is this phone already running a shift for someone else?
        const deviceId = getDeviceId();
        const { data: lockCheck, error: lockError } = await supabase
            .from('attendance_logs')
            .select('guard_id, guards(name)')
            .eq('device_id', deviceId)
            .eq('status', 'clocked_in')
            .neq('guard_id', guard.id)
            .limit(1);
        if (lockError) throw lockError;
        if (lockCheck.length > 0) {
            const name = (lockCheck[0].guards as any)?.name || 'another guard';
            throw new GuardError(`This phone is in use for ${name}'s shift. That shift must end first.`);
        }

        setProgress('Saving your selfie');
        const fileName = `${Date.now()}_guard_in.${file.name.split('.').pop()}`;
        const { error: uploadError } = await supabase.storage.from('selfies').upload(fileName, file);
        if (uploadError) throw uploadError;
        const { data: { publicUrl } } = supabase.storage.from('selfies').getPublicUrl(fileName);

        const { error: dbError } = await supabase.from('attendance_logs').insert([{
            guard_id: guard.id,
            site_id: site.id,
            lat: coords.latitude,
            lng: coords.longitude,
            selfie_url: publicUrl,
            status: 'clocked_in',
            device_id: deviceId,
        }]);
        if (dbError) throw dbError;
    });

    const clockOut = () => {
        setConfirmingEnd(false);
        if (!activeShift) return;
        run(async () => {
            setProgress('Checking your location');
            await verifyAtSite(site);

            setProgress('Ending your shift');
            const fileName = activeShift.selfie_url?.split('/').pop();
            if (fileName) await supabase.storage.from('selfies').remove([fileName]);

            const { error: dbError } = await supabase.from('attendance_logs').update({
                clock_out_time: new Date().toISOString(),
                status: 'clocked_out',
                selfie_url: null,
            }).eq('id', activeShift.id);
            if (dbError) throw dbError;
        });
    };

    const handleSelfie = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = ''; // lets the guard retake the photo after an error
        if (file) clockIn(file);
    };

    const actionButton = progress ? (
        <GuardButton disabled><Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" /> Please wait</GuardButton>
    ) : !shiftWindow.open ? undefined : activeShift ? (
        <GuardButton onClick={() => setConfirmingEnd(true)}><LogOut className="h-6 w-6" aria-hidden="true" /> Clock out</GuardButton>
    ) : (
        <label className="flex min-h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-ees-red px-4 py-3 text-lg font-bold focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-white active:bg-red-700">
            <input type="file" accept="image/*" capture="user" onChange={handleSelfie} className="sr-only" />
            <Camera className="h-6 w-6" aria-hidden="true" /> Take selfie and clock in
        </label>
    );

    return (
        <GuardShell
            title="Attendance"
            subtitle={site.name}
            showTabs={!progress}
            footer={state === 'ready' ? actionButton : state === 'done' ? <GuardButton onClick={() => navigate('/guard')}>Go to home</GuardButton> : undefined}
        >
            {state === 'loading' ? <GuardLoading label="Checking your shift" /> : state === 'offline' ? <GuardOffline onRetry={load} /> : state === 'done' ? (
                <div role="status" className="flex h-full flex-col items-center justify-center gap-4 text-center">
                    <CheckCircle className="h-24 w-24 text-green-400" aria-hidden="true" />
                    <div>
                        <p className="text-3xl font-bold">{activeShift ? 'Shift ended' : 'Shift started'}</p>
                        <p className="mt-2 text-lg text-slate-300">Saved at {doneAt}</p>
                    </div>
                </div>
            ) : (
                <div className="space-y-4">
                    <section className="rounded-2xl bg-slate-800 p-5">
                        <p className="text-slate-300">{guard.name}</p>
                        <p className="mt-1 text-2xl font-bold">{shift.name}</p>
                        <p className="text-lg">{shift.hours}</p>
                        {activeShift && <p className="mt-4 border-t border-slate-600 pt-3">Clocked in at {formatClock(activeShift.clock_in_time)}</p>}
                    </section>

                    {progress ? (
                        <p role="status" className="flex items-center gap-3 rounded-2xl bg-slate-800 p-5 text-lg">
                            <Loader2 className="h-6 w-6 shrink-0 animate-spin" aria-hidden="true" /> {progress}. Keep this page open.
                        </p>
                    ) : error ? (
                        <p role="alert" className="flex items-start gap-3 rounded-2xl bg-red-900 p-5 text-lg">
                            <TriangleAlert className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" /> {error}
                        </p>
                    ) : shiftWindow.open ? (
                        <div className="space-y-3 px-1 text-lg">
                            <p>{shiftWindow.message}</p>
                            <p className="flex items-start gap-3 text-slate-300">
                                <MapPin className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" /> Stay at the site and keep location on.
                            </p>
                        </div>
                    ) : (
                        <p className="flex items-start gap-3 rounded-2xl border border-amber-500 p-5 text-lg text-amber-200">
                            <Clock className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" /> {shiftWindow.message}
                        </p>
                    )}
                </div>
            )}

            {confirmingEnd && (
                <BottomSheet title="End your shift now?" onClose={() => setConfirmingEnd(false)}>
                    <p className="mt-1 text-slate-300">You cannot undo this.</p>
                    <div className="mt-5 space-y-3">
                        <GuardButton onClick={clockOut}>Yes, clock out</GuardButton>
                        <GuardButton variant="secondary" onClick={() => setConfirmingEnd(false)}>No, stay on duty</GuardButton>
                    </div>
                </BottomSheet>
            )}
        </GuardShell>
    );
}
