import { useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Download, Mail, MessageCircle, Send, CheckCircle2, Pencil, Link2 } from 'lucide-react';
import { Button, Badge, EmptyState } from '../../components/ui';
import { InvoiceBuilderModal } from './InvoiceBuilderModal';
import { useInvoiceStore, useCompanyStore, useUIStore } from '../../store';
import { formatCurrency, formatDate, effectiveStatus } from '../../utils';

export function InvoiceDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const invoice = useInvoiceStore((s) => s.invoices.find((i) => i.id === id));
  const markSent = useInvoiceStore((s) => s.markSent);
  const markPaid = useInvoiceStore((s) => s.markPaid);
  const company = useCompanyStore((s) => s.company);
  const prefs = useCompanyStore((s) => s.preferences);
  const toast = useUIStore((s) => s.toast);
  const previewRef = useRef(null);
  const [editOpen, setEditOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  if (!invoice) {
    return <EmptyState headline="Invoice not found" actionLabel="Back to Invoices" onAction={() => navigate('/invoices')} />;
  }

  const fmt = (n) => formatCurrency(n, prefs.locale, prefs.currencySymbol);
  const eff = effectiveStatus(invoice);
  const accent = company.invoiceAccent || '#1A3557';

  const downloadPdf = async () => {
    setExporting(true);
    try {
      const [{ default: html2canvas }, { default: jsPDF }] = await Promise.all([
        import('html2canvas'),
        import('jspdf'),
      ]);
      const canvas = await html2canvas(previewRef.current, { scale: 2, backgroundColor: '#ffffff' });
      const img = canvas.toDataURL('image/png');
      const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
      const pageW = pdf.internal.pageSize.getWidth();
      const imgH = (canvas.height * pageW) / canvas.width;
      pdf.addImage(img, 'PNG', 0, 0, pageW, imgH);
      const safeName = (invoice.clientName || 'client').replace(/[^a-z0-9]+/gi, '_');
      pdf.save(`${invoice.id}_${safeName}.pdf`);
      toast('PDF downloaded', { type: 'success' });
    } catch {
      toast('PDF export failed', { type: 'error' });
    } finally {
      setExporting(false);
    }
  };

  const emailBody = `Hi ${invoice.clientName},%0D%0A%0D%0APlease find attached invoice ${invoice.id} for ${fmt(invoice.total)}, due on ${formatDate(invoice.due, prefs.dateFormat)}.%0D%0A%0D%0A(Note: please download and attach the PDF before sending — mail links cannot attach files automatically.)%0D%0A%0D%0AThank you,%0D%0A${company.businessName || ''}`;
  const sendEmail = () => {
    window.location.href = `mailto:${invoice.clientEmail}?subject=${encodeURIComponent(
      `Invoice ${invoice.id} — ${fmt(invoice.total)} due ${formatDate(invoice.due, prefs.dateFormat)}`
    )}&body=${emailBody}`;
  };

  const sendWhatsApp = () => {
    const msg = encodeURIComponent(
      `Hi ${invoice.clientName}! 🐾 Here's your invoice ${invoice.id} for ${fmt(invoice.total)}, due ${formatDate(invoice.due, prefs.dateFormat)}. Please let me know if you have any questions. Thank you!`
    );
    window.open(`https://wa.me/?text=${msg}`, '_blank', 'noopener');
  };

  const copyLink = () => {
    // Placeholder for the future web-hosted invoice link (V1 is local-only)
    navigator.clipboard?.writeText(`${window.location.href}`);
    toast('Link copied (web-hosted invoices coming in a future version)', { type: 'info' });
  };

  return (
    <div>
      <button onClick={() => navigate('/invoices')} className="mb-4 inline-flex items-center gap-1.5 text-[13px] text-txt-secondary hover:text-accent">
        <ArrowLeft size={15} strokeWidth={1.5} /> Invoices
      </button>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h1 className="font-mono text-[22px] font-bold">{invoice.id}</h1>
        <motion.div key={eff} initial={{ scale: 0.8 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 15 }}>
          <Badge status={eff} />
        </motion.div>
        <div className="ml-auto flex flex-wrap gap-2">
          {invoice.status === 'draft' && (
            <>
              <Button variant="secondary" onClick={() => setEditOpen(true)}>
                <Pencil size={15} strokeWidth={1.5} /> Edit
              </Button>
              <Button onClick={() => { markSent(invoice.id); toast('Invoice marked as sent ✈️', { type: 'success' }); }}>
                <Send size={15} strokeWidth={1.5} /> Mark as Sent
              </Button>
            </>
          )}
          {(eff === 'sent' || eff === 'overdue') && (
            <Button onClick={() => { markPaid(invoice.id); toast('Invoice marked as paid 🎉', { type: 'success' }); }}>
              <CheckCircle2 size={15} strokeWidth={1.5} /> Mark as Paid
            </Button>
          )}
          <Button variant="secondary" onClick={downloadPdf} disabled={exporting}>
            <Download size={15} strokeWidth={1.5} /> {exporting ? 'Exporting…' : 'Download PDF'}
          </Button>
          <Button variant="secondary" onClick={sendEmail}>
            <Mail size={15} strokeWidth={1.5} /> Email
          </Button>
          <Button variant="secondary" onClick={sendWhatsApp}>
            <MessageCircle size={15} strokeWidth={1.5} /> WhatsApp
          </Button>
          <Button variant="ghost" onClick={copyLink} aria-label="Copy invoice link">
            <Link2 size={15} strokeWidth={1.5} />
          </Button>
        </div>
      </div>

      {/* Invoice preview — exact print output, always light theme */}
      <div className="overflow-x-auto">
        <div ref={previewRef} className="mx-auto min-w-[640px] max-w-3xl bg-white p-10 text-[#0F1923] shadow-lg" style={{ fontFamily: '"IBM Plex Sans", sans-serif' }}>
          <div className="mb-8 flex items-start justify-between border-b-4 pb-6" style={{ borderColor: accent }}>
            <div>
              {company.logo ? (
                <img src={company.logo} alt="Company logo" className="mb-2 h-14 object-contain" />
              ) : (
                <div className="text-[24px] font-bold" style={{ color: accent }}>
                  {company.businessName || 'PawSuite'}
                </div>
              )}
              {company.tradingName && <div className="text-[13px] text-[#4A5568]">t/a {company.tradingName}</div>}
              <div className="mt-1 whitespace-pre-line text-[12px] text-[#4A5568]">
                {[company.address, company.email, company.phone].filter(Boolean).join('\n')}
              </div>
              {company.vatNumber && <div className="text-[12px] text-[#4A5568]">VAT No: {company.vatNumber}</div>}
              {company.regNumber && <div className="text-[12px] text-[#4A5568]">Reg No: {company.regNumber}</div>}
            </div>
            <div className="text-right">
              <div className="text-[28px] font-bold tracking-wide" style={{ color: accent }}>
                INVOICE
              </div>
              <div className="mt-1 font-mono text-[14px]">{invoice.id}</div>
              <div className="mt-2 text-[12px] text-[#4A5568]">
                Issued: {formatDate(invoice.date, prefs.dateFormat)}
                <br />
                Due: {formatDate(invoice.due, prefs.dateFormat)}
              </div>
            </div>
          </div>

          <div className="mb-8">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[#8A95A3]">Billed To</div>
            <div className="mt-1 text-[16px] font-semibold">{invoice.clientName}</div>
            {invoice.clientEmail && <div className="text-[12px] text-[#4A5568]">{invoice.clientEmail}</div>}
            {invoice.clientAddress && <div className="text-[12px] text-[#4A5568]">{invoice.clientAddress}</div>}
          </div>

          <table className="mb-6 w-full border-collapse text-[13px]">
            <thead>
              <tr style={{ backgroundColor: accent, color: '#fff' }}>
                <th className="px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wide">Description</th>
                <th className="px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wide">Date</th>
                <th className="px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wide">Time</th>
                <th className="px-3 py-2 text-right text-[11px] font-semibold uppercase tracking-wide">Qty</th>
                <th className="px-3 py-2 text-right text-[11px] font-semibold uppercase tracking-wide">Rate</th>
                <th className="px-3 py-2 text-right text-[11px] font-semibold uppercase tracking-wide">Amount</th>
              </tr>
            </thead>
            <tbody>
              {invoice.lines.map((l, i) => (
                <tr key={l.id} style={{ backgroundColor: i % 2 ? '#F7F8FA' : '#fff' }}>
                  <td className="px-3 py-2.5">{l.description}</td>
                  <td className="px-3 py-2.5 font-mono text-[12px]">{l.date ? formatDate(l.date, prefs.dateFormat) : ''}</td>
                  <td className="px-3 py-2.5 font-mono text-[12px]">
                    {l.startTime && l.endTime ? `${l.startTime}–${l.endTime}` : ''}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono">{l.qty}</td>
                  <td className="px-3 py-2.5 text-right font-mono">{fmt(l.rate)}</td>
                  <td className="px-3 py-2.5 text-right font-mono">{fmt((Number(l.qty) || 0) * (Number(l.rate) || 0))}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mb-8 flex justify-end">
            <div className="w-64 space-y-1 text-[13px]">
              <div className="flex justify-between">
                <span className="text-[#4A5568]">Subtotal</span>
                <span className="font-mono">{fmt(invoice.sub)}</span>
              </div>
              {invoice.vatRate > 0 && (
                <div className="flex justify-between">
                  <span className="text-[#4A5568]">VAT ({invoice.vatRate}%)</span>
                  <span className="font-mono">{fmt(invoice.vatAmt)}</span>
                </div>
              )}
              <div className="flex justify-between border-t-2 pt-2 text-[18px] font-bold" style={{ borderColor: accent }}>
                <span>Total Due</span>
                <span className="font-mono">{fmt(invoice.total)}</span>
              </div>
            </div>
          </div>

          {invoice.notes && (
            <div className="mb-6 rounded-lg bg-[#F7F8FA] p-4 text-[12px] text-[#4A5568]">
              <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[#8A95A3]">Notes</div>
              <div className="whitespace-pre-line">{invoice.notes}</div>
            </div>
          )}

          <div className="border-t pt-4 text-center text-[11px] text-[#8A95A3]" style={{ borderColor: '#E2E5EA' }}>
            {company.businessName || 'PawSuite'} · Generated with PawSuite
          </div>
        </div>
      </div>

      <InvoiceBuilderModal open={editOpen} onClose={() => setEditOpen(false)} invoice={invoice} />
    </div>
  );
}
