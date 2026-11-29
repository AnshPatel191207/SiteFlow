import { Platform } from 'react-native';
import { api } from './api';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import { Booking, Invoice, Site } from '../types';
import { amountInWords, fmtDate, fmtMoney, todayStr, toDDMMYYYY } from '../utils/format';

export const COMPANY = {
  name: 'SiteFlow Constructions Pvt. Ltd.',
  address: '4th Floor, Meridian Towers, MG Road, Bengaluru 560001',
  gstin: '29ABCDE1234F1Z5',
  phone: '+91 80 4123 5678',
  email: 'accounts@siteflow.app',
};

const baseStyle = `
  <style>
    * { box-sizing: border-box; font-family: -apple-system, 'Helvetica Neue', Arial, sans-serif; }
    body { color: #0F172A; margin: 0; padding: 32px; font-size: 13px; line-height: 1.55; }
    .brand { font-size: 22px; font-weight: 800; color: #0284C7; }
    .muted { color: #64748B; }
    .right { text-align: right; }
    .row { display: flex; justify-content: space-between; align-items: flex-start; }
    .divider { height: 2px; background: #0284C7; margin: 18px 0; border-radius: 2px; }
    .hairline { height: 1px; background: #E2E8F0; margin: 14px 0; }
    table { width: 100%; border-collapse: collapse; margin-top: 10px; }
    th { background: #EAF4FF; text-align: left; padding: 10px; font-size: 12px; color: #0F172A; }
    td { padding: 10px; border-bottom: 1px solid #E2E8F0; font-size: 12px; }
    .totrow td { border: none; padding: 4px 10px; }
    .grand { font-size: 16px; font-weight: 800; color: #0284C7; }
    .box { border: 1px solid #E2E8F0; border-radius: 12px; padding: 16px; }
    h1.title { font-size: 20px; font-weight: 800; margin: 0 0 4px; letter-spacing: 0.5px; }
    .sign { margin-top: 60px; display: flex; justify-content: space-between; }
    .sign div { width: 45%; border-top: 1px solid #94A3B8; padding-top: 6px; font-size: 12px; }
    .clause { margin: 10px 0; }
    .fill { font-weight: 700; color: #0F172A; border-bottom: 1px dotted #94A3B8; }
    .pill { display: inline-block; background: #EAF4FF; color: #0284C7; padding: 3px 10px; border-radius: 999px; font-weight: 700; font-size: 11px; }
  </style>
`;

function header(): string {
  return `
    <div class="row">
      <div>
        <div class="brand">${COMPANY.name}</div>
        <div class="muted">${COMPANY.address}</div>
        <div class="muted">GSTIN: ${COMPANY.gstin} • ${COMPANY.phone}</div>
      </div>
    </div>`;
}

export async function previewHtml(
  html: string,
  fileName?: string,
  options?: { width?: number; height?: number },
): Promise<void> {
  showDocumentPreview({
    html, title: fileName || 'Document', share: async () => {
      await shareNativePdf(html, fileName, options);
    }
  });
}

async function shareNativePdf(html: string, fileName?: string, options?: { width?: number; height?: number }) {
  const { uri, base64 } = await Print.printToFileAsync({
    html,
    base64: true,
    ...(options?.width ? { width: options.width } : {}),
    ...(options?.height ? { height: options.height } : {}),
  });
  let shareUri = uri;

  if (base64 && FileSystem.cacheDirectory) {
    try {
      const cleanName = (fileName || `document_${Date.now()}`).replace(/[^a-zA-Z0-9.\-_]/g, '_');
      const fullName = cleanName.toLowerCase().endsWith('.pdf') ? cleanName : `${cleanName}.pdf`;
      const targetUri = `${FileSystem.cacheDirectory}${fullName}`;
      await FileSystem.writeAsStringAsync(targetUri, base64, {
        encoding: FileSystem.EncodingType.Base64,
      });
      shareUri = targetUri;
    } catch (err) {
      console.warn('Failed to cache PDF file, falling back to original uri:', err);
    }
  }

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(shareUri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
  } else {
    await Print.printAsync({ uri: shareUri });
  }
}

