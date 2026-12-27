/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle, Clock, Phone, ShieldAlert, Users } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { Site } from '../../lib/admin';
import { Badge, Card, Empty, PageHeader, inputClass } from './ui';

interface Props {
    sites: Site[];
    financeMonth: string;
    setFinanceMonth: (month: string) => void;
}

export default function ReportsTab(props: Props) {
    const { financeMonth, setFinanceMonth } = props;
    const sites = props.sites as any[];
    const [guardReports, setGuardReports] = useState<any[]>([]);
    const [recentShiftAudits, setRecentShiftAudits] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    // --- SMART REPORTS ENGINE & MORNING AUDIT ---
    const generateSmartReports = async () => {
        const [year, month] = financeMonth.split('-');
        const startDate = new Date(Number(year), Number(month) - 1, 1).toISOString();
        const endDate = new Date(Number(year), Number(month), 0, 23, 59, 59).toISOString();

        // NEW: We added call_logs to the Promise.all fetch!
        const [guardsRes, attRes, patrolRes, callsRes] = await Promise.all([
            supabase.from('guards').select('id, name').eq('status', 'active'),
            supabase.from('attendance_logs').select('*').gte('clock_in_time', startDate).lte('clock_in_time', endDate),
            supabase.from('patrol_logs').select('*').gte('scanned_at', startDate).lte('scanned_at', endDate),
            supabase.from('call_logs').select('*').gte('called_at', startDate).lte('called_at', endDate)
        ]);

        const allGuards = guardsRes.data || [];
        const allAtt = attRes.data || [];
        const allPatrols = patrolRes.data || [];
        const allCalls = callsRes.data || []; // Store the call logs

        const checkIsLate = (clockInStr: string) => {
            const date = new Date(clockInStr);
            const istTime = new Date(date.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
            const h = istTime.getHours();
            const m = istTime.getMinutes();
            const standardStarts = [3, 7, 11, 19];

            let closestStart = standardStarts[0];
            let minDiff = 24;
            for (const start of standardStarts) {
                let diff = Math.abs(h - start);
                if (diff > 12) diff = 24 - diff;
                if (diff < minDiff) { minDiff = diff; closestStart = start; }
            }
            if (h === closestStart && m > 15) return true;
            if (h === closestStart + 1 || (closestStart === 19 && h === 20)) return true;
            return false;
        };

        const reports = allGuards.map(guard => {
            const guardShifts = allAtt.filter(a => a.guard_id === guard.id);
            const guardPatrols = allPatrols.filter(p => p.guard_id === guard.id);
            const totalShifts = guardShifts.length;
            if (totalShifts === 0) return null;

            const lateClockIns = guardShifts.filter(s => checkIsLate(s.clock_in_time)).length;
            const autoClockOuts = guardShifts.filter(s => s.status === 'auto_clocked_out').length;
            const avgScans = totalShifts > 0 ? Math.round(guardPatrols.length / totalShifts) : 0;

            let riskLevel = 'Green';
            if (lateClockIns > 2 || autoClockOuts > 1 || avgScans < 3) riskLevel = 'Yellow';
            if (lateClockIns > 4 || autoClockOuts > 3 || avgScans < 1) riskLevel = 'Red';

            return { ...guard, totalShifts, lateClockIns, autoClockOuts, totalScans: guardPatrols.length, avgScans, riskLevel };
        }).filter(Boolean);

        reports.sort((a, b) => {
            if (!a || !b) return 0; // Safety check for TypeScript
            if (a?.riskLevel === 'Red' && b?.riskLevel !== 'Red') return -1;
            if (a?.riskLevel === 'Yellow' && b?.riskLevel === 'Green') return -1;
            return 1;
        });

        setGuardReports(reports);

        // 2. THE MORNING-AFTER AUDIT (Last 48 Hours)
        const now = new Date();
        const fortyEightHoursAgo = new Date(now.getTime() - (48 * 60 * 60 * 1000));

        const recentShifts = allAtt.filter(a =>
            (a.status === 'clocked_out' || a.status === 'auto_clocked_out') &&
            new Date(a.clock_out_time) > fortyEightHoursAgo
        );

        const audits = recentShifts.map(shift => {
            const guard = allGuards.find(g => g.id === shift.guard_id);
            const site = sites.find(s => s.id === shift.site_id);

            const shiftPatrols = allPatrols.filter(p =>
                p.guard_id === shift.guard_id &&
                new Date(p.scanned_at) >= new Date(shift.clock_in_time) &&
                new Date(p.scanned_at) <= new Date(shift.clock_out_time)
            );

            // NEW: Find Robot calls that happened during this shift
            const shiftCalls = allCalls.filter(c =>
                c.guard_id === shift.guard_id &&
                new Date(c.called_at) >= new Date(shift.clock_in_time) &&
                new Date(c.called_at) <= new Date(shift.clock_out_time)
            );

            // Tally up the responses (blocked/cut vs answered)
            const callsTotal = shiftCalls.length;
            const callsIgnored = shiftCalls.filter(c => c.status === 'busy' || c.status === 'failed' || c.status === 'no-answer').length;

            const shiftHours = (new Date(shift.clock_out_time).getTime() - new Date(shift.clock_in_time).getTime()) / (1000 * 60 * 60);
            const intervalHours = (site?.patrol_interval_mins || 120) / 60;
            const expectedRounds = Math.floor(shiftHours / intervalHours);

            let auditStatus = 'Clear';
            if (expectedRounds > 0 && shiftPatrols.length === 0) auditStatus = 'Slept / 0 Scans';
            else if (expectedRounds > 0 && shiftPatrols.length < expectedRounds) auditStatus = 'Missed Patrols';

            return {
                id: shift.id,
                clockIn: shift.clock_in_time,
                date: new Date(shift.clock_in_time).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short' }),
                guardName: guard?.name || 'Unknown',
                siteName: site?.name || 'Unknown',
                shiftDuration: shiftHours.toFixed(1),
                totalScans: shiftPatrols.length,
                expectedRounds: expectedRounds,
                status: auditStatus,
                wasAutoClockedOut: shift.status === 'auto_clocked_out',
                callsTotal,        // Added to payload
                callsIgnored       // Added to payload
            };
        }).sort((a, b) => new Date(b.clockIn).getTime() - new Date(a.clockIn).getTime());

        setRecentShiftAudits(audits);
    };
    useEffect(() => {
        setLoading(true);
        generateSmartReports().finally(() => setLoading(false));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [financeMonth, sites]);

    const th = 'px-5 py-3 text-xs font-semibold uppercase tracking-wider text-mute';

    return (
        <>
            <PageHeader
                kicker="Discipline"
                title="Reports"
                subtitle="How each guard performed this month, and an audit of every shift that ended in the last 48 hours."
                actions={<label><span className="sr-only">Month</span><input type="month" value={financeMonth} onChange={(e) => setFinanceMonth(e.target.value)} className={`${inputClass} w-48`} /></label>}
            />

            <Card title="Guard performance" meta="Riskiest first. Late = clocked in more than 15 minutes after the shift start.">
                {loading ? (
                    <p className="px-5 py-10 text-center text-sm text-mute">Loading…</p>
                ) : guardReports.length === 0 ? (
                    <Empty icon={Users} title="No shifts in this month" />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full whitespace-nowrap text-left text-sm">
                            <thead className="border-b border-line bg-paper/60">
                                <tr>
                                    <th className={th}>Guard</th>
                                    <th className={`${th} text-center`}>Shifts</th>
                                    <th className={`${th} text-center`}>Late arrivals</th>
                                    <th className={`${th} text-center`}>Missed clock-outs</th>
                                    <th className={`${th} text-center`}>Scans per shift</th>
                                    <th className={th}>Rating</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-line">
                                {guardReports.map((report, idx) => (
                                    <tr key={idx} className="hover:bg-paper/40">
                                        <td className="px-5 py-3.5 font-semibold text-navy">{report.name}</td>
                                        <td className="px-5 py-3.5 text-center tabular-nums">{report.totalShifts}</td>
                                        <td className={`px-5 py-3.5 text-center font-semibold tabular-nums ${report.lateClockIns > 0 ? 'text-red-700' : 'text-ok'}`}>{report.lateClockIns}</td>
                                        <td className={`px-5 py-3.5 text-center font-semibold tabular-nums ${report.autoClockOuts > 0 ? 'text-amber-700' : 'text-ok'}`}>{report.autoClockOuts}</td>
                                        <td className={`px-5 py-3.5 text-center font-semibold tabular-nums ${report.avgScans < 3 ? 'text-red-700' : 'text-navy'}`}>{report.avgScans}</td>
                                        <td className="px-5 py-3.5">
                                            {report.riskLevel === 'Red' && <Badge tone="danger"><AlertTriangle className="h-3 w-3" aria-hidden="true" /> High risk</Badge>}
                                            {report.riskLevel === 'Yellow' && <Badge tone="warn">Warning</Badge>}
                                            {report.riskLevel === 'Green' && <Badge tone="ok">Reliable</Badge>}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </Card>

            <Card className="mt-6" title={<span className="flex items-center gap-2"><Clock className="h-4 w-4 text-bronze" aria-hidden="true" /> Shift audit: last 48 hours</span>} meta="Every completed shift, checked against the rounds expected for its site.">
                {loading ? (
                    <p className="px-5 py-10 text-center text-sm text-mute">Loading…</p>
                ) : recentShiftAudits.length === 0 ? (
                    <Empty icon={CheckCircle} title="No completed shifts in the last 48 hours" />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full whitespace-nowrap text-left text-sm">
                            <thead className="border-b border-line bg-paper/60">
                                <tr>
                                    <th className={th}>Date</th>
                                    <th className={th}>Guard</th>
                                    <th className={th}>Site</th>
                                    <th className={`${th} text-center`}>Hours</th>
                                    <th className={`${th} text-center`}>Rounds</th>
                                    <th className={`${th} text-center`}>Wake-up calls</th>
                                    <th className={th}>Result</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-line">
                                {recentShiftAudits.map((audit, idx) => (
                                    <tr key={idx} className="hover:bg-paper/40">
                                        <td className="px-5 py-3.5 text-mute">{audit.date}</td>
                                        <td className="px-5 py-3.5 font-semibold text-navy">{audit.guardName}</td>
                                        <td className="px-5 py-3.5 text-mute">{audit.siteName}</td>
                                        <td className="px-5 py-3.5 text-center tabular-nums">{audit.shiftDuration}</td>
                                        <td className="px-5 py-3.5 text-center">
                                            <span className={`rounded px-2 py-1 font-semibold tabular-nums ${audit.totalScans < audit.expectedRounds ? 'bg-red-50 text-red-700' : 'bg-paper text-navy'}`}>
                                                {audit.totalScans} / {audit.expectedRounds}
                                            </span>
                                        </td>
                                        <td className="px-5 py-3.5 text-center">
                                            {audit.callsTotal === 0 ? (
                                                <span className="text-xs text-mute">None</span>
                                            ) : audit.callsIgnored > 0 ? (
                                                <Badge tone="danger"><Phone className="h-3 w-3" aria-hidden="true" /> {audit.callsTotal} ({audit.callsIgnored} cut or missed)</Badge>
                                            ) : (
                                                <Badge tone="warn"><Phone className="h-3 w-3" aria-hidden="true" /> {audit.callsTotal} answered</Badge>
                                            )}
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <div className="flex flex-col items-start gap-1">
                                                {audit.status === 'Slept / 0 Scans' && <Badge tone="danger"><ShieldAlert className="h-3 w-3" aria-hidden="true" /> No scans: slept on duty</Badge>}
                                                {audit.status === 'Missed Patrols' && <Badge tone="warn">Missed patrols</Badge>}
                                                {audit.status === 'Clear' && <Badge tone="ok"><CheckCircle className="h-3 w-3" aria-hidden="true" /> Clear</Badge>}
                                                {audit.wasAutoClockedOut && <span className="text-[11px] font-semibold uppercase tracking-wider text-red-700">Auto clocked out</span>}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </Card>
        </>
    );
}
