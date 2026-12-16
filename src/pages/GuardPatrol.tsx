import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Scanner } from '@yudiel/react-qr-scanner';
import type { IScannerError } from '@yudiel/react-qr-scanner';
import { CameraOff, CheckCircle, Circle, Info, Loader2, Lock, XCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import GuardShell, { GuardButton, GuardLoading, GuardOffline } from '../components/guard/GuardShell';
import { getActiveGuard, getActiveSite, getPosition, getRoundScans, saveRoundScans } from '../lib/guard';
import type { Guard, GuardSite } from '../lib/guard';

export default function GuardPatrol() {
    const [guard] = useState(getActiveGuard);
    const [site] = useState(getActiveSite);
    if (!guard || !site) return <Navigate to="/guard" replace />;
    return <Patrol guard={guard} site={site} />;
}

interface Checkpoint {
    id: string;
    name: string;
    site_id: string;
}

type ScanResult = { kind: 'saving' | 'success' | 'info' | 'error'; title: string; detail?: string };

const RESULT_STYLES = {
    saving: { icon: Loader2, color: 'bg-slate-900/90' },
    success: { icon: CheckCircle, color: 'bg-green-800' },
    info: { icon: Info, color: 'bg-slate-700' },
    error: { icon: XCircle, color: 'bg-red-800' },
};

// The library's defaults demand at least 640x640, which fails on basic phones
const CAMERA_CONSTRAINTS: MediaTrackConstraints = {
    facingMode: 'environment',
    width: { ideal: 720 },
    height: { ideal: 720 },
};

const CAMERA_ERRORS: Partial<Record<IScannerError['kind'], string>> = {
    'permission-denied': 'Camera is blocked. Allow the camera for this page in your phone settings.',
    'in-use': 'Another app is using the camera. Close it and try again.',
    'no-camera': 'No camera was found on this phone.',
};

function Patrol({ guard, site }: { guard: Guard; site: GuardSite }) {
    const [state, setState] = useState<'loading' | 'offline' | 'locked' | 'ready'>('loading');
    const [shiftId, setShiftId] = useState('');
    const [checkpoints, setCheckpoints] = useState<Checkpoint[]>([]);
    const [scannedIds, setScannedIds] = useState<string[]>([]);
    const [result, setResult] = useState<ScanResult | null>(null);
    const [cameraError, setCameraError] = useState('');
    const busy = useRef(false); // blocks a second scan before React re-renders
    const resumeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
    const navigate = useNavigate();

    const load = useCallback(async () => {
        setState('loading');
        const { data: attendance, error: attendanceError } = await supabase
            .from('attendance_logs')
            .select('id')
            .eq('guard_id', guard.id)
            .eq('site_id', site.id)
            .eq('status', 'clocked_in')
            .limit(1);
        if (attendanceError) return setState('offline');
        if (attendance.length === 0) return setState('locked');

        const { data: assignments, error: assignmentsError } = await supabase
            .from('checkpoint_assignments')
            .select('checkpoints(id, name, site_id)')
            .eq('guard_id', guard.id);
        if (assignmentsError) return setState('offline');

        const assigned: Checkpoint[] = (assignments as any[])
            .map(row => row.checkpoints)
            .filter(cp => cp?.site_id === site.id);
        setCheckpoints(assigned);
        setShiftId(attendance[0].id);
        setScannedIds(getRoundScans(attendance[0].id).filter(id => assigned.some(cp => cp.id === id)));
        setState('ready');
    }, [guard.id, site.id]);

    useEffect(() => {
        load();
        return () => clearTimeout(resumeTimer.current);
    }, [load]);

    const updateRound = (ids: string[]) => {
        setScannedIds(ids);
        saveRoundScans(shiftId, ids);
    };

    const showResult = (next: ScanResult) => {
        setResult(next);
        navigator.vibrate?.(next.kind === 'success' ? 200 : [100, 80, 100]);
        resumeTimer.current = setTimeout(() => {
            setResult(null);
            busy.current = false;
        }, next.kind === 'success' ? 2000 : 3500);
    };

    const handleScan = async (code: string) => {
        if (busy.current) return;
        busy.current = true;

        const checkpoint = checkpoints.find(cp => cp.id === code);
        if (!checkpoint) {
            return showResult({ kind: 'error', title: 'Wrong QR code', detail: 'This checkpoint is not on your list.' });
        }
        if (scannedIds.includes(code)) {
            return showResult({ kind: 'info', title: 'Already scanned', detail: 'Go to the next checkpoint.' });
        }

        setResult({ kind: 'saving', title: 'Saving', detail: checkpoint.name });

        let position: GeolocationPosition;
        try {
            position = await getPosition();
        } catch (err) {
            return showResult({ kind: 'error', title: 'Not saved', detail: (err as Error).message });
        }

        const { error } = await supabase.from('patrol_logs').insert([{
            checkpoint_id: code,
            guard_id: guard.id,
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            status: 'success',
        }]);
        if (error) {
            return showResult({ kind: 'error', title: 'Not saved', detail: 'Check your internet and scan again.' });
        }

        updateRound([...scannedIds, code]);
        showResult({ kind: 'success', title: 'Saved', detail: checkpoint.name });
    };

    const doneCount = scannedIds.length;
    const roundComplete = checkpoints.length > 0 && doneCount === checkpoints.length;
    const ResultIcon = result && RESULT_STYLES[result.kind].icon;

    return (
        <GuardShell
            title="Patrol"
            subtitle={site.name}
            footer={state === 'locked' ? (
                <GuardButton onClick={() => navigate('/guard/clock-in')}>Go to attendance</GuardButton>
            ) : state === 'ready' && roundComplete ? (
                <GuardButton onClick={() => updateRound([])}>Start next round</GuardButton>
            ) : undefined}
        >
            {state === 'loading' ? <GuardLoading label="Loading checkpoints" /> : state === 'offline' ? <GuardOffline onRetry={load} /> : state === 'locked' ? (
                <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
                    <Lock className="h-14 w-14 text-slate-400" aria-hidden="true" />
                    <div>
                        <p className="text-2xl font-bold">Clock in first</p>
                        <p className="mt-1 text-lg text-slate-300">Patrol opens after you start your shift.</p>
                    </div>
                </div>
            ) : checkpoints.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-1 text-center">
                    <p className="text-2xl font-bold">No checkpoints assigned</p>
                    <p className="text-lg text-slate-300">Ask your supervisor to add checkpoints for you.</p>
                </div>
            ) : (
                <div className="space-y-4">
                    <div>
                        <p className="text-xl font-bold">{doneCount} of {checkpoints.length} checkpoints done</p>
                        <div
                            role="progressbar"
                            aria-label="Patrol round"
                            aria-valuenow={doneCount}
                            aria-valuemin={0}
                            aria-valuemax={checkpoints.length}
                            className="mt-2 h-3 overflow-hidden rounded-full bg-slate-700"
                        >
                            <div className="h-full rounded-full bg-green-500 transition-[width]" style={{ width: `${(doneCount / checkpoints.length) * 100}%` }} />
                        </div>
                    </div>

                    {roundComplete ? (
                        <div role="status" className="flex flex-col items-center gap-3 rounded-2xl bg-green-800 p-8 text-center">
                            <CheckCircle className="h-20 w-20" aria-hidden="true" />
                            <p className="text-2xl font-bold">Round complete</p>
                            <p className="text-lg">All checkpoints are saved.</p>
                        </div>
                    ) : cameraError ? (
                        <div role="alert" className="flex flex-col items-center gap-4 rounded-2xl bg-slate-800 p-6 text-center">
                            <CameraOff className="h-12 w-12 text-amber-400" aria-hidden="true" />
                            <p className="text-lg">{cameraError}</p>
                            <GuardButton onClick={() => setCameraError('')}>Try again</GuardButton>
                        </div>
                    ) : (
                        <div>
                            <div className="relative mx-auto aspect-square w-full max-w-[45dvh] overflow-hidden rounded-2xl bg-black">
                                <Scanner
                                    onScan={codes => { if (codes[0]) handleScan(codes[0].rawValue); }}
                                    onError={err => setCameraError(CAMERA_ERRORS[err.kind] || 'The camera did not start. Try again.')}
                                    constraints={CAMERA_CONSTRAINTS}
                                    startTimeoutMs={10000}
                                    formats={['qr_code']}
                                    allowMultiple
                                    scanDelay={1000}
                                />
                                {result && ResultIcon && (
                                    <div role="status" className={`absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 p-4 text-center ${RESULT_STYLES[result.kind].color}`}>
                                        <ResultIcon className={`h-16 w-16 ${result.kind === 'saving' ? 'animate-spin' : ''}`} aria-hidden="true" />
                                        <p className="text-2xl font-bold">{result.title}</p>
                                        {result.detail && <p className="text-lg">{result.detail}</p>}
                                    </div>
                                )}
                            </div>
                            <p className="mt-3 text-center text-lg text-slate-300">Point the camera at the checkpoint QR code</p>
                        </div>
                    )}

                    <ul className="space-y-2" aria-label="Your checkpoints">
                        {checkpoints.map(cp => {
                            const done = scannedIds.includes(cp.id);
                            return (
                                <li key={cp.id} className="flex min-h-14 items-center gap-3 rounded-xl bg-slate-800 px-4 py-3">
                                    {done
                                        ? <CheckCircle className="h-6 w-6 shrink-0 text-green-400" aria-hidden="true" />
                                        : <Circle className="h-6 w-6 shrink-0 text-slate-400" aria-hidden="true" />}
                                    <span className="min-w-0 flex-1 break-words text-lg font-semibold">{cp.name}</span>
                                    <span className={done ? 'text-green-400' : 'text-slate-300'}>{done ? 'Done' : 'To scan'}</span>
                                </li>
                            );
                        })}
                    </ul>
                </div>
            )}
        </GuardShell>
    );
}