export async function exportHtmlAsWord(html: string, fileName: string): Promise<void> {
  const cleanName = (fileName || `document_${Date.now()}`).replace(/[^a-zA-Z0-9.\-_]/g, '_');
  const fullName = cleanName.toLowerCase().endsWith('.doc') ? cleanName : `${cleanName}.doc`;
  const wordHtml = html.replace(
    /<html[^>]*>/i,
    '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">',
  );

  if (Platform.OS === 'web') {
    const blob = new Blob(['\ufeff', wordHtml], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fullName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return;
  }

  if (!FileSystem.cacheDirectory) {
    throw new Error('File cache directory is unavailable.');
  }
  const targetUri = `${FileSystem.cacheDirectory}${fullName}`;
  await FileSystem.writeAsStringAsync(targetUri, '\ufeff' + wordHtml, {
    encoding: FileSystem.EncodingType.UTF8,
  });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(targetUri, {
      mimeType: 'application/msword',
      UTI: 'com.microsoft.word.doc',
    });
  }
}

import { receiptArtwork } from '../constants/receiptArtwork';
import { showDocumentPreview } from './documentPreview';
import { validateMobile } from '../utils/phone';

export interface ReceiptData {
  date?: string;
  receiptNo?: string;
  buyerName?: string;
  unitRef?: string;
  amount?: number;
  amountWords?: string;
  paymentMode?: string;
  bankName?: string;
  bankBranch?: string;
  txDate?: string;
  chequeDate?: string;
}

export function generateReceiptHtml(data: ReceiptData): string {
  const {
    date = toDDMMYYYY(todayStr()),
    receiptNo = '01',
    buyerName = '',
    amount = 0,
    amountWords = '',
    paymentMode = '',
    bankName = '',
    bankBranch = '',
    txDate = '',
    chequeDate = '',
  } = data || {};

  const effectiveChequeDate = chequeDate || txDate || date;
  const numAmt = Number(amount) || 0;
  const formattedAmount = numAmt > 0 ? numAmt.toLocaleString('en-IN') : '';
  const finalWords = amountWords || (numAmt > 0 ? amountInWords(numAmt) : '');
  const cleanPaymentMode = (paymentMode || '')
    .replace(/^(?:upi|cheque|bank|cash|rtgs|neft|imps|draft)\s*[:\-]?\s*/i, '')
    .replace(/^(?:ref|ref\s*no\.?|reference)\s*[:\-]?\s*/i, '')
    .trim();

  const escape = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const namesFontSize = buyerName.length > 70 ? 13 : buyerName.length > 45 ? 15 : 18;
  const namesLineHeight = buyerName.length > 70 ? 36 : buyerName.length > 45 ? 40 : 47;
  // Positions are in the original letterhead's 1200 × 777 coordinate space.
  const field = (x: number, baseline: number, width: number, value: string) =>
    `<div class="field" style="left:${x}px;top:${baseline - 23}px;width:${width}px;font-size:${Math.min(18, width / Math.max(value.length, 1) * 1.65)}px">${escape(value)}</div>`;
  return `<!doctype html><html><head><meta charset="utf-8"><title>Receipt ${escape(receiptNo)}</title>
    <style>@page{size:8.5in 5.5in;margin:0}*{box-sizing:border-box}html,body{margin:0}
    body{font:18px Arial,sans-serif;color:#211e20}.sheet{width:8.5in;height:5.5in;overflow:hidden}
    .paper{position:relative;width:1200px;height:776.47px;transform:scale(.68);transform-origin:0 0}
    img{position:absolute;width:100%;height:100%}.field{position:absolute;line-height:23px;white-space:nowrap}
    .names{position:absolute;left:201px;top:318px;width:898px;overflow-wrap:anywhere}
    .names:before{content:'';float:left;width:333px;height:46px}
    .branch{position:absolute;left:200px;top:557px;font-size:17px}
    </style></head><body><div class="sheet"><div class="paper"><img alt="" src="${receiptArtwork}">
    ${field(261, 306, 168, date)}${field(898, 306, 200, receiptNo)}
    <div class="names" style="font-size:${namesFontSize}px;line-height:${namesLineHeight}px">${escape(buyerName)}</div>
    ${field(381, 448, 716, finalWords)}${field(530, 500, 567, cleanPaymentMode)}
    ${field(315, 547, 598, bankName)}${field(978, 547, 120, effectiveChequeDate)}
    <span class="branch">Bank branch :</span>${field(315, 577, 494, bankBranch)}
    ${field(263, 644, 264, formattedAmount ? formattedAmount + '/-' : '')}
    </div></div></body></html>`;
}

