/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from 'react';
import { Building2, FileText, Receipt, Users } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { Notify, Site } from '../../lib/admin';
import { Button, Card, Field, PageHeader, inputClass } from './ui';

interface Props {
    sites: Site[];
    financeMonth: string;
    setFinanceMonth: (month: string) => void;
    notify: Notify;
}

export default function BillingTab(props: Props) {
    const { financeMonth, setFinanceMonth, notify } = props;
    const sites = props.sites as any[];

    const [financeSiteId, setFinanceSiteId] = useState('');
    const [guardPayRate, setGuardPayRate] = useState(350);
    const [clientBillRate, setClientBillRate] = useState(13000);
    const [rateBasis, setRateBasis] = useState<'shift' | 'monthly30'>('monthly30');
    const [serviceChargePct, setServiceChargePct] = useState(10);
    const [includeEpfEsi, setIncludeEpfEsi] = useState(false);
    const [invoiceNumber, setInvoiceNumber] = useState<number>(() => {
        const saved = Number(localStorage.getItem('ees_next_invoice_number'));
        return Number.isInteger(saved) && saved > 0 ? saved : 22;
    });
    const [clientGstin, setClientGstin] = useState('');

    // --- FINANCE: GENERATE PAYOUTS LIST ---
    const generateGuardPayouts = async () => {
        const [year, month] = financeMonth.split('-');
        const startDate = new Date(Number(year), Number(month) - 1, 1).toISOString();
        const endDate = new Date(Number(year), Number(month), 0, 23, 59, 59).toISOString();

        const { data: logs } = await supabase.from('attendance_logs')
            .select('guard_id, guards(name)')
            .gte('clock_in_time', startDate)
            .lte('clock_in_time', endDate)
            .in('status', ['clocked_out', 'auto_clocked_out']);

        if (!logs || logs.length === 0) return notify("No completed shifts found for this month.", 'error');

        // Calculate shifts per guard
        const payouts: Record<string, { name: string, shifts: number }> = {};
        logs.forEach((log: any) => {
            if (!payouts[log.guard_id]) payouts[log.guard_id] = { name: log.guards?.name || 'Unknown', shifts: 0 };
            payouts[log.guard_id].shifts += 1;
        });

        let rowsHTML = '';
        let totalCompanyPayout = 0;
        Object.values(payouts).forEach(g => {
            const pay = g.shifts * guardPayRate;
            totalCompanyPayout += pay;
            rowsHTML += `<tr><td style="padding:8px; border:1px solid #ddd;">${g.name}</td><td style="padding:8px; border:1px solid #ddd; text-align:center;">${g.shifts}</td><td style="padding:8px; border:1px solid #ddd; text-align:right;">₹${pay.toFixed(2)}</td></tr>`;
        });

        const win = window.open('', '_blank');
        win?.document.write(`<html><head><title>Guard Payouts - ${financeMonth}</title></head><body style="font-family:sans-serif; padding:40px;"><h2>EAGLE EYE SECURITY - GUARD PAYOUTS</h2><p><strong>Month:</strong> ${financeMonth} | <strong>Rate:</strong> ₹${guardPayRate}/shift</p><table style="width:100%; border-collapse:collapse; margin-top:20px;"><thead><tr style="background:#f3f4f6;"><th style="padding:8px; border:1px solid #ddd; text-align:left;">Guard Name</th><th style="padding:8px; border:1px solid #ddd;">Total Shifts</th><th style="padding:8px; border:1px solid #ddd; text-align:right;">Total Pay</th></tr></thead><tbody>${rowsHTML}</tbody><tfoot><tr><td colspan="2" style="padding:8px; border:1px solid #ddd; text-align:right; font-weight:bold;">Total Company Payout:</td><td style="padding:8px; border:1px solid #ddd; text-align:right; font-weight:bold;">₹${totalCompanyPayout.toFixed(2)}</td></tr></tfoot></table><script>setTimeout(() => { window.print(); window.close(); }, 500);</script></body></html>`);
        win?.document.close();
    };

    // --- FINANCE: GENERATE INVOICE (Registered OR Unregistered) ---
    const generateInvoice = async (isRegistered: boolean) => {
        if (!financeSiteId) return notify("Please select a site for the invoice.", 'error');
        const site = sites.find(s => s.id === financeSiteId);

        const [year, month] = financeMonth.split('-');
        const startDate = new Date(Number(year), Number(month) - 1, 1).toISOString();
        const endDate = new Date(Number(year), Number(month), 0, 23, 59, 59).toISOString();

        const { data: logs } = await supabase.from('attendance_logs')
            .select('id, guard_id')
            .eq('site_id', financeSiteId)
            .gte('clock_in_time', startDate)
            .lte('clock_in_time', endDate)
            .in('status', ['clocked_out', 'auto_clocked_out']);

        const totalShifts = logs?.length || 0;
        if (totalShifts === 0) return notify("No completed shifts found for this site in this month.", 'error');

        const guardIds = Array.from(new Set((logs || []).map((l: any) => l.guard_id).filter(Boolean)));
        const guardCount = guardIds.length;
        const { data: siteAssignments } = await supabase.from('site_assignments')
            .select('guard_id, shift_slot')
            .eq('site_id', financeSiteId);
        const rawSlots = (siteAssignments || [])
            .filter((a: any) => guardIds.includes(a.guard_id))
            .map((a: any) => a.shift_slot)
            .filter(Boolean);
        const shiftOrder: Record<string, number> = { Day: 0, Morning: 1, Night: 2 };
        const uniqueSlots = Array.from(new Set(rawSlots)).sort((a: string, b: string) => (shiftOrder[a] ?? 99) - (shiftOrder[b] ?? 99));
        const shiftLabel = uniqueSlots.length > 0 ? uniqueSlots.join('/') : 'Day/Night';
        const dutySummary = `${shiftLabel} for ${guardCount} ${guardCount === 1 ? 'guard' : 'guards'}`;

        const effectiveRatePerShift = rateBasis === 'monthly30' ? clientBillRate / 30 : clientBillRate;
        const basicTotal = totalShifts * effectiveRatePerShift;

        let epf = 0, esi = 0, subTotal = basicTotal, serviceCharge = 0, taxableValue = 0, gst = 0, grandTotal = 0;

        if (isRegistered) {
            if (includeEpfEsi) {
                epf = basicTotal * 0.13;
                esi = basicTotal * 0.0325;
                subTotal = basicTotal + epf + esi;
            }
            serviceCharge = subTotal * (serviceChargePct / 100);
            taxableValue = subTotal + serviceCharge;
            gst = taxableValue * 0.18;
            grandTotal = taxableValue + gst;
        } else {
            serviceCharge = basicTotal * (serviceChargePct / 100);
            grandTotal = basicTotal + serviceCharge;
        }

        const currentInvoiceNo = invoiceNumber;
        const trimmedClientGstin = clientGstin.trim().toUpperCase();
        const billingMonthLabel = new Date(Number(year), Number(month) - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
        const invoiceDateLabel = new Date().toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric' });
        const safeSiteFile = String(site.name || 'Site').replace(/\s+/g, '_');

        const win = window.open('', '_blank');
        win?.document.write(`<html><head><title>Invoice_${currentInvoiceNo}_${safeSiteFile}</title>
            <style>
                @page { size: A4; margin: 0; }
                * { box-sizing: border-box; }
                body { font-family: Arial, sans-serif; margin: 0; padding: 14mm 16mm; color: #1e293b; min-height: 297mm; display: flex; flex-direction: column; }
                .header { text-align: center; border-bottom: 2px solid #1e293b; padding-bottom: 14px; margin-bottom: 20px; }
                .header h1 { color: #1e293b; margin: 0; font-size: 24px; letter-spacing: 0.5px; }
                .header p { margin: 4px 0 0; font-size: 13px; color: #334155; }
                .title { text-align: center; margin: 0 0 18px; font-size: 16px; letter-spacing: 1px; color: #0f172a; }
                .meta { display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; margin-bottom: 20px; font-size: 13px; line-height: 1.6; }
                table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 13px; }
                th, td { padding: 10px; border: 1px solid #cbd5e1; }
                th { background: #f1f5f9; }
                .totals { width: 320px; margin-left: auto; margin-top: 18px; font-size: 13px; }
                .totals .row { display: flex; justify-content: space-between; padding: 5px 0; }
                .totals .divider { border-bottom: 1px solid #cbd5e1; font-weight: bold; padding-bottom: 6px; margin-bottom: 4px; }
                .totals .grand { margin-top: 8px; font-size: 16px; font-weight: bold; background: #f1f5f9; padding: 10px; border: 1px solid #cbd5e1; }
                .bank-sign { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 40px; font-size: 13px; line-height: 1.6; }
                .footer { margin-top: auto; padding-top: 14px; border-top: 1px solid #cbd5e1; text-align: center; font-size: 12px; color: #475569; }
            </style>
        </head><body>
            <div class="header">
                <h1>EAGLE EYE SECURITY SERVICES</h1>
                <p>Mandi Samiti Road, Majhola, Moradabad, Uttar Pradesh 244001</p>
                ${isRegistered ? '<p style="font-weight:bold; color:#0f172a;">GSTIN: 09AAMFE9107G1Z8</p>' : ''}
            </div>
            <h3 class="title">${isRegistered ? 'TAX INVOICE' : 'PROFORMA INVOICE'}</h3>
            <div class="meta">
                <div>
                    <strong>Bill To:</strong><br/>
                    ${site.name}${site.address ? `<br/>${site.address}` : ''}${isRegistered && trimmedClientGstin ? `<br/><strong>GSTIN:</strong> ${trimmedClientGstin}` : ''}
                </div>
                <div style="text-align:right;">
                    <strong>Invoice No.:</strong> ${currentInvoiceNo}<br/>
                    <strong>Invoice Date:</strong> ${invoiceDateLabel}<br/>
                    <strong>Billing Month:</strong> ${billingMonthLabel}
                </div>
            </div>

            <table>
                <tr>
                    <th style="text-align:left;">Description</th>
                    <th style="text-align:center;">Total Duties</th>
                    <th style="text-align:right;">Rate/Duty</th>
                    <th style="text-align:right;">Amount</th>
                </tr>
                <tr>
                    <td>
                        <strong>Security Guard Duties (${dutySummary})</strong>
                        <div style="font-size:12px; color:#475569; margin-top:3px;">Total Duties: ${totalShifts}${rateBasis === 'monthly30' ? ` &bull; Basic Rate: ₹${clientBillRate.toLocaleString('en-IN')}/30 days` : ''}</div>
                    </td>
                    <td style="text-align:center;">${totalShifts}</td>
                    <td style="text-align:right;">₹${effectiveRatePerShift.toFixed(2)}</td>
                    <td style="text-align:right;">₹${basicTotal.toFixed(2)}</td>
                </tr>
            </table>

            <div class="totals">
                ${isRegistered && includeEpfEsi ? `
                    <div class="row"><span>EPF (13%):</span><span>₹${epf.toFixed(2)}</span></div>
                    <div class="row"><span>ESI (3.25%):</span><span>₹${esi.toFixed(2)}</span></div>
                    <div class="row divider"><span>Sub-Total:</span><span>₹${subTotal.toFixed(2)}</span></div>
                ` : ''}
                <div class="row"><span>Service Charge (${serviceChargePct}%):</span><span>₹${serviceCharge.toFixed(2)}</span></div>
                ${isRegistered ? `
                    <div class="row divider"><span>Taxable Value:</span><span>₹${taxableValue.toFixed(2)}</span></div>
                    <div class="row"><span>CGST (9%):</span><span>₹${(gst / 2).toFixed(2)}</span></div>
                    <div class="row"><span>SGST (9%):</span><span>₹${(gst / 2).toFixed(2)}</span></div>
                ` : ''}
                <div class="row grand"><span>GRAND TOTAL:</span><span>₹${grandTotal.toFixed(2)}</span></div>
            </div>

            <div class="bank-sign">
                <div>
                    <strong>Bank Details:</strong><br/>
                    Account Name: Eagle Eye Security Services<br/>
                    Bank: HDFC Bank<br/>
                    A/C No.: 50200120224831<br/>
                    IFSC Code: HDFC0007265
                </div>
                <div style="text-align:right;">
                    <p style="margin:0 0 38px;">For <strong>Eagle Eye Security Services</strong></p>
                    <p style="margin:0; font-weight:bold;">Authorized Signatory</p>
                </div>
            </div>

            <div class="footer">
                <strong>https://eeyes.tech</strong> &bull; admin.eagleeye@gmail.com &bull; +91-8192005876
            </div>
            <script>setTimeout(() => { window.print(); window.close(); }, 500);</script>
        </body></html>`);
        win?.document.close();

        const nextInvoiceNo = currentInvoiceNo + 1;
        setInvoiceNumber(nextInvoiceNo);
        localStorage.setItem('ees_next_invoice_number', String(nextInvoiceNo));
    };
    return (
        <>
            <PageHeader kicker="Finance" title="Billing" subtitle="Guard payouts and client invoices, worked out from real attendance." />

            <Card title="Billing settings" meta="These apply to both the payout sheet and invoices">
                <div className="grid gap-5 p-5 sm:grid-cols-2 lg:grid-cols-4">
                    <Field label="Billing month">
                        <input type="month" value={financeMonth} onChange={(e) => setFinanceMonth(e.target.value)} className={inputClass} />
                    </Field>
                    <Field label="Guard pay (₹ per shift)">
                        <input type="number" value={guardPayRate} onChange={(e) => setGuardPayRate(Number(e.target.value))} className={inputClass} />
                    </Field>
                    <Field label={rateBasis === 'monthly30' ? 'Client bill (₹ per 30 days)' : 'Client bill (₹ per shift)'}>
                        <input type="number" value={clientBillRate} onChange={(e) => setClientBillRate(Number(e.target.value))} className={inputClass} />
                    </Field>
                    <Field label="Service charge (%)">
                        <input type="number" value={serviceChargePct} onChange={(e) => setServiceChargePct(Number(e.target.value))} className={inputClass} />
                    </Field>
                </div>
                <div className="flex flex-wrap items-end gap-x-6 gap-y-4 border-t border-line bg-paper/50 p-5">
                    <Field label="Next invoice no." className="w-32">
                        <input
                            type="number"
                            min={1}
                            value={invoiceNumber}
                            onChange={(e) => {
                                const val = Math.max(1, parseInt(e.target.value, 10) || 1);
                                setInvoiceNumber(val);
                                localStorage.setItem('ees_next_invoice_number', String(val));
                            }}
                            className={inputClass}
                        />
                    </Field>
                    <Field label="Rate basis" className="w-52">
                        <select value={rateBasis} onChange={(e) => setRateBasis(e.target.value as 'shift' | 'monthly30')} className={inputClass}>
                            <option value="monthly30">Monthly (30 days)</option>
                            <option value="shift">Per shift</option>
                        </select>
                    </Field>
                    <label className="inline-flex h-11 cursor-pointer select-none items-center gap-2.5 text-sm font-medium text-navy">
                        <input type="checkbox" checked={includeEpfEsi} onChange={(e) => setIncludeEpfEsi(e.target.checked)} className="h-4 w-4 accent-[var(--color-navy)]" />
                        Include EPF (13%) &amp; ESI (3.25%) on GST invoice
                    </label>
                </div>
            </Card>

            <div className="mt-6 grid gap-6 md:grid-cols-2">
                <Card title={<span className="flex items-center gap-2"><Users className="h-4 w-4 text-bronze" aria-hidden="true" /> Guard payouts</span>}>
                    <div className="p-5">
                        <p className="text-sm text-mute">Counts the completed shifts of every guard in the billing month and prints a salary sheet at the guard pay rate.</p>
                        <Button className="mt-5 w-full" icon={FileText} onClick={generateGuardPayouts}>Print payout sheet</Button>
                    </div>
                </Card>

                <Card title={<span className="flex items-center gap-2"><Building2 className="h-4 w-4 text-bronze" aria-hidden="true" /> Client invoice</span>}>
                    <div className="space-y-4 p-5">
                        <Field label="Site">
                            <select
                                value={financeSiteId}
                                onChange={(e) => {
                                    const siteId = e.target.value;
                                    setFinanceSiteId(siteId);
                                    setClientGstin(siteId ? localStorage.getItem(`ees_client_gst_${siteId}`) || '' : '');
                                }}
                                className={inputClass}
                            >
                                <option value="">Choose a site</option>
                                {sites.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                            </select>
                        </Field>
                        <Field label="Client GSTIN (optional)">
                            <input
                                type="text"
                                maxLength={15}
                                placeholder="e.g. 09ABCDE1234F1Z5"
                                value={clientGstin}
                                onChange={(e) => {
                                    const val = e.target.value.toUpperCase();
                                    setClientGstin(val);
                                    if (financeSiteId) {
                                        localStorage.setItem(`ees_client_gst_${financeSiteId}`, val);
                                    }
                                }}
                                className={`${inputClass} uppercase placeholder:normal-case`}
                            />
                        </Field>
                        <div className="grid grid-cols-2 gap-2 pt-1">
                            <Button variant="gold" icon={Receipt} onClick={() => generateInvoice(true)} title="GST invoice (optional EPF & ESI)">GST invoice</Button>
                            <Button variant="outline" icon={FileText} onClick={() => generateInvoice(false)} title="Basic rate + service charge only">Non-GST</Button>
                        </div>
                    </div>
                </Card>
            </div>
        </>
    );
}