export async function previewReceiptPdf(data: ReceiptData): Promise<void> {
  const html = generateReceiptHtml(data);
  const safeNumber = (data.receiptNo || 'receipt').replace(/[^a-zA-Z0-9_-]/g, '_');
  await previewHtml(html, `Receipt_${safeNumber}`, { width: 612, height: 396 });
}

export function receiptNumber(unitOrSerial?: string | number, maybeSerial?: number): string {
  let num = 1;
  if (typeof unitOrSerial === 'number') {
    num = unitOrSerial;
  } else if (typeof maybeSerial === 'number') {
    num = maybeSerial;
  } else if (typeof unitOrSerial === 'string') {
    const trimmed = unitOrSerial.trim();
    if (/^\d+$/.test(trimmed)) {
      num = parseInt(trimmed, 10);
    } else if (trimmed.includes('-')) {
      const parts = trimmed.split('-');
      const last = parts[parts.length - 1];
      if (/^\d+$/.test(last)) num = parseInt(last, 10);
    }
  }
  return num < 10 ? `0${num}` : `${num}`;
}

export async function previewPaymentReceiptPdf(
  payment: Payment,
  booking: Booking,
  site?: Site,
  customOverrides?: Partial<ReceiptData>,
): Promise<void> {
  const numAmt = Number(payment.amount) || 0;
  const recNo = receiptNumber(payment.receiptSerial || 1);

  const refValue = (payment.refNo || payment.note || '')
    .replace(/^(?:ref|ref\s*no\.?|reference)\s*[:\-]?\s*/i, '')
    .trim();

  const allNames = [booking.buyerName, ...(booking.jointBuyers || []).map((j) => j.name)].filter(Boolean);
  const buyerDisplayName = allNames.length > 0 ? allNames.join(' / ') : booking.buyerName;

  const receiptData: ReceiptData = {
    date: toDDMMYYYY(payment.date || todayStr()),
    receiptNo: recNo,
    buyerName: buyerDisplayName,
    amount: numAmt,
    amountWords: amountInWords(numAmt),
    paymentMode: refValue,
    bankName: payment.bankName || (payment.note?.includes('Bank') ? payment.note : ''),
    bankBranch: payment.bankBranch || '',
    txDate: toDDMMYYYY(payment.chequeDate || payment.date || todayStr()),
    chequeDate: toDDMMYYYY(payment.chequeDate || payment.date || todayStr()),
    ...customOverrides,
  };
  const html = generateReceiptHtml(receiptData);
  const safeNumber = (receiptData.receiptNo || 'receipt').replace(/[^a-zA-Z0-9_-]/g, '_');
  await previewHtml(html, `Receipt_${safeNumber}`, { width: 612, height: 396 });
}

export async function previewInvoicePdf(
  invoice: Invoice,
  booking: Booking,
  site?: Site,
  payment?: Payment,
  customOverrides?: Partial<ReceiptData>,
): Promise<void> {
  const numAmt = payment?.amount || invoice.total || booking.amount || 0;
  const allNames = [booking.buyerName, ...(booking.jointBuyers || []).map((j) => j.name)].filter(Boolean);
  const buyerDisplayName = allNames.length > 0 ? allNames.join(' / ') : booking.buyerName;

  const refValue = (payment?.refNo || payment?.note || '')
    .replace(/^(?:ref|ref\s*no\.?|reference)\s*[:\-]?\s*/i, '')
    .trim();

  const receiptData: ReceiptData = {
    date: fmtDate(invoice.date || todayStr()),
    receiptNo: invoice.number || receiptNumber(payment?.receiptSerial || 1),
    buyerName: buyerDisplayName,
    amount: numAmt,
    amountWords: invoice.amountInWords || amountInWords(numAmt),
    paymentMode: refValue,
    bankName: payment?.bankName || (payment?.note?.includes('Bank') ? payment.note : 'State Bank of India / HDFC Bank'),
    bankBranch: payment?.bankBranch || '',
    txDate: fmtDate(payment?.date || invoice.date || todayStr()),
    ...customOverrides,
  };
  const html = generateReceiptHtml(receiptData);
  const safeNumber = (receiptData.receiptNo || 'doc').replace(/[^a-zA-Z0-9_-]/g, '_');
  await previewHtml(html, `Receipt_${safeNumber}`, { width: 612, height: 396 });
}

import {
  buildDocContext,
  generateBanakhatHtml,
  generateSaleDeedHtml,
  DocContextData,
  DocBuyerParty,
} from '../utils/gujaratiLegalDocs';
import { FlatShopInventory, Payment } from '../types';

export async function printProofDocument(
  title: string,
  dataUrlOrUri: string,
  subtext?: string,
): Promise<void> {
  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <title>${title}</title>
  <style>
    @page { size: A4 portrait; margin: 15mm; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; margin: 0; padding: 24px; color: #1e293b; }
    .header { border-bottom: 2px solid #0284c7; padding-bottom: 12px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-end; }
    .title { font-size: 20px; font-weight: 800; color: #0f172a; }
    .subtext { font-size: 13px; color: #64748b; margin-top: 4px; }
    .badge { background: #e0f2fe; color: #0284c7; font-size: 12px; font-weight: 700; padding: 4px 10px; border-radius: 9999px; }
    .proof-container { display: flex; justify-content: center; align-items: center; border: 1.5px dashed #94a3b8; border-radius: 12px; padding: 20px; background: #f8fafc; min-height: 520px; }
    .proof-img { max-width: 100%; max-height: 820px; object-fit: contain; border-radius: 6px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); }
    .footer { margin-top: 36px; font-size: 11px; color: #94a3b8; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 12px; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="title">${title}</div>
      ${subtext ? `<div class="subtext">${subtext}</div>` : ''}
    </div>
    <div class="badge">LEGAL PROOF ATTACHMENT</div>
  </div>
  <div class="proof-container">
    <img class="proof-img" src="${dataUrlOrUri}" alt="${title}" />
  </div>
  <div class="footer">
    SiteFlow Customer Verification & Legal Attachment Proof • Printed on ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' })}
  </div>
</body>
</html>`;
  await previewHtml(html, title.replace(/[^a-zA-Z0-9_-]/g, '_'), { width: 595, height: 842 });
}

export async function previewAgreementPdf(
  booking: Booking,
  site?: Site,
  unitOverride?: FlatShopInventory,
  customPayments?: Payment[],
  customOverrides?: {
    buyerName?: string;
    buyerNameEnglish?: string;
    buyerPan?: string;
    buyerAge?: string;
    buyerOccupation?: string;
    buyerReligion?: string;
    buyerAddress?: string;
    jointBuyers?: DocBuyerParty[];
    agreementNo?: string;
    agreementDate?: string;
  },
  format: 'pdf' | 'word' = 'pdf',
): Promise<void> {
  validateMobile(booking.buyerPhone);
  const payments = customPayments ?? (booking.id.startsWith('temp-') ? [] : (await api.getPayments(booking.id)).payments);
  const ctx = buildDocContext(booking, site, unitOverride, payments, customOverrides);
  const html = generateBanakhatHtml(ctx);
  const safeBuyer = (ctx.buyerName || 'buyer').replace(/[^a-zA-Z0-9_\u0A80-\u0AFF-]/g, '_');
  const safeUnit = (ctx.unitNo || 'unit').replace(/[^a-zA-Z0-9_\u0A80-\u0AFF-]/g, '_');
  if (format === 'word') {
    await exportHtmlAsWord(html, `Banakhat_${safeUnit}_${safeBuyer}`);
  } else {
    await previewHtml(html, `Banakhat_${safeUnit}_${safeBuyer}`, { width: 612, height: 1008 });
  }
}

export async function previewDeedPdf(
  booking: Booking,
  site?: Site,
  unitOverride?: FlatShopInventory,
  customPayments?: Payment[],
  customOverrides?: {
    buyerName?: string;
    buyerNameEnglish?: string;
    buyerPan?: string;
    buyerAge?: string;
    buyerOccupation?: string;
    buyerReligion?: string;
    buyerAddress?: string;
    jointBuyers?: DocBuyerParty[];
    agreementNo?: string;
    agreementDate?: string;
  },
  format: 'pdf' | 'word' = 'pdf',
): Promise<void> {
  validateMobile(booking.buyerPhone);
  const payments = customPayments ?? (booking.id.startsWith('temp-') ? [] : (await api.getPayments(booking.id)).payments);
  const ctx = buildDocContext(booking, site, unitOverride, payments, customOverrides);
  const html = generateSaleDeedHtml(ctx);
  const safeBuyer = (ctx.buyerName || 'buyer').replace(/[^a-zA-Z0-9_\u0A80-\u0AFF-]/g, '_');
  const safeUnit = (ctx.unitNo || 'unit').replace(/[^a-zA-Z0-9_\u0A80-\u0AFF-]/g, '_');
  if (format === 'word') {
    await exportHtmlAsWord(html, `Sale_Deed_${safeUnit}_${safeBuyer}`);
  } else {
    await previewHtml(html, `Sale_Deed_${safeUnit}_${safeBuyer}`, { width: 612, height: 1008 });
  }
}

async function resolveUnitBooking(fallback: Booking, buyerName?: string, buyerPhone?: string) {
  const { bookings } = await api.getBookings(fallback.siteId);
  const matches = bookings.filter(b => b.status !== 'cancelled' && b.unitRef.trim().toLowerCase() === fallback.unitRef.trim().toLowerCase());
  const candidates = matches.length > 1 && buyerName
    ? matches.filter(b => b.buyerName.trim().toLowerCase() === buyerName.trim().toLowerCase()) : matches;
  if (matches.length && candidates.length !== 1) throw new Error('Select the intended booking in Sales to preview its payment history.');
  const booking = candidates[0] || fallback;
  return { ...booking, buyerName: buyerName || booking.buyerName, buyerPhone: buyerPhone || booking.buyerPhone };
}

export async function previewUnitAgreementPdf(
  unit: FlatShopInventory,
  site?: Site,
  customOverrides?: {
    buyerName?: string;
    buyerNameEnglish?: string;
    buyerPhone?: string;
    buyerPan?: string;
    buyerAge?: string;
    buyerOccupation?: string;
    buyerReligion?: string;
    buyerAddress?: string;
    amount?: number;
    tokenAmount?: number;
    jointBuyers?: DocBuyerParty[];
  },
): Promise<void> {
  const dummyBooking: Booking = {
    id: `temp-${unit.id}`,
    siteId: unit.siteId || site?.id || 'site-santora',
    buyerName: customOverrides?.buyerName || '....................................',
    buyerNameEnglish: customOverrides?.buyerNameEnglish || '',
    buyerPhone: customOverrides?.buyerPhone || '',
    unitRef: unit.unitNo,
    amount: customOverrides?.amount ?? unit.saleDeedAmount ?? 0,
    tokenAmount: customOverrides?.tokenAmount ?? 0,
    status: 'booked',
    createdBy: '',
    collected: 0,
    createdAt: new Date().toISOString(),
  };
  await previewAgreementPdf(await resolveUnitBooking(dummyBooking, customOverrides?.buyerName, customOverrides?.buyerPhone), site, unit, undefined, customOverrides);
}

export async function previewUnitDeedPdf(
  unit: FlatShopInventory,
  site?: Site,
  customOverrides?: {
    buyerName?: string;
    buyerNameEnglish?: string;
    buyerPhone?: string;
    buyerPan?: string;
    buyerAge?: string;
    buyerOccupation?: string;
    buyerReligion?: string;
    buyerAddress?: string;
    amount?: number;
    tokenAmount?: number;
    jointBuyers?: DocBuyerParty[];
  },
): Promise<void> {
  const dummyBooking: Booking = {
    id: `temp-${unit.id}`,
    siteId: unit.siteId || site?.id || 'site-santora',
    buyerName: customOverrides?.buyerName || '....................................',
    buyerNameEnglish: customOverrides?.buyerNameEnglish || '',
    buyerPhone: customOverrides?.buyerPhone || '',
    unitRef: unit.unitNo,
    amount: customOverrides?.amount ?? unit.saleDeedAmount ?? 0,
    tokenAmount: customOverrides?.tokenAmount ?? 0,
    status: 'booked',
    createdBy: '',
    collected: 0,
    createdAt: new Date().toISOString(),
  };
  await previewDeedPdf(await resolveUnitBooking(dummyBooking, customOverrides?.buyerName, customOverrides?.buyerPhone), site, unit, undefined, customOverrides);
}

