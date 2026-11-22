import { Booking, FlatShopInventory, Payment, Site } from './types';
import santoraInventoryData from './data/santoraInventory.json';

// Gujarati Numerals Converter
export function toGujaratiDigits(input: number | string): string {
  const gujDigits = ['૦', '૧', '૨', '૩', '૪', '૫', '૬', '૭', '૮', '૯'];
  return String(input).replace(/[0-9]/g, (d) => gujDigits[parseInt(d, 10)]);
}

// Convert amount in number to Gujarati words (Indian Numbering System)
const GUJ_ONES = [
  '',
  'એક',
  'બે',
  'ત્રણ',
  'ચાર',
  'પાંચ',
  'છ',
  'સાત',
  'આઠ',
  'નવ',
  'દસ',
  'અગિયાર',
  'બાર',
  'તેર',
  'ચૌદ',
  'પંદર',
  'સોળ',
  'સત્તર',
  'અઢાર',
  'ઓગણીસ',
  'વીસ',
  'એકવીસ',
  'બાવીસ',
  'ત્રેવીસ',
  'ચોવીસ',
  'પચ્ચીસ',
  'છવ્વીસ',
  'સત્તાવીસ',
  'અઠ્ઠાવીસ',
  'ઓગણત્રીસ',
  'ત્રીસ',
  'એકત્રીસ',
  'બત્રીસ',
  'તેત્રીસ',
  'ચોત્રીસ',
  'પાંત્રીસ',
  'છત્રીસ',
  'સાડત્રીસ',
  'અડત્રીસ',
  'ઓગણચાલીસ',
  'ચાલીસ',
  'એકતાલીસ',
  'બેતાલીસ',
  'તેતાલીસ',
  'ચુમ્માલીસ',
  'પિસ્તાલીસ',
  'છેતાલીસ',
  'સુડતાલીસ',
  'અડતાલીસ',
  'ઓગણપચાસ',
  'પચાસ',
  'એકાવન',
  'બાવન',
  'ત્રેપન',
  'ચોપન',
  'પંચાવન',
  'છપ્પન',
  'સત્તાવન',
  'અઠ્ઠાવન',
  'ઓગણસાઠ',
  'સાઠ',
  'એકસઠ',
  'બાસઠ',
  'ત્રએસઠ',
  'ચોસઠ',
  'પાંસઠ',
  'છાસઠ',
  'સડસઠ',
  'અડસઠ',
  'અગણોત્તેર',
  'સિત્તેર',
  'એક્યોતેર',
  'બોતેર',
  'તેરોતેર',
  'ચુમોતેર',
  'પંચોતેર',
  'છોતેર',
  'સિત્તોતેર',
  'ઇઠ્ઠોતેર',
  'ઓગણાએંસી',
  'એંસી',
  'એક્યાસી',
  'બ્યાસી',
  'ત્યાસી',
  'ચોર્યાસી',
  'પંચાસી',
  'છ્યાસી',
  'સિત્યાસી',
  'અઠ્યાસી',
  'નેવ્યાસી',
  'નેવું',
  'એકાણું',
  'બાણું',
  'ત્રાણું',
  'ચોરાણું',
  'પંચાણું',
  'છન્નું',
  'સત્તાણું',
  'અઠ્ઠાણું',
  'નવાણું',
];

export function amountInWordsGujarati(num: number): string {
  if (!num || num <= 0) return 'શૂન્ય';
  const n = Math.floor(num);

  const crore = Math.floor(n / 10000000);
  const lakh = Math.floor((n % 10000000) / 100000);
  const thousand = Math.floor((n % 100000) / 1000);
  const hundred = Math.floor((n % 1000) / 100);
  const rest = n % 100;

  const parts: string[] = [];

  if (crore > 0) {
    parts.push(`${GUJ_ONES[crore] || crore} કરોડ`);
  }
  if (lakh > 0) {
    parts.push(`${GUJ_ONES[lakh] || lakh} લાખ`);
  }
  if (thousand > 0) {
    parts.push(`${GUJ_ONES[thousand] || thousand} હજાર`);
  }
  if (hundred > 0) {
    parts.push(`${GUJ_ONES[hundred] || hundred} સો`);
  }
  if (rest > 0) {
    parts.push(`${GUJ_ONES[rest] || rest}`);
  }

  return parts.join(' ').trim();
}

export function formatFloorGujarati(floorStr?: string): string {
  if (!floorStr) return 'પ્રથમ માળ';
  const f = floorStr.toLowerCase();
  if (f.includes('ground')) return 'ગ્રાઉન્ડ ફલોર';
  if (f.includes('1st') || f.includes('first')) return 'પ્રથમ માળ';
  if (f.includes('2nd') || f.includes('second')) return 'બીજો માળ';
  if (f.includes('3rd') || f.includes('third')) return 'ત્રીજો માળ';
  if (f.includes('4th') || f.includes('fourth')) return 'ચોથો માળ';
  if (f.includes('5th') || f.includes('fifth')) return 'પાંચમો માળ';
  if (f.includes('6th') || f.includes('sixth')) return 'છઠ્ઠો માળ';
  if (f.includes('7th') || f.includes('seventh')) return 'સાતમો માળ';
  if (f.includes('8th') || f.includes('eighth')) return 'આઠમો માળ';
  if (f.includes('9th') || f.includes('ninth')) return 'નવમો માળ';
  if (f.includes('10th') || f.includes('tenth')) return 'દસમો માળ';
  if (f.includes('11th') || f.includes('eleventh')) return 'અગિયારમો માળ';
  if (f.includes('12th') || f.includes('twelfth')) return 'બારમો માળ';
  if (f.includes('13th') || f.includes('thirteenth')) return 'તેરમો માળ';
  return floorStr;
}

export interface DocBuyerParty {
  name: string;
  nameEnglish?: string;
  pan?: string;
  age?: string;
  occupation?: string;
  religion?: string;
  address?: string;
}

export interface DocContextData {
  buyerName: string;
  buyerNameEnglish?: string;
  buyerPhone: string;
  buyerPan?: string;
  buyerAge?: string;
  buyerOccupation?: string;
  buyerReligion?: string;
  buyerAddress?: string;
  jointBuyers?: DocBuyerParty[];
  agreementNo?: string;
  agreementDateStr?: string;
  unitNo: string;
  block: string;
  floor: string;
  floorGujarati: string;
  unitTypeGujarati: string;
  reraCarpetSqmt: number;
  builtUpSqmt: number;
  plotAreaSqmt: number;
  washBalconySqmt: number;
  openTerraceSqmt: number;
  saleDeedAmount: number;
  tokenAmount: number;
  saleDeedAmountWords: string;
  tokenAmountWords: string;
  east: string;
  west: string;
  north: string;
  south: string;
  dateStr: string;
  dayGuj: string;
  monthGuj: string;
  yearGuj: string;
  payments: Payment[];
}

function cleanBoundary(str?: string): string {
  if (!str) return '—';
  return str.replace(/\s+/g, ' ').trim();
}

export function buildDocContext(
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
): DocContextData {
  let unit = unitOverride;
  if (!unit) {
    const rawList = santoraInventoryData as unknown as FlatShopInventory[];
    const targetRef = (booking.unitRef || '').trim().toLowerCase();
    unit = rawList.find(
      (u) =>
        u.unitNo.toLowerCase() === targetRef ||
        u.id.toLowerCase() === targetRef ||
        `santora-${u.unitNo.toLowerCase()}` === targetRef,
    );
  }

  const unitNo = unit?.unitNo || booking.unitRef || 'A-101';
  const block = unit?.block || (unitNo.split('-')[0] || 'A');
  const floor = unit?.floor || '1st Floor';
  const floorGuj = formatFloorGujarati(floor);
  const isShop = unit?.isShop || unitNo.toLowerCase().includes('shop');
  const unitTypeGuj = isShop ? 'દુકાન' : 'ફલેટ';

  const reraCarpet = unit?.reraCarpetAreaSqmt || 60.35;
  const builtUp = unit?.builtUpAreaSqmt || 68.8;
  const plotArea = unit?.plotAreaSqmt || 25.85;
  const washBalcony = unit?.washBalconyAreaSqmt || 4.59;
  const openTerrace = unit?.openTerraceSqmt || 0;

  const saleAmount = booking.amount ?? unit?.saleDeedAmount ?? 0;
  const tokenAmount = customPayments?.some(p => p.id === 'token-' + booking.id && p.reversed) ? 0 : booking.tokenAmount || 0;

  const east = cleanBoundary(unit?.east) || 'કોમન પેસેજ / લિફ્ટ લોબી';
  const west = cleanBoundary(unit?.west) || 'ખુલ્લી જગ્યા';
  const north = cleanBoundary(unit?.north) || 'ફ્લેટ નં. A-102';
  const south = cleanBoundary(unit?.south) || 'ખુલ્લી જગ્યા';

  const now = new Date();
  const monthsGuj = [
    'જાન્યુઆરી',
    'ફેબ્રુઆરી',
    'માર્ચ',
    'એપ્રિલ',
    'મે',
    'જૂન',
    'જુલાઈ',
    'ઓગસ્ટ',
    'સપ્ટેમ્બર',
    'ઓક્ટોબર',
    'નવેમ્બર',
    'ડિસેમ્બર',
  ];

  let agreementDateStr = '';
  if (customOverrides?.agreementDate) {
    const rawDate = customOverrides.agreementDate.trim();
    if (rawDate.includes('-') || rawDate.includes('/')) {
      const parts = rawDate.split(/[-/]/);
      if (parts.length === 3) {
        if (parts[0].length === 4) {
          agreementDateStr = `${toGujaratiDigits(parts[2])}/${toGujaratiDigits(parts[1])}/${toGujaratiDigits(parts[0])}`;
        } else {
          agreementDateStr = `${toGujaratiDigits(parts[0])}/${toGujaratiDigits(parts[1])}/${toGujaratiDigits(parts[2])}`;
        }
      }
    }
    if (!agreementDateStr) agreementDateStr = toGujaratiDigits(rawDate);
  }

  return {
    buyerName: customOverrides?.buyerName || booking.buyerName || '....................................',
    buyerNameEnglish: customOverrides?.buyerNameEnglish || booking.buyerNameEnglish || '',
    buyerPhone: booking.buyerPhone || '.............................',
    buyerPan: customOverrides?.buyerPan != null ? customOverrides.buyerPan : ((booking as any).buyerPan || ''),
    buyerAge: customOverrides?.buyerAge != null ? customOverrides.buyerAge : ((booking as any).buyerAge || 'પુખ્ત'),
    buyerOccupation:
      customOverrides?.buyerOccupation != null ? customOverrides.buyerOccupation : ((booking as any).buyerOccupation || ''),
    buyerReligion:
      customOverrides?.buyerReligion != null ? customOverrides.buyerReligion : ((booking as any).buyerReligion || 'હિન્દુ'),
    buyerAddress:
      customOverrides?.buyerAddress != null ? customOverrides.buyerAddress : ((booking as any).buyerAddress || ''),
    jointBuyers: customOverrides?.jointBuyers || (booking as any).jointBuyers || [],
    agreementNo: customOverrides?.agreementNo != null ? customOverrides.agreementNo : ((booking as any).agreementNo || ''),
    agreementDateStr: agreementDateStr || `${now.getDate()}/${now.getMonth() + 1}/${now.getFullYear()}`,
    unitNo,
    block,
    floor,
    floorGujarati: floorGuj,
    unitTypeGujarati: unitTypeGuj,
    reraCarpetSqmt: reraCarpet,
    builtUpSqmt: builtUp,
    plotAreaSqmt: plotArea,
    washBalconySqmt: washBalcony,
    openTerraceSqmt: openTerrace,
    saleDeedAmount: saleAmount,
    tokenAmount,
    saleDeedAmountWords: amountInWordsGujarati(saleAmount),
    tokenAmountWords: amountInWordsGujarati(tokenAmount),
    east,
    west,
    north,
    south,
    dateStr: `${now.getDate()}/${now.getMonth() + 1}/${now.getFullYear()}`,
    dayGuj: toGujaratiDigits(now.getDate()),
    monthGuj: monthsGuj[now.getMonth()],
    yearGuj: toGujaratiDigits(now.getFullYear()),
    payments: customPayments || [],
  };
}

export function renderBuyerPartyBlock(ctx: DocContextData): string {
  const buyers: DocBuyerParty[] = [];
  buyers.push({
    name: ctx.buyerName,
    nameEnglish: ctx.buyerNameEnglish,
    pan: ctx.buyerPan,
    age: ctx.buyerAge || 'પુખ્ત',
    occupation: ctx.buyerOccupation || '',
    religion: ctx.buyerReligion || 'હિન્દુ',
    address: ctx.buyerAddress,
  });

  if (ctx.jointBuyers && ctx.jointBuyers.length > 0) {
    for (const jb of ctx.jointBuyers) {
      if (jb.name && jb.name.trim()) {
        buyers.push({
          name: jb.name,
          nameEnglish: jb.nameEnglish,
          pan: jb.pan,
          age: jb.age || 'પુખ્ત',
          occupation: jb.occupation || '',
          religion: jb.religion || 'હિન્દુ',
          address: jb.address,
        });
      }
    }
  }

  const gujNum = ['(૧)', '(૨)', '(૩)', '(૪)', '(૫)'];
  const hasMultiple = buyers.length > 1;

  const buyerHtml = buyers.map((b, idx) => {
    const numPrefix = hasMultiple ? `<b>${gujNum[idx] || `(${idx + 1})`}</b> ` : `<b>(૧)</b> `;
    const engName = b.nameEnglish?.trim() ? `<br/><b>(${b.nameEnglish.trim().toUpperCase()})</b>` : '';
    const panLine = b.pan?.trim()
      ? `<br/><b>PAN NO. : </b><span class="val-bold">${b.pan.trim()}</span>`
      : `<br/><b>PAN NO. : </b>.............................`;
    const ageVal = b.age && !isNaN(Number(b.age)) ? toGujaratiDigits(b.age) : (b.age || 'પુખ્ત');
    const occVal = b.occupation?.trim() || '.....................';
    const relVal = b.religion?.trim() || 'હિન્દુ';
    const detailLine = `<br/>ઉં.વ.આ. <span class="val-bold">${ageVal}</span>, ધંધો : <span class="val-bold">${occVal}</span>, ધર્મ : <span class="val-bold">${relVal}</span>,`;
    return `<div style="margin-bottom: ${buyers.length > 2 ? '6px' : hasMultiple ? '10px' : '4px'};">` +
      `${numPrefix}<span class="val-bold">${b.name}</span>` +
      engName +
      panLine +
      detailLine +
      `</div>`;
  }).join('');

  const commonAddress = ctx.buyerAddress?.trim() || '....................................';

  return `
    <div class="party-block">
      <table style="width: 100%; border: none; font-size: ${buyers.length > 2 ? '13pt' : '13.8pt'}; line-height: ${buyers.length > 2 ? '1.5' : '1.6'};">
        <tr>
          <td style="width: 135px; vertical-align: top; font-weight: 800; border: none; padding: 2px 0;">બીજીતરફવાળા :-<br/>વેચાણ લેનાર</td>
          <td style="vertical-align: top; border: none; padding: 2px 0;">
            ${buyerHtml}
            <div>રહેવાસી : <span class="val-bold">${commonAddress}</span></div>
          </td>
        </tr>
      </table>
    </div>`;
}

function renderPaymentRows(ctx: DocContextData): string {
  const payments = ctx.payments.filter(p => !p.reversed).sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
  const escape = (value?: string) => (value || '—').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  if (!payments.length) return '<tr><td colspan="5">કોઈ ચુકવણી નોંધાયેલ નથી.</td></tr>';
  return payments.map(p => `<tr>
    <td>રૂા. ${toGujaratiDigits(p.amount)}/-</td>
    <td>${escape([p.mode === 'unspecified' ? '' : p.mode.toUpperCase(), p.refNo].filter(Boolean).join(' / '))}</td>
    <td>${escape(toGujaratiDigits(p.date))}</td>
    <td>${escape(p.bankName)}</td><td>${escape(p.bankBranch)}</td>
  </tr>`).join('');

}

export const LEGAL_DOC_CSS = `
<style>
  @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Gujarati:wght@400;500;600;700;800;900&display=swap');
  
  @page {
    size: 8.5in 14in;
    margin: 0;
  }

  * {
    box-sizing: border-box;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  html, body {
    margin: 0;
    padding: 0;
    width: 100%;
    background: #FFFFFF;
  }

  body {
    font-family: 'Noto Sans Gujarati', 'Gujarati Sangam MN', 'Shruti', 'Nirmala UI', sans-serif;
    color: #000000;
    background: #FFFFFF;
    margin: 0;
    padding: 0;
    font-size: 13.8pt;
    line-height: 1.7;
    text-rendering: optimizeLegibility;
  }

  .doc-page {
    page-break-after: always;
    break-after: page;
    box-sizing: border-box;
    position: relative;
    width: 8.5in;
    height: 14in;
    min-height: 14in;
    max-height: 14in;
    padding: 1.15in 1.25in 1.15in 1.30in;
    overflow: hidden;
    text-align: justify;
    text-justify: inter-word;
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
    background: #FFFFFF;
  }

  .doc-page:last-child {
    page-break-after: avoid;
    break-after: avoid;
  }

  .doc-page.stamp-deed {
    padding-top: 6.2in;
  }

  .doc-page.stamp-banakhat {
    padding-top: 4.8in;
  }

  .doc-page.cover-page {
    justify-content: center;
    align-items: center;
    text-align: center;
    padding: 1.20in 1.25in;
  }

  .page-num {
    text-align: center;
    font-size: 14pt;
    font-weight: 700;
    color: #000000;
    margin-bottom: 12pt;
    letter-spacing: 0.5px;
    flex-shrink: 0;
  }

  .doc-page:has(.cheque-table) { height: auto; max-height: none; overflow: visible; }
  .cheque-table tr { break-inside: avoid; }
  .page-content {
    width: 100%;
  }

  .main-heading {
    text-align: center;
    font-size: 20pt;
    font-weight: 900;
    margin-top: 0;
    margin-bottom: 6pt;
    letter-spacing: 0.5px;
    color: #000000;
  }

  .sub-heading {
    text-align: center;
    font-size: 15pt;
    font-weight: 800;
    margin-top: 0;
    margin-bottom: 8pt;
    color: #000000;
  }

  .double-rule {
    border-top: 2px solid #000000;
    border-bottom: 2px solid #000000;
    height: 4px;
    margin: 6pt 0 12pt 0;
    width: 100%;
  }

  .p-legal {
    margin: 0 0 6pt 0;
    text-indent: 28pt;
    text-align: justify;
    text-justify: inter-word;
    font-size: 13.8pt;
    line-height: 1.7;
    color: #000000;
  }

  .p-legal-noindent {
    margin: 0 0 6pt 0;
    text-indent: 0;
    text-align: justify;
    text-justify: inter-word;
    font-size: 13.8pt;
    line-height: 1.7;
    color: #000000;
  }

  .val-bold {
    font-weight: 800;
    color: #000000;
    border-bottom: 1px dotted #000000;
    padding: 0 2pt;
  }

  .party-block {
    margin: 6pt 0;
    font-size: 13.8pt;
    line-height: 1.7;
  }

  .party-title {
    font-weight: 800;
    font-size: 13.8pt;
    color: #000000;
  }

  .spec-grid {
    margin: 6pt 0;
  }

  .spec-row {
    display: flex;
    margin-bottom: 2pt;
    align-items: baseline;
    font-size: 13pt;
    line-height: 1.45;
  }

  .spec-key {
    width: 210pt;
    font-weight: 700;
    color: #000000;
  }

  .spec-colon {
    width: 18pt;
    text-align: center;
    font-weight: 700;
  }

  .spec-val {
    flex: 1;
    font-weight: 700;
    color: #000000;
  }

  .cheque-table {
    width: 100%;
    border-collapse: collapse;
    margin: 8pt 0;
  }

  .cheque-table th, .cheque-table td {
    border: 1px solid #000000;
    padding: 5pt 8pt;
    font-size: 12pt;
    text-align: center;
    color: #000000;
  }

  .cheque-table th {
    background: transparent;
    font-weight: 800;
    color: #000000;
  }

  .schedule-title {
    text-align: center;
    font-size: 15pt;
    font-weight: 900;
    margin-top: 10pt;
    margin-bottom: 4pt;
    text-decoration: underline;
    color: #000000;
  }

  .schedule-subtitle {
    text-align: center;
    font-size: 13.5pt;
    font-weight: 800;
    margin-bottom: 6pt;
    color: #000000;
  }

  .sign-area {
    margin-top: 16pt;
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
  }

  .sign-col {
    width: 48%;
    font-size: 12.5pt;
    line-height: 1.5;
  }

  .sign-title {
    font-weight: 800;
    font-size: 12.5pt;
    margin-bottom: 4pt;
    color: #000000;
  }

  .sign-line {
    margin-top: 24pt;
    border-top: 1px solid #000000;
    width: 90%;
    padding-top: 3pt;
    font-size: 11.5pt;
  }

  .cover-container {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    text-align: center;
    margin: auto 0;
    width: 100%;
  }

  .cover-main-title {
    font-size: 26pt;
    font-weight: 900;
    letter-spacing: 1px;
    color: #000000;
    margin-bottom: 36pt;
  }

  .cover-project-title {
    font-size: 42pt;
    font-weight: 900;
    color: #000000;
    margin-bottom: 54pt;
    letter-spacing: 2px;
  }

  .cover-unit-title {
    font-size: 20pt;
    font-weight: 800;
    color: #000000;
  }
</style>
`;

// ==========================================
// 1. SALE DEED GENERATOR (વેચાણ દસ્તાવેજ - 17 PAGES)
// ==========================================
export function generateSaleDeedHtml(ctx: DocContextData): string {
  return `<!DOCTYPE html>
<html lang="gu">
<head>
  <meta charset="UTF-8">
  <title>વેચાણ દસ્તાવેજ - ${ctx.unitNo}</title>
  ${LEGAL_DOC_CSS}
</head>
<body>

  <!-- PAGE 1 -->
  <div class="doc-page stamp-deed">
    <div class="page-content">
    <div class="main-heading">વેચાણ દસ્તાવેજ</div>
    <div style="height: 12px;"></div>
    <p class="p-legal-noindent">
      રજીસ્ટ્રેશન ડીસ્ટ્રીક્ટ ગાંધીનગર સબ-ડીસ્ટ્રીક્ટ ગાંધીનગર (ઝોન-૨) ના ગાંધીનગર તાલુકાના મોજે ગામ ખોરજની સીમના સર્વે નંબર : ૩૫૩/૩ ની ૬૮૮૦ ચો.મી. જમીનનો ટી.પી.સ્કીમ નંબર : ૪૦૯/અ (ખોરજ-ત્રાગડ) માં સમાવેશ થતા તે અન્વયે ફાળવેલ ફા.પ્લોટ નં. ૮૨ની ૪૧૨૮ ચો.મી. જમીનનો સીટી સર્વે રેકર્ડમાં સમાવેશ થતા તેને સીટી સર્વે વોર્ડ-ખોરજ(બિનખેતી) ના શીટ નંબર : NA99 અન્વયે ફાળવવામાં આવેલ સીટી સર્વે નંબર : NA353/3 ની કુલ ૪૧૨૮ ચો.મી.ના ક્ષેત્રફળની મલ્ટીપર્પઝના હેતુની બિનખેતીની જમીન તથા સર્વે નંબર : ૩૫૬/૨ ની કુલ ૭૨૮૪ ચો.મી. જમીનનો ટી.પી.સ્કીમ નંબર : ૪૦૯/અ (ખોરજ-ત્રાગડ) માં સમાવેશ થતા તે અન્વયે ફાળવેલ ફા.પ્લોટ નં. ૮૭ ની ૪૩૭૦ ચો.મી. જમીનનો સીટી સર્વે રેકર્ડમાં સમાવેશ થતા તેને સીટી સર્વે વોર્ડ-ખોરજ(બિનખેતી) ના શીટ નંબર : NA99 અન્વયે ફાળવવામાં આવેલ સીટી સર્વે નંબર : NA356/2P1 ની કુલ ૪૩૭૦ ચો.મી.ના ક્ષેત્રફળની મલ્ટીપર્પઝના હેતુની બિનખેતીની જમીન આવેલ અને બંને સીટી સર્વે નંબરનું એકત્રીતકરણ કરતા એકત્રીત સીટી સર્વે નં.NA353/3 ની કુલ્લે ૮૪૯૮ ચો.મી ના ક્ષેત્રફળની મલ્ટીપર્પઝના હેતુની બિનખેતીની જમીનમાં આવેલ <b>“સેન્ટોરા”</b> નામની સ્કીમના મંજુર થયેલ પ્લાન મુજબ બ્લોક નં. <span class="val-bold">${ctx.block}</span> ના <span class="val-bold">${ctx.floorGujarati}</span> માળ ઉપર આવેલ ${ctx.unitTypeGujarati}/દુકાન/ઓફીસ નંબર : <span class="val-bold">${ctx.unitNo}</span> ની બાંધકામ સહીતની મિલકતનો વેચાણ દસ્તાવેજ <b>રૂા.<span class="val-bold">${toGujaratiDigits(ctx.saleDeedAmount)}/-</span></b> અંકે રૂપીયા <b><span class="val-bold">${ctx.saleDeedAmountWords}</span></b> પુરાનો.
    </p>
  
    </div>
  </div>

  <!-- PAGE 2 -->
  <div class="doc-page">
    <div class="page-num">((...૨...))</div>
    <div class="page-content">
    <div class="party-block">
      <table style="width: 100%; border: none;">
        <tr>
          <td style="width: 135px; vertical-align: top; font-weight: 800; border: none; padding: 2px 0;">એક તરફવાળા :-<br/>વેચાણ આપનાર</td>
          <td style="vertical-align: top; border: none; padding: 2px 0;">
            <b>રૂદ્ર ડેવલોપર્સ</b> એ નામની ભાગીદારી પેઢી<br/>
            <b>PAN NO. : ABKFR 7901 A</b><br/>
            જેની ઓફીસ :- “સેન્ટોરા”, લુબી કોર્પોરેટ હાઉસ રોડ, ત્રાગડ અંડરપાસ, વૈષ્ણદેવી સર્કલ ની બાજુમાં, ખોરજ, અમદાવાદ-૩૮૨૪૨૧ મુકામે આવેલ જેના વતી અને તરફથી તેના વહીવટકર્તા ભાગીદાર<br/>
            <b>૧. પ્રશાંતકુમાર હસમુખભાઈ લીંબાણી</b><br/>
            <b>૨. જેનિલ વિપુલકુમાર શીંગાળા</b><br/>
            <b>૩. ધવલ કિશોરભાઈ ડોબરીયા</b>
          </td>
        </tr>
      </table>
    </div>
    <p class="p-legal">
      “જેમને હવે પછી આ વેચાણ દસ્તાવેજમાં “અમો” “એકતરફવાળા” અથવા “વેચાણ આપનાર” યાને કે “પ્રમોટર” એ રીતે સંબોધવામાં આવશે જે શબ્દના અર્થમાં પ્રમોટર રૂદ્ર ડેવલોપર્સ એ નામની ભાગીદારી પેઢી તથા તેના હાલના તથા વખતો વખતના ભાગીદારો, એસાઈની, એકઝીકયુટરો, સકસેસરો, એડમીનીસ્ટ્રેટરો વિગેરે તમામનો સમાવેશ થાય છે.”
    </p>

    ${renderBuyerPartyBlock(ctx)}
    <p class="p-legal">
      “જેમને હવે પછી આ વેચાણ દસ્તાવેજમાં “તમો” “બીજીતરફવાળા” અથવા “વેચાણ લેનાર” યાને કે “એલોટી” એ રીતે સંબોધવામાં આવશે જે શબ્દના અર્થમાં તમો વેચાણ લેનાર બીજીતરફવાળા એલોટીનો તથા તમારા વંશ, વાલી, વારસો, એસાઈની, એકઝીકયુટરો, સકસેસરો, એડમીનીસ્ટ્રેટરો વિગેરે તમામનો તમામ રીતે સમાવેશ થાય છે.”
    </p>

    <p class="p-legal">
      <b>(એ)...</b>રજીસ્ટ્રેશન ડીસ્ટ્રીક્ટ ગાંધીનગર સબ-ડીસ્ટ્રીક્ટ ગાંધીનગર (ઝોન-૨) ના ગાંધીનગર તાલુકાના મોજે ગામ ખોરજની સીમના સર્વે નંબર : ૩૫૩/૩ ની ૬૮૮૦ ચો.મી. જમીનનો ટી.પી.સ્કીમ નંબર : ૪૦૯/અ (ખોરજ-ત્રાગડ) માં સમાવેશ થતા તે અન્વયે ફાળવેલ ફા.પ્લોટ નં. ૮૨ની ૪૧૨૮ ચો.મી. જમીનનો સીટી સર્વે રેકર્ડમાં સમાવેશ થતા તેને સીટી સર્વે વોર્ડ-ખોરજ(બિનખેતી) ના શીટ નંબર : NA99 અન્વયે ફાળવવામાં આવેલ સીટી સર્વે નંબર : NA353/3 ની કુલ ૪૧૨૮ ચો.મી.ના ક્ષેત્રફળની મલ્ટીપર્પઝના હેતુની બિનખેતીની જમીન તથા સર્વે નંબર : ૩૫૬/૨ ની કુલ ૭૨૮૪ ચો.મી. જમીનનો ટી.પી.સ્કીમ નંબર : ૪૦૯/અ
    </p>
  
    </div>
  </div>

  <!-- PAGE 3 -->
  <div class="doc-page">
    <div class="page-num">((...૩...))</div>
    <div class="page-content">
    <p class="p-legal-noindent">
      (ખોરજ-ત્રાગડ) માં સમાવેશ થતા તે અન્વયે ફાળવેલ ફા.પ્લોટ નં. ૮૭ ની ૪૩૭૦ ચો.મી. જમીનનો સીટી સર્વે રેકર્ડમાં સમાવેશ થતા તેને સીટી સર્વે વોર્ડ-ખોરજ(બિનખેતી) ના શીટ નંબર : NA99 અન્વયે ફાળવવામાં આવેલ સીટી સર્વે નંબર : NA356/2P1 ની કુલ ૪૩૭૦ ચો.મી.ના ક્ષેત્રફળની મલ્ટીપર્પઝના હેતુની બિનખેતીની જમીન આવેલ અને બંને સીટી સર્વે નંબરનું એકત્રીતકરણ કરતા એકત્રીત સીટી સર્વે નં.NA353/3 ની કુલ્લે ૮૪૯૮ ચો.મી ના ક્ષેત્રફળની મલ્ટીપર્પઝના હેતુની બિનખેતીની જમીન કે જેનું વિગતવાર વર્ણન આ સાથેના પરિશીષ્ટ-૧ માં દર્શાવ્યા મુજબનુ છે કે જેને હવે પછી આ વેચાણ દસ્તાવેજમાં “મજકુર સઘળી જમીન” એ રીતે સંબોધવામાં આવશે તે મજકુર સઘળી જમીન એકતરફવાળા વેચાણ આપનારની ભાગીદારી પેઢીની કુલ સંપૂર્ણ માલીકી પ્રત્યક્ષ કબજા ભોગવટામાં કોઈના કોઈપણ જાતના અવરોધ કે અંતરાય સીવાય આવેલી જમીન છે.
    </p>
    <p class="p-legal">
      <b>(બી)...</b>સદર સર્વે નંબર : ૩૫૩/૩ ની જમીનનો ટી.પી.સ્કીમ નંબર : ૪૦૯/અ માં સમાવેશ થતા તે અન્વયે ફાળવેલ ફા.પ્લોટ નં. ૮૨ ની ૪૧૨૮ ચો.મી. જમીનને બીનખેતીની મંજુરી અર્થે મહે.જીલ્લા કલેકટરશ્રી, ગાંધીનગર સાહેબશ્રીની કચેરીમાં અરજી કરેલ અને તે અરજી અન્વયે મહે.જીલ્લા કલેકટરશ્રી, ગાંધીનગર સાહેબશ્રીના હુકમ નંબર : ૩૪૫/૦૬/૦૩/૦૫૬/૨૦૨૧ થી તા.૧૫-૦૨-૨૦૨૧ ના રોજ ૪૧૨૮ ચો.મી જમીનને મલ્ટીપર્પઝ હેતુ સારૂ બિનખેતીની મંજુરી આપવામાં આવેલ જે અંગેની ફેરફાર નોંધ ગામના નમુના નંબર ૭ અને ૧૨ માં એન્ટ્રી નંબર : ૧૧૫૬૦ થી તા.૧૫-૦૨-૨૦૨૧ ના રોજ પાડવામાં આવેલ જે એન્ટ્રી પ્રમાણીત કરવામાં આવેલ છે.
    </p>
    <p class="p-legal">
      સદર સર્વે નંબર : ૩૫૬/૨ ની કુલ ૭૨૮૪ ચો.મી.જમીનનો ટી.પી.સ્કીમ નંબર : ૪૦૯/અ માં સમાવેશ થતા તે અન્વયે ફાળવેલ ફા.પ્લોટ નં. ૮૭ ની ૪૩૭૦ ચો.મી. જમીનને બીનખેતીની મંજુરી અર્થે મહે.જીલ્લા કલેકટરશ્રી, ગાંધીનગર સાહેબશ્રીની કચેરીમાં અરજી કરેલ અને તે અરજી અન્વયે મહે.જીલ્લા કલેકટરશ્રી, ગાંધીનગર સાહેબશ્રીના હુકમ નંબર : ૮૯૯/૦૬/૦૩/૦૫૬/૨૦૨૫ થી તા.૧૪-૦૪-૨૦૨૫ ના રોજ ૪૩૭૦ ચો.મી જમીનને મલ્ટીપર્પઝ હેતુ સારૂ બિનખેતીની મંજુરી આપવામાં આવેલ જે અંગેની ફેરફાર નોંધ ગામના નમુના નંબર ૭ અને ૧૨ માં એન્ટ્રી નંબર : ૧૩૩૦૧ થી તા.૧૪-૦૪-૨૦૨૫ ના રોજ પાડવામાં આવેલ જે એન્ટ્રી પ્રમાણીત કરવામાં આવેલ છે.
    </p>
    <p class="p-legal">
      <b>(સી)...</b>મજકુર ખોરજની સીમના સર્વે નંબર : ૩૫૩/૩ ની ૬૮૮૦ ચો.મી. જમીનનો ટી.પી.સ્કીમ નંબર : ૪૦૯/અ (ખોરજ-ત્રાગડ) માં સમાવેશ થતા તે અન્વયે ફાળવેલ ફા.પ્લોટ નં. ૮૨ની
    </p>
  
    </div>
  </div>

  <!-- PAGE 4 -->
  <div class="doc-page">
    <div class="page-num">((...૪...))</div>
    <div class="page-content">
    <p class="p-legal-noindent">
      ૪૧૨૮ ચો.મી. જમીનનો સીટી સર્વે રેકર્ડમાં સમાવેશ થતા તેને સીટી સર્વે વોર્ડ-ખોરજ(બિનખેતી) ના શીટ નંબર : NA99 અન્વયે ફાળવવામાં આવેલ સીટી સર્વે નંબર : NA353/3 ની કુલ ૪૧૨૮ ચો.મી.ના ક્ષેત્રફળની મલ્ટીપર્પઝના હેતુની બિનખેતીની જમીન (૧) કેતન હર્ષદભાઈ પ્રજાપતિ, (૨) ઉમેશભાઈ હર્ષદભાઈ પ્રજાપતિની પ્રત્યક્ષ માલીકી કબજા ભોગવટાની આવેલ ત્યારબાદ સદર જમીન (૧) કેતન હર્ષદભાઈ પ્રજાપતિ, (૨) ઉમેશભાઈ હર્ષદભાઈ પ્રજાપતિની પાસેથી અમો વેચાણ આપનાર રૂદ્ર ડેવલોપર્સ એ નામની ભાગીદારી પેઢીએ વેચાણ રાખેલ અને વેચાણ અવેજની નકકી કરેલ રકમ ચુકતે ચુકાવી આપતા અમારી તરફેણમાં વેચાણ દસ્તાવેજ તૈયાર કરાવેલ અને તે વેચાણ દસ્તાવેજ તારીખ : ૧૨-૦૯-૨૦૨૫ ના રોજ ગાંધીનગર (ઝોન-૨) ના મે. સબ રજીસ્ટ્રારશ્રીની કચેરીમાં અનુક્રમ નં. ૨૬૫૩૬ થી નોંધવામાં આવેલ તે રજીસ્ટર્ડ વેચાણ દસ્તાવેજને આધીન સદર જમીનના અમો વેચાણ આપનાર રૂદ્ર ડેવલોપર્સ એ નામની ભાગીદારી પેઢીની પ્રત્યક્ષ માલીકી કબજા ભોગવટામાં આવેલ અને બનેલ જે બાબતની ફેરફાર નોંધ સીટી સર્વેના રેકર્ડમાં નોંધ નં. ૭૨૩ થી તા.૧૬-૦૯-૨૦૨૫ ના રોજ પાડવામાં આવેલ જે નોંધ તા.૩૦-૧૦-૨૦૨૫ ના રોજ પ્રમાણીત કરવામાં આવેલ છે.
    </p>
    <p class="p-legal">
      મજકુર મોજે ગામ ખોરજની સીમના સર્વે નંબર : ૩૫૬/૨ ની કુલ ૭૨૮૪ ચો.મી. જમીનનો ટી.પી.સ્કીમ નંબર : ૪૦૯/અ (ખોરજ-ત્રાગડ) માં સમાવેશ થતા તે અન્વયે ફાળવેલ ફા.પ્લોટ નં. ૮૭ ની ૪૩૭૦ ચો.મી. ના ક્ષેત્રફળની મલ્ટીપર્પઝના હેતુની બિનખેતીની જમીન (૧) ડાહ્યાભાઈ આત્મારામ પંચાલ, (૨) પ્રહલાદભાઈ આત્મારામ પંચાલ (૩) કલીબેન ઉર્ફે કૈલાસબેન તે આત્મારામ પંચાલની દિકરી તે અંબાલાલ પંચાલની પત્નિની પ્રત્યક્ષ માલીકી કબજા ભોગવટાની આવેલ ત્યારબાદ સદર જમીન (૧) ડાહ્યાભાઈ આત્મારામ પંચાલ, (૨) પ્રહલાદભાઈ આત્મારામ પંચાલ (૩) કલીબેન ઉર્ફે કૈલાસબેન તે આત્મારામ પંચાલની દિકરી તે અંબાલાલ પંચાલની પત્નિની પાસેથી અમો વેચાણ આપનાર રૂદ્ર ડેવલોપર્સ એ નામની ભાગીદારી પેઢીએ વેચાણ રાખેલ અને વેચાણ અવેજની નકકી કરેલ રકમ ચુકતે ચુકાવી આપતા અમારી તરફેણમાં વેચાણ દસ્તાવેજ તૈયાર કરાવેલ અને તે વેચાણ દસ્તાવેજ તારીખ : ૨૩-૦૪-૨૦૨૫ ના રોજ ગાંધીનગર (ઝોન-૨) ના મે. સબ રજીસ્ટ્રારશ્રીની કચેરીમાં અનુક્રમ નં. ૧૧૩૪૪ થી નોંધવામાં આવેલ તે રજીસ્ટર્ડ વેચાણ દસ્તાવેજને આધીન સદર જમીનના અમો વેચાણ આપનાર રૂદ્ર ડેવલોપર્સ એ નામની ભાગીદારી પેઢીની પ્રત્યક્ષ માલીકી કબજા ભોગવટામાં આવેલ અને બનેલ જે બાબતની ફેરફાર નોંધ સીટી સર્વેના રેકર્ડમાં નોંધ નં. ૬૩૦ થી તા.૧૩-૦૫-૨૦૨૫ ના રોજ પાડવામાં આવેલ જે નોંધ તા.૧૯-૦૬-૨૦૨૫ ના રોજ પ્રમાણીત કરવામાં આવેલ છે.
    </p>
  
    </div>
  </div>

  <!-- PAGE 5 -->
  <div class="doc-page">
    <div class="page-num">((...૫...))</div>
    <div class="page-content">
    <p class="p-legal">
      આમ ઉપરોકત રજીસ્ટર્ડ વેચાણ દસ્તાવેજને આધીન સદર જમીનના અમો વેચાણ આપનાર રૂદ્ર ડેવલોપર્સ એ નામની ભાગીદારી પેઢીની પ્રત્યક્ષ માલીકી કબજા ભોગવટામાં આવેલ અને બનેલ.
    </p>
    <p class="p-legal">
      ત્યારબાદ સીટી સર્વે નંબર : NA353/3 ની કુલ ૪૧૨૮ ચો.મી.ના ક્ષેત્રફળની મલ્ટીપર્પઝના હેતુની બિનખેતીની જમીન તથા સીટી સર્વે નંબર : NA356/2P1 ની કુલ ૪૩૭૦ ચો.મી.ના ક્ષેત્રફળની મલ્ટીપર્પઝના હેતુની બિનખેતીની જમીનને એકત્રીત કરણ કરવા સીટી સર્વે સુપરિન્ટેન્ડેન્ટ તથા વધારાના મામલતદાર કચેરીમાં તા.૩૦/૧૨/૨૦૨૫ ના રોજ અરજી કરેલ અને તે અરજી અન્વયે બંને સીટી સર્વે નંબરમાં સમાન સત્તા પ્રકાર, એક જ માલીકી/કબજેદાર હોઈ તથા એકબીજાને લાગુ હોવાથી સીટી સર્વે સુપરિન્ટેન્ડન્ટ, ગાંધીનગર સાહેબશ્રીના હુકમ નંબર : સીટીએસ/એકત્ર/ખોરજ(બિ.ખે.)/સી.સ.નં.NA353/3, NA356/2/P/1/ ૨૦૨૬ થી તા૦૧-૦૧-૨૦૨૬ ના રોજના હુકમથી એકત્રીત સીટી સર્વે નંબર : NA353/3 નું ૮૪૯૮ ચો.મી. જમીન કરવા તથા સત્તા પ્રકાર સી કાયમ રાખવા હુકમ કરેલ છે જે બાબતની ફેરફાર નોંધ સીટી સર્વેના રેકર્ડમાં નોંધ નં. ૭૮૪ થી તા.૦૧-૦૧-૨૦૨૬ ના રોજ પાડવામાં આવેલ છે જે નોંધ તા.૧૯-૦૧-૨૦૨૬ ના રોજ પ્રમાણીત કરવામાં આવેલ છે.
    </p>
    <p class="p-legal">
      <b>(ડી)...</b>મજકુર જમીન ઉ૫ર એકતરફવાળા વેચાણ આપનારે <b>“સેન્ટોરા”</b> નામની રહેણાંક/વાણિજ્ય ની યોજના મુકેલ છે અને તેના અનુસંધાને લે-આઉટ તથા બિલ્ડીંગ પ્લાન મંજુરી અર્થે ગાંધીનગર મ્યુનિસિપલ કોર્પોરેશનમાં રજુ કરેલ અને ગાંધીનગર મ્યુનિસિપલ કોર્પોરેશન દ્વારા સદરહુ યોજનામાં બ્લોક- એ, બી, સી, ડી, ઈ અને એફ ના રહેણાંક/વાણિજ્યના નકશા તા.૨૪-૦૨-૨૦૨૬ ના રોજ રજાચિઠ્ઠી ક્રમાંક :- પી.આર.એમ./GMC/૧૫૩/ખોરજ-૪૦૯-અ/૦૭/૨૦૨૫/૫૪૫૧ થી મંજુર કરેલ છે (જેને હવે પછી “મંજુર થયેલ પ્લાન” એ રીતે સંબોધવામાં આવશે) કે (જેને હવે પછી “રજાચિઠ્ઠી” એ રીતે સંબોધવામાં આવશે).
    </p>
    <p class="p-legal">
      <b>(ઈ)...</b>એકતરફવાળા વેચાણ આપનાર દ્વારા મજકુર યોજના ધી રીયલ એસ્ટેટ (રેગ્યુલેશન એન્ડ ડેવલપમેન્ટ) એકટ, ૨૦૧૬ (મજકુર એકટ) તથા ધી ગુજરાત રીયલ એસ્ટેટ (રેગ્યુલેશન એન્ડ ડેવલપમેન્ટ) જનરલ રૂલ્સ, ૨૦૧૭ (મજકુર રૂલ્સ) મુજબ ગુજરાત રીયલ એસ્ટેટ રેગ્યુલેટરી ઓથોરીટી (રેરા) સમક્ષ નોંધાવેલ છે અને તેનો નોંધણી નંબર : <span class="val-bold">PR/GJ/GANDHINAGAR/GANDHINAGAR/Others/RAA11520/240323</span> થી તારીખ : <span class="val-bold">૨૪-૦૩-૨૦૨૩</span> ના રોજનો છે.
    </p>
  
    </div>
  </div>

  <!-- PAGE 6 -->
  <div class="doc-page">
    <div class="page-num">((...૬...))</div>
    <div class="page-content">
    <p class="p-legal">
      <b>(એફ)..</b>અને આ રીતે એકતરફવાળાએ મંજુર થયેલ નકશા તથા રજાચિઠ્ઠીને આધીન મજકુર સઘળી જમીન ઉપર મુકવામાં આવેલ <b>“સેન્ટોરા”</b> નામની યોજનાના બ્લોક- એ, બી, સી, ડી, ઈ અને એફ ના ઉપર રહેણાંક/વાણિજ્ય હેતુની યોજના મુકવામાં આવેલ છે કે જેને હવે પછી આ વેચાણ દસ્તાવેજમાં “મજકુર યોજના” એ રીતે સંબોધવામાં આવશે કે જેનો સમાવેશ મજકુર બીનખેતીની જમીન કે જેનું વિગતવાર વર્ણન આ સાથેના પરિશીષ્ટ-૧ માં દર્શાવ્યા મુજબનુ છે કે જેને હવે પછી આ વેચાણ દસ્તાવેજમાં મજકુર જમીનમાં થાય છે તે બ્લોક-<span class="val-bold">${ctx.block}</span> ના <span class="val-bold">${ctx.floorGujarati}</span> માળ/ફલોર ઉપર આવેલ ${ctx.unitTypeGujarati} નંબર : <span class="val-bold">${ctx.unitNo}</span> ના <span class="val-bold">${toGujaratiDigits(ctx.reraCarpetSqmt)}</span> ચો.મી. કારપેટ એરીયા તેમજ તેમાં આવેલ <span class="val-bold">${toGujaratiDigits(ctx.washBalconySqmt)}</span> ચો.મી. વોશ એરીયા તેમજ તેમાં આવેલ <span class="val-bold">${toGujaratiDigits(ctx.washBalconySqmt)}</span> ચો.મી. બાલ્કની એરીયા સહિતની મિલકત કે જેને હવે પછી આ વેચાણ દસ્તાવેજમાં “મજકુર યુનીટ” એ રીતે સંબોધવામાં આવશે અને મજકુર યુનીટ તેમજ મજકુર યુનીટ પૈકીની વરાડે પડતી વગર વહેંચાયેલ <span class="val-bold">${toGujaratiDigits(ctx.plotAreaSqmt)}</span> ચો.મી. ના હકકો સહીતની જમીન (વગર વહેંચાયેલ હિસ્સો) કે જેને હવે પછી આ વેચાણ દસ્તાવેજમાં “મજકુર યુનીટ” એ રીતે સંબોધવામાં આવશે તેમજ મજકુર યોજનામાં મંજુર થયેલ પ્લાન મુજબ મુકવામાં આવેલ કોમન એમીનીટીઝ તથા ફેસીલીટીઝ કે જેનું વિગતવાર વર્ણન આ સાથેના પરિશીષ્ટ-૩ માં દર્શાવ્યા મુજબનું છે તે વાપરવાના વગર વહેંચાયેલા હકકો સહીતની મીલકત બીજીતરફવાળા વેચાણ લેનારને આ વેચાણ દસ્તાવેજથી વેચાણ આપવાનુ નકકી કરેલ છે.
    </p>
    <p class="p-legal-noindent">
      -મજકુર યોજનામાં મુકવામાં આવેલ કોમન એમીનીટીઝ તથા ફેસીલીટીઝ તેમજ મજકુર જમીન પૈકીનો વગર વહેંચાયેલ હિસ્સાને હવે પછી સંયુકત રીતે કોમન એરીયા તરીકે સંબોધવામાં આવશે.
    </p>
    <p class="p-legal-noindent">
      -મજકુર યુનીટ તથા કોમન એરીયાને હવે પછી સંયુકત રીતે “મજકુર મીલકત” એ રીતે સંબોધવામાં આવશે અને તેનું વર્ણન આ સાથેના પરિશીષ્ટ-૨ માં દર્શાવેલ છે.
    </p>
    <p class="p-legal-noindent">
      -મજકુર યુનીટની આંતરીક દિવાલોની અંદરના ક્ષેત્રફળને કારપેટ એરીયા ગણવામાં આવેલ છે જેમાં મજકુર યુનીટની બાહ્ય દિવાલો, ઓપન માર્જીન એરીયાનો સમાવેશ થતો નથી પરંતુ મજકુર યુનીટની અંદરની વિભાજીત દિવાલો કારપેટ એરીયાનો ભાગ છે.
    </p>
    <p class="p-legal">
      <b>(જી) મજકુર “સેન્ટોરા” નામની યોજના અંગે વેચાણ આપનારે બજાજ હાઉસીંગ ફાઈનાન્સ લીમીટેડ ની, મુંબઈ (મજકુર બેંક) પાસેથી રૂા.૩૮,૦૦,૦૦,૦૦૦/- અંકે રૂપિયા આડત્રીસ કરોડ પુરા પ્રોજેકટ લોન લીધેલ છે જે અંગેનું મોર્ગેજ ડીડ ગાંધીનગર (ઝોન-૨) ના સબ રજીસ્ટ્રાર સાહેબશ્રીની કચેરીમાં દસ્તાવેજ નંબર : ૧૬૬૦૧ થી તા.૦૧-૦૬-૨૦૨૬ ના રોજ નોંધાવેલ છે જે હાલ જારી છે અને તેની ચુકવણી કરવાની જવાબદારી</b>
    </p>
  
    </div>
  </div>

  <!-- PAGE 7 -->
  <div class="doc-page">
    <div class="page-num">((...૭...))</div>
    <div class="page-content">
    <p class="p-legal-noindent">
      <b>અમો વેચાણ આપનારની છે અને તે રીતે મજકુર યુનિટ સહીતની મજુકર યોજના મજકુર બેંક પાસે ગીરો છે પરંતુ મજકુર યુનીટના વેચાણ સારૂ અમો વેચાણ આપનારે મજકુર બેંકમાં વિનંતી કરતાાં મજકુર બેંક દ્વારા મજકુર યુનીટનું વેચાણ કરવામાં આવે તો કોઈ વાંધા સરખું નથી તે મુજબનું પ્રમાણપત્ર તા. <span class="val-bold">${ctx.dateStr}</span> ના રોજ આપેલ છે અને તે રીતે મજકુર યુનીટનું વેચાણ કરવા અમો વેચાણ આપનાર હકકદાર છીએ.</b>
    </p>
    <p class="p-legal">
      <b>(એચ)</b>અને આ રીતે મજકુર મીલકતમાં એકતરફવાળા સીવાય અન્ય કોઈનો કોઈપણ જાતનો લાગભાગ હકક, હીત, હીસ્સો, બોજો કે અલાખો નથી મજકુર મીલકત એકતરફવાળા વેચાણ આપનાર આ વેચાણ દસ્તાવેજના બીજીતરફવાળા વેચાણ લેનારને વેચાણ આપતા અગાઉ મજકુર મીલકત અન્ય કોઈને કોઈપણ પ્રકારે તબદીલ, એસાઈન કે ટ્રાન્સફર કરેલ નથી કે વેચાણ, ગીરો કે બક્ષિસ આપેલ નથી તેમજ બીજી અન્ય કોઈપણ રીતે લખી આપેલ નથી મજકુર મીલકત સહીતની મજકુર જમીન ઉપર કોઈનો કોઈપણ પ્રકારનો ખોરાકી, પોષાકી કે રહેઠાણ વિગેરે કોઈપણ જાતનો લાગભાગ, હકક, હિત, હિસ્સો નથી કે પોષાતો નથી તેમજ મજકુર મીલકત કે તેનો કોઈપણ ભાગ કોઈપણ અદાલત કે કચેરીના હુકમથી જપ્તીમાં કે અવલ જપ્તીમાં લેવામાં આવેલ નથી તેમજ મજકુર મીલકત કોઈને વેચવી વેચાવવી નહીં તેવો કોઈપણ જાતનો મનાઈ હુકમ કોઈપણ અદાલત કે કચેરી તરફથી એકતરફવાળા ઉપર નીકળેલ નથી કે બજેલ નથી કે મજકુર મીલકત કે તેનો કોઈપણ ભાગ કોઈપણ યોજના માટે અનામત રાખવામાં આવેલો નથી તેમજ મજકુર મીલકત સહીતની મજકુર જમીન કોઈ એકવીઝીશન, રેકવીઝીશન કે રીઝર્વેશનમાં આવેલ નથી કે તે મુજબના કોઈ પ્રોસીડીંગ્સ એકતરફવાળા ઉપર ચાલતા નથી મજકુર મીલકત સહીતની મજકુર જમીનના તમામ રાઈટ ટાઈટલ કલીયર માર્કેટેબલ અને સેલેબલ છે તેવો પાકો વિશ્વાસ અને ભરોસો વેચાણ લેનારને આપેલ છે તેમજ મજકુર મીલકતના તમામ પ્રકારના રાઈટ, ટાઈટલ, ઈન્ટરેસ્ટ, કારપેટ અને અન્ય એરીયાનું, જમીનનું ક્ષેત્રફળ, બાંધકામની ગુણવત્તા, ફીટીંગ્સ, ફિકચર્સ કોમન સુવિધાઓની યોગ્યતા, વપરાશી એસેસરીઝ અને તેમની ક્ષમતાઓ સહિત વેચાણ લેનારે ચકાસણી કરેલ છે અને તેનાથી વેચાણ લેનારને સંતોષ છે અને થયેલ છે અને તે મજકુર મીલકત તમો વેચાણ લેનાર બીજીતરફવાળાને અમો વેચાણ આપનાર એકતરફવાળા રૂદ્ર ડેવલોપર્સ નામની ભાગીદારી પેઢીએ તા. <span class="val-bold">${ctx.agreementDateStr || ctx.dateStr}</span> ના રોજ ગાંધીનગર (ઝોન-૨) ના મે.સબરજીસ્ટ્રાર સાહેબશ્રીની કચેરીમાં અનુક્રમ નં. <span class="val-bold">${toGujaratiDigits(ctx.agreementNo || '12345')}</span> થી રજીસ્ટર્ડ બાનાખત કરેલ અને તે બાનાખતમાં નકકી કરેલ કુલ અભરામ ન દાવે અઘાટ વેચાણ કિંમત રૂા.<span class="val-bold">${toGujaratiDigits(ctx.saleDeedAmount)}/-</span> અંકે રૂપીયા <span class="val-bold">${ctx.saleDeedAmountWords}</span> પુરાનો. પુરામાં કુલ અભરામ ન દાવે વેચાણ આપી
    </p>
  
    </div>
  </div>

  <!-- PAGE 8 -->
  <div class="doc-page">
    <div class="page-num">((...૮...))</div>
    <div class="page-content">
    <p class="p-legal-noindent">
      મજકુર મીલકતનો આ વેચાણ દસ્તાવેજ વેચાણ લેનારની તરફેણમાં કરી આપેલ છે.
    </p>
    <p class="p-legal">
      <b>(આઈ)</b>મજકુર મીલકતના આ વેચાણ દસ્તાવેજથી એકતરફવાળા વેચાણ આપનાર તથા બીજીતરફવાળા વેચાણ લેનાર એકબીજાને લખી આપે છે કે,
    </p>
    <p class="p-legal">
      <b>(૧)</b> બીજીતરફવાળા વેચાણ લેનારે મજકુર મીલકત પૈકી
    </p>
    <p class="p-legal-noindent">
      -મજકુર બ્લોક-<span class="val-bold">${ctx.block}</span> ના <span class="val-bold">${ctx.floorGujarati}</span> માળ ઉપર આવેલ ${ctx.unitTypeGujarati} નંબર : <span class="val-bold">${ctx.unitNo}</span> ના <span class="val-bold">${toGujaratiDigits(ctx.reraCarpetSqmt)}</span> ચો.મી. કારપેટ એરીયા તેમજ તેમાં આવેલ <span class="val-bold">${toGujaratiDigits(ctx.washBalconySqmt)}</span> ચો.મી. વોશ એરીયા તેમજ તેમાં આવેલ <span class="val-bold">${toGujaratiDigits(ctx.washBalconySqmt)}</span> ચો.મી. બાલ્કની એરીયા સહિતની મિલકત કે જેને હવે પછી આ વેચાણ દસ્તાવેજમાં “મજકુર યુનીટ” એ રીતે સંબોધવામાં આવશે અને મજકુર યુનીટ તેમજ મજકુર યુનીટ પૈકીની વરાડે પડતી વગર વહેંચાયેલ <span class="val-bold">${toGujaratiDigits(ctx.plotAreaSqmt)}</span> ચો.મી. ના હકકો સહીતની જમીન (વગર વહેંચાયેલ હિસ્સો) તથા મજકુર યોજનામાં મુકવામાં આવેલ કોમન એમીનીટીઝ તથા ફેસીલીટીઝના વરાડે પડતા વગર વહેંચાયેલ હકકોની કિંમત મજકુર યુનિટની કિંમતમાં આવરી લેવામાં આવેલ છે જેની અલગથી કિંમત ગણવાની રહેશે નહી.
    </p>
    <p class="p-legal">
      કુલ <b>રૂા.<span class="val-bold">${toGujaratiDigits(ctx.saleDeedAmount)}/-</span></b> અંકે રૂપીયા <b><span class="val-bold">${ctx.saleDeedAmountWords}</span></b> પુરાનો વેચાણ આપેલ છે અને તે મુજબનો મજકુર મીલકતનો ચુકતે વેચાણ અવેજ નીચે જણાવેલ વિગતે ચુકવી આપેલ છે જે વેચાણ આપનારને મળેલ છે જે વેચાણ આપનાર કબુલ, મંજુર રાખી આથી પહોંચ લખી આપે છે તેમજ મજકુર મીલકતનો પ્રત્યક્ષ, શાંત અને ખાલી કબજો તમામ પ્રકારના બોજાઓથી મુક્ત વેચાણ આપનારે આ દસ્તાવેજના વેચાણ લેનારને આજરોજ સોંપેલ છે વેચાણ લેનાર દ્વારા ચુકવવામાં આવેલ વેચાણ અવેજમાં જણાવેલ ચેકો સ્વીકારાઈ જવાની શરતે આ વેચાણ દસ્તાવેજ કરવામાં આવેલ છે અને તમામ ચેકો સ્વીકારાઈ ગયા બાદ જ સદરહુ વેચાણ દસ્તાવેજ અમલમાં આવેલ ગણાશે તેમજ વેચાણ અવેજ પેટે આપવામાં આવેલ ચેકો સ્વીકારાય નહીં તો આ વેચાણ દસ્તાવેજ બાદ વેચાણ લેનાર દ્વારા મજકુર મીલકત અંગે કોઈપણ જાતના વ્યવહારો જેવા કે ગીરો, વેચાણ વિગેરે કરવામાં આવેલ હશે તે તમામ માન્ય ગણાશે નહી અને તે રીતે મજકુર મીલકતનો આ વેચાણ દસ્તાવેજ આજ રોજ વેચાણ લેનારની તરફેણમાં કરી આપેલ છે.
    </p>

    <p style="text-align: center; font-weight: 800; margin: 16px 0 8px 0;">- : અવેજ ચૂકવ્યાની વિગત : -</p>
    <table class="cheque-table">
      <thead>
        <tr>
          <th style="width: 25%;">રકમ</th>
          <th style="width: 20%;">ચુકવણી / સંદર્ભ</th>
          <th style="width: 18%;">તારીખ</th>
          <th style="width: 22%;">બેંકનું નામ</th>
          <th style="width: 15%;">શાખા</th>
        </tr>
      </thead>
      <tbody>
        ${renderPaymentRows(ctx)}
      </tbody>
    </table>
  
    </div>
  </div>

  <!-- PAGE 9 -->
  <div class="doc-page">
    <div class="page-num">((...૯...))</div>
    <div class="page-content">
    <p class="p-legal-noindent">
      ..................<br/>
      <b>રૂા.<span class="val-bold">${toGujaratiDigits(ctx.saleDeedAmount)}/-</span></b> અંકે રૂપીયા <b><span class="val-bold">${ctx.saleDeedAmountWords}</span></b> પુરા.
    </p>
    <p class="p-legal">
      વધુમાં સદર મિલકતનો વેચાણ અવેજ જો તમો બીજીતરફવાળાએ અન્ય વ્યક્તિના ખાતામાંથી આપેલ હોય તો તેવા સંજોગોમાં જેમના પણ ખાતામાંથી સદર વેચાણ અવેજની રકમ પ્રાપ્ત થાય તેઓનો સદર મિલકતમાં હકક સ્થાપિત થશે નહીં. પરંતુ તે અવેજ તમારા વતી મળેલ હોવાનુ ગણાશે એટલુ જ નહી પરંતુ તેવી તમામ રકમો અંગે તમો બીજીતરફવાળાએ ઈન્કમટેક્ષ કાયદાના તમામ નિતી-નિયમોનો અમલ કરવાનો રહેશે અને જો કોઈ સંજોગોમાં ઈન્કમટેક્ષ કાયદા હેઠળ કોઈ નોટીસ બજે અને અથવા તો બેનામી કાયદા હેઠળ સદર મિલકત એટેચમેન્ટમાં આવે તો તેની સંપુર્ણ જવાબદારી તમો બીજીતરફવાળાની રહેશે અને તે માટે અમો એકતરફવાળા જવાબદાર રહીશું નહીં.
    </p>
    <p class="p-legal">
      <b>(૨)</b> ઉપર જણાવ્યા મુજબ મજકુર મિલકતના કુલ વેચાણ અવેજમાં મજકુર મિલકતના આજદિન સુધીના ચુકવવાપાત્ર જી.એસ.ટી., શૈક્ષણિક કર, ઉપકર અગર અન્ય કોઈપણ કર, ચાર્જીસનો સમાવેશ થયેલ છે અને તે તમામ રકમો વેચાણ આપનારે ચુકવેલ છે.
    </p>
    <p class="p-legal">
      <b>(૩)</b> આજરોજથી વેચાણ લેનાર મજકુર યુનીટના કુલ સ્વતંત્ર માલીક અને પ્રત્યક્ષ કબજેદાર થયા છે અને મજકુર યુનીટમાં વેચાણ લેનાર વસે, વસાવે, વેચે, સાટે યા ગીરે આપે યા વેચાણ લેનારનુ દીલ ચાહે તેમ ઉપયોગ કરવા હકકદાર છે મજકુર મીલકતમાંથી નવેનીધ અષ્ટમાં સિદ્ધ જે કાંઈ પ્રગટ થાય તે તમામ વેચાણ રાખનારના નસીબનું છે વધુમાં વેચાણ આપનાર આ દસ્તાવેજના વેચાણ લેનારને બાંહેધરી આપે છે કે મજકુર મીલકતના વેચાણ લેનારની માલીકી કબજા ભોગવટા ઉપયોગમાં વેચાણ આપનાર અગર તેના હાલના તથા વખતો વખતના ભાગીદારો કે તેમના વંશ, વાલી, વારસો વિગેરે હરકત કે અટકાયત કરશે કરાવશે નહી અને જો કરે કરાવે અને તેથી કરીને વેચાણ લેનારને જે કાંઈ નુકશાન કે ખર્ચ થાય તે તમામ વેચાણ આપનાર ચુકવવા આથી બંધાયેલા છે અને રહેશે.
    </p>
    <p class="p-legal">
      <b>(૪)</b> વેચાણ લેનાર મજકુર યુનીટના આ વેચાણ દસ્તાવેજ અંગે આથી વધુમાં બાંહેધરી આપી જાહેર કરે છે કે,
    </p>
    <p class="p-legal">
      <b>(એ)</b> મજકુર મીલકત અંગેના કેન્દ્ર સરકાર, ગુજરાત સરકાર તથા સ્થાનિક સરકારના કરવેરા, ટેક્ષ, લાગા વિગેરે આજદિન સુધીના વેચાણ આપનારે ભરેલ છે અને વેચાણ દસ્તાવેજ પછીના ઉપરોકત તમામ વેરાઓ તેમજ અમદાવાદ મ્યુનિસિપલ કોર્પોરેશનના એમીનીટી ચાર્જ, બેટરમેન્ટ ચાર્જ કે અન્ય કોઈપણ જાતના કરવેરા વેચાણ લેનારે ભરવાના છે તેમજ આજરોજ પછીના સમય માટે
    </p>
  
    </div>
  </div>

  <!-- PAGE 10 -->
  <div class="doc-page">
    <div class="page-num">((...૧૦...))</div>
    <div class="page-content">
    <p class="p-legal-noindent">
      મજકુર મીલકતનો યોગ્ય વિમો લેવાની જવાબદારી વેચાણ લેનારની રહેશે.
    </p>
    <p class="p-legal">
      <b>(બી)</b> વેચાણ આપનારે મજકુર યોજનાનો યોગ્ય અને વ્યવસ્થિત વહીવટ થાય તે સારૂ <b>“સેન્ટોરા”</b> માંના તમામ સબ-મિલકત ધારકોએ સંયુક્ત રીતે ભેગા મળીને જે એસોસીએશન કે રજીસ્ટર્ડ સોસાયટી બનાવવાનું નક્કી કરે અગર કરવામાં આવે તો તેમાં તમોએ તેમના ફરજીયાત સભ્ય બનવાનું હોઈને તમો વેચાણ લેનાર બીજીતરફવાળા પણ સદર નક્કી કરવામાં આવે તે એસોસીએશન અગર સોસાયટીના સભ્ય બનતા તમોએ તેના નિતિ-નિયમો અને ઠરાવોનું પાલન કરવાનું ફરજીયાત છે તથા સદર “સેન્ટોરા” ના રોડ-રસ્તાઓ, કોમન સ્પેસ સહીત તમામ કોમન સુવિધાઓ વાપરવા, ભોગવવા હક્કદાર છો અને રહેશો જે અન્વયે જે તે સમયે સદરહું સ્કીમના વહિવટકર્તાઓ ઠેરવે તે રકમ ભરવા/ચુકવવા તમો વેચાણ લેનાર બીજીતરફવાળા બંધાયેલા છો અને રહેશો.
    </p>
    <p class="p-legal">
      <b>(સી)</b> વેચાણ લેનારે મજકુર યોજનાના વેચાણ આપનારે તથા મજકુર સોસાયટીએ નકકી કરેલા ધારાધોરણ મુજબ અને વખતો વખતના યોજનામાં કરવામાં આવતા નીતીનિયમો મુજબ વર્તવાનુ તેમજ તેનો અમલ કરવાનો રહેશે.
    </p>
    <p class="p-legal">
      <b>(ડી)</b> મજકુર યોજનામાં વેચાણ આપનાર દ્વારા જે રીતે ઈલે. કનેકશન, વોટર લાઈન, ગટર લાઈન, કલર વિગેરે આપવામાં આવેલ છે તેમાં મજકુર યુનીટના બાંધકામમાં કે એલીવેશનમાં કોઈપણ પ્રકારનો ફેરફાર વેચાણ આપનાર અગર વેચાણ લેનારે મજકુર યુનીટના આંતરીક અને બાહ્યભાગો માં અગર આર.સી.સી. બીમ, સીલીંગ, કોલમ, સ્લેબ વિગેરેમાં અગર મજકુર યોજનાના અન્ય યુનીટો, બિલ્ડીંગ કે અન્ય ભાગોને નુકશાન થાય તે મુજબની તોડફોડ કરવાની નથી અગર મજકુર સોસાયટીની મંજુરી લીધા સીવાય વેચાણ લેનારે કરવાનો નથી તેમજ સદરહુ યોજનાનુ નામ હંમેશ માટે “સેન્ટોરા” રહેશે અને તેમાં પણ વેચાણ લેનાર ફેરફાર કરી શકશે નહી જો વેચાણ લેનાર અન્ય કોઈ મંજુરી લીધા વિના બાંધકામ કે એલીવેશન વિગેરેમાં ફેરફાર કરે કરાવશે તો તે વેચાણ આપનાર અગર મજકુર સોસાયટી ચાહે તે સમયે દુર કરી કરાવી શકશે અને વિકલ્પે તેવા બાંધકામના સુધારાઓ જો મંજુર થઈ શકે તેવા હશે તો તે પેટે દંડની રકમો વેચાણ આપનાર અગર મજકુર સોસાયટી નકકી કરે તે મુજબની ચુકવવાની જવાબદારી વેચાણ લેનારની રહેશે.
    </p>
    <p class="p-legal">
      <b>(ઈ)</b> વેચાણ લેનાર આ વેચાણ દસ્તાવેજથી વેચાણ રાખેલ મજકુર યુનીટમાં વેચાણ લેનારે કોઈ વધારાનું બાંધકામ કરવાનું નથી અને જો મંજુરી વિનાનું વધારાનું બાંધકામ કરશે તો તે
    </p>
  
    </div>
  </div>

  <!-- PAGE 11 -->
  <div class="doc-page">
    <div class="page-num">((...૧૧...))</div>
    <div class="page-content">
    <p class="p-legal-noindent">
      ફોજદારી તેમજ અન્ય ગુન્હાને પાત્ર બીનકાયદેસરનું કૃત્ય ગણાશે અને તેથી તાત્કાલીક રીતે વેચાણ લેનારના ખર્ચે અને જોખમે તોડી પાડવામાં આવશે અને તેવા બીનકાયદેસરનાં બાંધકામો કરનાર યાને કે આ દસ્તાવેજનાં વેચાણ લેનાર સામે લીગલ કાર્યવાહી હાથ ધરવામાં આવશે અને તે અંગેના તમામ ખર્ચ તથા નુકશાનની જવાબદારી વેચાણ લેનારની રહેશે.
    </p>
    <p class="p-legal">
      <b>(એફ)</b>મજકુર યોજનામાં વેચાણ આપનારે આ સાથેનાં પરિશિષ્ટ-૩ મુજબની કોમન એમીનીટીઝ તથા ફેસીલીટીઝ મુકવામાં આવેલ છે તેની વેચાણ લેનારને જાણ છે તેમજ વેચાણ લેનારે તેની ચકાસણી કરેલ છે અને તે બાબતે વેચાણ લેનારને કોઈ વાંધો કે તકરાર નથી તે વેચાણ લેનાર આથી કબુલ, મંજુર રાખે છે.
    </p>
    <p class="p-legal">
      <b>(જી)</b> મજકુર યોજનાનાં તમામ યુનીટોનું વેચાણ ન થાય તેમજ તમામ યુનીટોનાં દસ્તાવેજો ન થાય ત્યાં સુધી મજકુર યોજનાનો વહીવટ વેચાણ આપનાર પોતે સંભાળશે અને ત્યારબાદ મજકુર સોસાયટીને સોંપશે અને તે અંગે વેચાણ લેનારે કોઈ વાંધો કે તકરાર લેવાનો નથી તે વેચાણ લેનાર આથી કબુલ, મંજુર રાખે છે.
    </p>
    <p class="p-legal">
      <b>(એચ)</b>વેચાણ લેનારને મજકુર મીલકતનો પ્રત્યક્ષ કબજો મળેથી મજકુર યોજનાનાં યોગ્ય વહીવટ માટે જે પણ ખર્ચ જેવા કે વરાડે પડતાં ટેક્ષ, વેરા, મહેસુલ, ઉપકર રૂપાંતર કર, વહીવટ ખર્ચ, વીમા ખર્ચ, પાણી ચાર્જીસ, કોમન સમારકામ ખર્ચ, કોમન વિજળી ખર્ચ, કોમન એમીનીટીઝ તથા ફેસીલીટીઝનાં સમારકામ, સુધારા-વધારાનાં ખર્ચ, ચોકીદારો, સફાઈ કામદારો, એકાઉન્ટ કલાર્ક વિગેરેનાં પગાર/ફી તેમજ મજકુર યોજનાના યોગ્ય વહીવટ અને વ્યવસ્થા અંગે જરૂરી તમામ ખર્ચ ભરવા વેચાણ લેનાર બંધાયેલા છે અને રહેશે અને તે મુજબ કોમન મેઈન્ટેનન્સ ડીપોઝીટની રકમ વેચાણ લેનારે ભોગવેલ છે અગર વેચાણ આપનારને અલગથી ચુકવી આપવાની છે તેમજ જ્યાં સુધી સોસાયટી દ્વારા કોઈ એક યોગ્ય રકમ નકકી કરવામાં ન આવે ત્યાં સુધી ઉપર મુજબનાં ખર્ચ અંગે વેચાણ લેનારે ડિપોઝીટની રકમ જમા આપેલ છે તેવી ડિપોઝીટની રકમ જ્યાં સુધી યોગ્ય સોસાયટી/સંસ્થા/મેઈન્ટેનન્સ કંપનીની સ્થાપના કરવામાં ન આવે ત્યાં સુધી વેચાણ આપનાર પાસે વગર વ્યાજે જમા રહેશે અને તેમાંથી વેચાણ આપનારે ઉપર મુજબના ખર્ચ કરવાનાં રહેશે તેમજ માસીક કોમન મેન્ટેનન્સની રકમો ફરજીયાત રીતે સોસાયટીમાં જમા કરાવવાની છે અને રહેશે તેમજ તેવા ખર્ચમાં ભવિષ્યમાં જે પણ વધારો-ઘટાડો થાય તે અંગે વેચાણ લેનારને માન્ય રહેશે અને તે અંગે વેચાણ લેનારે કોઈપણ જાતની તકરાર લેવાની નથી તે વેચાણ લેનાર આથી કબુલ, મંજુર રાખે છે.
    </p>
    <p class="p-legal">
      <b>(આઈ)</b>ઉપર પેરામાં જણાવેલ રકમો જો વેચાણ લેનાર ચુકવવામાં ચુક કરે અગર ચુકવે નહીં તો તેવી
    </p>
  
    </div>
  </div>

  <!-- PAGE 12 -->
  <div class="doc-page">
    <div class="page-num">((...૧૨...))</div>
    <div class="page-content">
    <p class="p-legal-noindent">
      તમામ રકમો વેચાણ આપનાર અગર મજકુર સોસાયટી તેમની સગવડ મુજબ વેચાણ લેનાર વતી વેચાણ લેનારનાં ખર્ચે અને જોખમે જે તે સરકારી અર્ધ સરકારી વિગેરે સંસ્થાને ચુકવી શકશે અને ત્યારબાદ વેચાણ આપનાર અગર મજકુર સોસાયટી તેવી ચુકવેલ રકમો ૧૨ ટકા ના વાર્ષિક વ્યાજ સહીત વેચાણ લેનાર પાસેથી વસુલ કરવા હકકદાર રહેશે અને તેવી રકમ વસુલ કરવા વેચાણ આપનાર અગર મજકુર સોસાયટી તમામ કાયદેસરની કાર્યવાહી કરી શકશે અને તે રકમો વસુલ કરવા અંગેનાં ખર્ચ તથા નુકશાનની તમામ જવાબદારી વેચાણ લેનારની હોવાની ગણાશે તેમ છતાં પણ જો તેવી રકમો ચુકવવાની જવાબદારીમાં વેચાણ લેનાર કસુર કરે તો તે અંગે વેચાણ આપનાર અગર મજકુર સોસાયટી બોર્ડ ઓફ નોમીનીઝ, જીલ્લા રજીસ્ટ્રાર સહકારી મંડળીઓ, રેરા કે અન્ય સક્ષમ ઓથોરીટી સમક્ષ જરૂરી દાદ માંગી તેવી રકમ વસુલ કરી શકશે.
    </p>
    <p class="p-legal">
      <b>(જે)</b> મજકુર યુનીટના વેચાણ લેનાર આ દસ્તાવેજથી કુલ સંપૂર્ણ માલિક કબજેદાર થયેલ હોઈ તેથી મજકુર યુનિટના વપરાશ-ઉપયોગ બાબતે યોગ્ય ધ્યાન આપવામાં ન આવે તેવા સમયે મજકુર યુનીટને કે તેમના આંશિક ભાગને નુકશાન થવા સંભવ છે જેવા કે સંડાસ, બાથરૂમ, કિચન, વોશ બેઝીનમાં એસીડ, કેમીકલ અને ગરમ પાણીનો ઉપયોગ કરવાના કારણે તેમજ બારી દરવાજાઓ, જાળી, ચકલા વિગેરેના અયોગ્ય અને બીન આવડત ભર્યા વપરાશના કારણે તેના સ્ક્રુ, નટ બોલ્ટ, વાઈસર, પેકીંગ ઢીલા કે બગડી શકે છે જેથી વેચાણ લેનારે આવી મુળભુત બાબતોની જાણકારી રાખીને પોતાના યુનિટનો અને કોમન સુવિધાઓનો વપરાશ ઉપયોગ કરવા-કરાવવાનો રહેશે અન્યથા આવી સામાન્ય અને વપરાશી ભુલના કારણે ઉદભવતા પ્રશ્નો બાબતે વેચાણ આપનાર જવાબદાર રહેશે નહીં અને તેવા તમામ ઉદભવતા પ્રશ્નો, ખર્ચ અને જોખમની જવાબદારી વેચાણ લેનારની ગણાશે તેમજ મજકુર યોજનાની તમામ કોમન ફેસીલીટીઝ તથા એમીનીટીઝનો વાપર-ઉપયોગ વેચાણ લેનારે મજકુર યોજનાના અન્ય સભ્યો સાથે મળીને સંયુક્ત રીતે તેમજ કાયદેસર અધીકૃત રીતે કરવાનો છે અને રહેશે.
    </p>
    <p class="p-legal">
      <b>(કે)</b> મજકુર મીલકતનો ઉપયોગ વેચાણ લેનારે માત્ર રહેણાંક/વાણિજ્યનાં હેતુ સારૂ કરવાનો છે અને રહેશે તેમજ મજકુર મીલકતનો ઉપયોગ મજકુર યોજનાના અન્ય સભ્યોને કોઈપણ જાતનું નુકશાન ન થાય તે રીતે કરવાનો રહેશે, તેમ છતાં જો વેચાણ લેનાર રહેણાંક સિવાયનો કોઈ ઉપયોગ કરે અને તેને કારણે મજકુર સોસાયટી કે મજકુર યોજનાના કોઈપણ સભ્યને કોઈપણ જાતનાં ખર્ચ કે નુકશાનમાં ઊતરવું પડે તો તેની સઘળી જવાબદારી વેચાણ લેનારની રહેશે.
    </p>
  
    </div>
  </div>

  <!-- PAGE 13 -->
  <div class="doc-page">
    <div class="page-num">((...૧૩...))</div>
    <div class="page-content">
    <p class="p-legal-noindent">
      <b>(એલ)</b>મજકુર યુનીટનો વેચાણ લેનારે જાતે તેમજ પોતાના ખર્ચે વહીવટ કરવાનો રહેશે એટલે કે બીજીતરફવાળાએ વેચાણ રાખેલ મજકુર યોજના/મીલકતમાં બીજીતરફવાળાએ અગર તેના કુટુંબનાં સભ્યોએ ગંદકી કરવાની નથી. બીજીતરફવાળાએ વેચાણ રાખેલ મજકુર મીલકતમાંથી પસાર થતી અન્ય મિલકતોની સહિયારી ડ્રેનેજ, પાણીની લાઈનો, ઈલેક્ટ્રીક, ટેલિફોન, ગેસની લાઈનોના મરામત કરવા/કરાવવાના સમયે અન્ય મીલકતના માલિકો, કારીગરો, મજુરો, ટેકનિશીયનોને તેવા મરામતના સમયે મજકુરમીલતમાં પ્રવેશ કરવા/કરાવવા બાબતે વાદ-વિરોધ કરી/કરાવી શકશે નહિં. આવા મરામતના સમયે કોઈપણ પ્રકારનુ નુકશાન તમારા વતી અને તરફથીનાઓ દ્વારા થાય તો તેવા નુકશાનીની રકમ અન્ય સહમાલિકો/સોસાયટીમાં ભરપાઈ કરવાની જવાબદારી બીજીતરફવાળાની રહેશે.
    </p>
    <p class="p-legal">
      <b>(એમ)</b>મજકુર યુનીટનો વેચાણ લેનારે જાતે તેમજ પોતાના ખર્ચે વહીવટ કરવાનો રહેશે એટલે કે બીજીતરફવાળાએ વેચાણ રાખેલ મજકુર મીલકતમાં બીજીતરફવાળાએ અગર તેનાં કુટુંબનાં સભ્યોએ ગંદકી કરવાની નથી.
    </p>
    <p class="p-legal">
      <b>(એન)</b> વેચાણ લેનારે મજકુર યુનીટ અંગેનો કોઈપણ જાતનો સરસામાન, રેતી, ઈંટો કે અન્ય કોઈપણ જાતનો સામાન મજકુર યોજનાની કોમન જગ્યા ઉપર કે કોમન રસ્તા, સીડી, ફોયર, માર્જીન ઉપર કે અન્ય કોઈપણ યુનીટ પાસે કે કોઈને પણ નડે કે નુકશાન થાય તે રીતે રાખવાનો નથી તેમજ વેચાણ લેનારે મજકુર મીલકતમાં કોઈપણ જાતની ગેરકાયદેસરની ચીજવસ્તુઓ લાવવાની નથી તેમજ મજકુર યોજનાની કોમન જગ્યામાં કોઈપણ જાતનું નુકશાન થાય તે મુજબનો કોઈપણ જાતનો ભારે માલસામાન કે ચીજવસ્તુઓ કયારેય લાવવાની નથી અને જો અનિવાર્ય સંજોગોમાં કોઈ પણ જાતનો ભારે માલસામાન જે કાયદેસરનો હોય તે પણ લાવવાની જરૂરીયાત ઉપસ્થીત થાય, તો વેચાણ લેનારે મજકુર સોસાયટીની અગર વેચાણ આપનારની લેખીત મંજુરી વગર લાવવા લઈ જવાનો નથી.
    </p>
    <p class="p-legal">
      <b>(ઓ)</b>વેચાણ લેનારે વેચાણ રાખેલ મજકુર યુનીટ અન્ય કોઈપણ યુનીટ સાથે વેચાણ આપનાર અગર મજકુર સોસાયટીની તેમજ સક્ષમ ઓથોરીટીની લેખીત પરવાનગી લીધા વગર કોઈપણ સંજોગોમાં એકત્રીત કરવા-કરાવવાની નથી કે વેચાણ રાખેલ યુનીટનું બે કે તેથી વધુ યુનીટમાં વિભાજન કરવા-કરાવવાનું નથી કે તેવા યુનીટોનું વેચાણ કરવા-કરાવવાનું નથી.
    </p>
    <p class="p-legal">
      <b>(પી)</b> બીજીતરફવાળાએ વેચાણ રાખેલ મજકુર યુનીટ સીવાયની સદરહું મજકુર યોજનાની કોઈપણ મીલકત એટલે કે કોઈપણ યુનીટ એકતરફવાળા વેચાણ આપનાર પોતાની ઈચ્છા મુજબ કોઈપણ
    </p>
  
    </div>
  </div>

  <!-- PAGE 14 -->
  <div class="doc-page">
    <div class="page-num">((...૧૪...))</div>
    <div class="page-content">
    <p class="p-legal-noindent">
      વ્યક્તિને તેમજ કોઈપણ સમયે વેચાણ કરવા હકકદાર છે અને તે અંગે વેચાણ લેનારે કોઈપણ જાતની તકરાર હાલ કે ભવિષ્યમાં લેવડાવવાની નથી.
    </p>
    <p class="p-legal">
      <b>(ક્યુ)</b>બીજીતરફવાળાએ વેચાણ રાખેલ મજકુર મીલકત બીજીતરફવાળાએ કોઈપણ જગ્યાએ કે કોઈપણ વ્યક્તિને વેચાણ આપનાર અગર મજકુર સોસાયટીની લેખીત મંજુરી લીધા સીવાય કોઈપણ રીતે તબદીલ, વેચાણ કે ગીરો મુકવાની નથી તેમજ તેવું સુચીત વેચાણ કરતાં અગાઉ એકતરફવાળાએ કે સુચીત વેચાણ લેનારે મજકુર સોસાયટીમાં અગર વેચાણ આપનાર પાસે યુનિટની ટ્રાન્સફર ફીની રકમ અગર વહીવટી ફાળાની નકકી કરેલી રકમ ફરજીયાત ભરપાઈ કરવાની છે અને રહેશે.
    </p>
    <p class="p-legal">
      <b>(૫)</b> વધુમાં સદરહું <b>“સેન્ટોરા”</b> નામની યોજનાનું વપરાશનું પરમીશન (બી.યુ) આવી ગયા પછી સદરહું જમીન ઉપર આવેલ તમામ કોમન સુવિધાઓમાં અમો વેચાણ આપનારનો કોઈ હકક, હિસ્સો રહેશે નહીં અને ભવિષ્યમાં એફએસઆઈ માં વધારો થાય તો તેમાં પણ અમો વેચાણ આપનારનો કોઈ હકક હિસ્સો રહેશે નહીં અને <b>“સેન્ટોરા”</b> નામની યોજનાના તમામ સભ્યોનો સંયુકત હકક રહેશે.
    </p>
    <p class="p-legal">
      <b>(૬)</b> મજકુર યુનીટ આ વેચાણ દસ્તાવેજના આધારે તમામ સરકારી કે ગ્રામ પંચાયતના રેકર્ડમાં વેચાણ લેનાર પોતાના નામે ટ્રાન્સફર કરાવી શકે છે અને મજકુર યુનીટ વેચાણ લેનારનાં નામે ટ્રાન્સફર કરાવવા સારૂ જ્યાં જ્યાં અને જ્યારે જ્યારે જે જે સહીઓ, સાક્ષીઓ, કબુલાતો, ચીજો વિગેરેની જરૂર પડે ત્યાં ત્યાં અને ત્યારે ત્યારે તે તે સહીઓ કબુલાતો ચીજો વિગેરે કરી આપવા વેચાણ આપનાર તથા તેનાં ભાગીદારો વિગેરે તમામ બંધાયેલા છે અને રહેશે અને તે અંગેનો જે કાંઈ ખર્ચ થાય તે વેચાણ લેનારે ભોગવવાનો રહેશે.
    </p>
    <p class="p-legal">
      <b>(૭)</b> મજકુર યુનિટનો કબજો વેચાણ લેનારને સોંપવામાં આવે ત્યારથી ૫ (પાંચ) વર્ષ દરમ્યાન જો વેચાણ લેનારને મજકુર યુનિટ અગર તેના બિલ્ડીંગના ફકત સ્ટ્રકચરર બાંધકામમાં કોઈ ક્ષતિ અગર ખામી જણાય અગર મજકુર યોજનાની જનરલ સેવામાં ચુક જણાય તો તેની લેખિત જાણ વેચાણ આપનારને કરવાની રહેશે અને તેવી લેખિત જાણ વેચાણ આપનારને મળેથી વેચાણ આપનારે જ્યાં શકય હોય તે તમામ જગ્યાએ સ્વખર્ચે તેવી ખામીઓ સુધારો કરી આપવાનો રહેશે.
    </p>
    <p class="p-legal">
      મજકુર મિલકત/યુનિટના બાંધકામની ક્ષતિ અગર ખામી વેચાણ આપનારની નિયંત્રણ બહારના સંજોગોના કારણે, કુદરતી આફતના કારણે, કારીગરીની ખામીના કારણે અગર વેચાણ લેનાર, તેના કારીગરો સભ્યો વિગેરેની ભુલના કારણે તેમજ તેમના અયોગ્ય વપરાશ-ઉપયોગના કારણે કોઈ ખામી અગર ક્ષતિ થયેલ હોય તો વેચાણ આપનાર તેવી ખામી અગર ક્ષતિ દુર કરી
    </p>
  
    </div>
  </div>

  <!-- PAGE 15 -->
  <div class="doc-page">
    <div class="page-num">((...૧૫...))</div>
    <div class="page-content">
    <p class="p-legal-noindent">
      આપવા અગર સુધારો કરી આપવા અગર વળતર આપવા બંધાયેલા રહેશે નહી.
    </p>
    <p class="p-legal">
      <b>(૮)</b> જો આ વેચાણ દસ્તાવેજમાં જણાવેલ કોઈપણ શરતો, જોગવાઈઓ અને જવાબદારીઓ અંગે પક્ષકારો વચ્ચે મતભેદ કે તકરાર ઉપસ્થિત થાય તો તેનું નિરાકરણ બંને પક્ષકારોએ વાટાઘાટોથી કરવાનું રહેશે તેમ છતાં જો નિરાકરણ ન આવે તો જે તે પક્ષકાર ગુજરાત રીયલ એસ્ટેટ રેગ્યુલેશનના નિવેડા અધીકારી દ્વારા નિકાલ કરવામાં આવશે.
    </p>
    <p class="p-legal">
      <b>(૯)</b> આ કરારની કોઈપણ જોગવાઈ, ઉકત અધિનિયમ અથવા તે હેઠળ ઘડવામાં આવેલા નિયમો અને વિનિયમો હેઠળ અથવા લાગુ પડવાપાત્ર અન્ય કાયદાઓ હેઠળ રદ કરવા અથવા બિનઅમલપાત્ર બનાવવાનું નકકી કરવામાં આવે તો, આવી જોગવાઈઓ, તે આ કરારના હેતુ સાથે અસંગત હોય એટલા પુરતી અને આ અધિનિયમ અથવા તે હેઠળ ઘડવામાં આવેલા નિયમો અથવા લાગુ પડતા કાયદાઓ સાથે તે અનુરૂપ હોવી જરૂરી હોય તેટલા પ્રમાણમાં તે સુધારાયેલી અથવા રદ થયેલી ગણાશે અને આ કરારની બાકીની જોગવાઈઓ, આ કરારના અમલ વખતે લાગુ પડતી હતી એ જ રીતે માન્ય અને અમલપાત્ર રહેશે.
    </p>
    <p class="p-legal">
      <b>(૧૦)</b>મજકુર મીલકત અંગેનો આ વેચાણ દસ્તાવેજ ગાંધીનગર (ઝોન-૨) ના મે. સબ-રજીસ્ટ્રારશ્રી ની કચેરીમાં નોંધણી માટે રજુ કરેલ છે અને મજકુર મીલકતનો આ વેચાણ દસ્તાવેજ કરવા સારૂ થતો તમામ ખર્ચો જેવો સ્ટેમ્પ, રજીસ્ટ્રેશન ફી, ટાઈપીંગ ખર્ચ, વકીલ ફી વિગેરે તમામ ખર્ચ તમો વેચાણ લેનારે ભોગવેલ છે.
    </p>
    <p class="p-legal">
      <b>(૧૧)</b>વધુમાં સદરહું <b>“સેન્ટોરા”</b> નામની યોજનાનું વપરાશનું પરમીશન (બી.યુ) આવી ગયા પછી “સેન્ટોરા” નામની યોજના ટેરેસ તેમજ તમામ કોમન એરીયા અને કોમન સુવિધાઓમાં અમો વેચાણ આપનારનો ભવિષ્યમાં કોઈ હકક, હિસ્સો રહેશે નહીં અને ભવિષ્યમાં એફએસઆઈ માં વધારો થાય તો તેમાં પણ અમો વેચાણ આપનારનો કોઈ હકક હિસ્સો રહેશે નહીં પરંતુ તે <b>“સેન્ટોરા”</b> નામની યોજનાના તમામ સોસાયટીના સભ્યોનો સંયુકત હકક રહેશે.
    </p>

    <div class="schedule-title">પરિશિષ્ટ-૧</div>
    <div class="schedule-subtitle">મજકુર સઘળી જમીનનું વર્ણન</div>
    <p class="p-legal">
      જત રજીસ્ટ્રેશન ડીસ્ટ્રીક્ટ ગાંધીનગર સબ-ડીસ્ટ્રીક્ટ ગાંધીનગર (ઝોન-૨) ના ગાંધીનગર તાલુકાના મોજે ગામ ખોરજની સીમના સર્વે નંબર : ૩૫૩/૩ ની ૬૮૮૦ ચો.મી. જમીનનો ટી.પી.સ્કીમ નંબર : ૪૦૯/અ (ખોરજ-ત્રાગડ) માં સમાવેશ થતા તે અન્વયે ફાળવેલ ફા.પ્લોટ નં. ૮૨ની ૪૧૨૮ ચો.મી. જમીનનો સીટી સર્વે રેકર્ડમાં સમાવેશ થતા તેને સીટી સર્વે વોર્ડ-ખોરજ(બિનખેતી) ના શીટ નંબર : NA99 અન્વયે ફાળવવામાં આવેલ સીટી સર્વે નંબર : NA353/3 ની કુલ ૪૧૨૮ ચો.મી.ના ક્ષેત્રફળની મલ્ટીપર્પઝના હેતુની બિનખેતીની જમીન તથા સર્વે નંબર : ૩૫૬/૨ ની કુલ ૭૨૮૪
    </p>
  
    </div>
  </div>

  <!-- PAGE 16 -->
  <div class="doc-page">
    <div class="page-num">((...૧૬...))</div>
    <div class="page-content">
    <p class="p-legal-noindent">
      ચો.મી. જમીનનો ટી.પી.સ્કીમ નંબર : ૪૦૯/અ (ખોરજ-ત્રાગડ) માં સમાવેશ થતા તે અન્વયે ફાળવેલ ફા.પ્લોટ નં. ૮૭ ની ૪૩૭૦ ચો.મી. જમીનનો સીટી સર્વે રેકર્ડમાં સમાવેશ થતા તેને સીટી સર્વે વોર્ડ-ખોરજ(બિનખેતી) ના શીટ નંબર : NA99 અન્વયે ફાળવવામાં આવેલ સીટી સર્વે નંબર : NA356/2P1 ની કુલ ૪૩૭૦ ચો.મી.ના ક્ષેત્રફળની મલ્ટીપર્પઝના હેતુની બિનખેતીની જમીન આવેલ અને બંને સીટી સર્વે નંબરનું એકત્રીતકરણ કરતા એકત્રીત સીટી સર્વે નં.NA353/3 ની કુલ્લે ૮૪૯૮ ચો.મી ના ક્ષેત્રફળની મલ્ટીપર્પઝના હેતુની બિનખેતીની જમીન તથા તેનાં ખુંટ ચારની વિગત.
    </p>

    <div class="spec-grid" style="margin: 14px 0;">
      <div class="spec-row"><div class="spec-key">પૂર્વ</div><div class="spec-colon">:</div><div class="spec-val">ફા.પ્લોટ નંબર : ૮૧ વાળી જમીન</div></div>
      <div class="spec-row"><div class="spec-key">પશ્ચિમ</div><div class="spec-colon">:</div><div class="spec-val">૧૮ મીટર ટી.પી.રોડ</div></div>
      <div class="spec-row"><div class="spec-key">ઉત્તાર</div><div class="spec-colon">:</div><div class="spec-val">૧૮ મીટર ટી.પી.રોડ</div></div>
      <div class="spec-row"><div class="spec-key">દક્ષિણ</div><div class="spec-colon">:</div><div class="spec-val">રીઝર્વેશન પ્લોટ</div></div>
    </div>

    <div class="schedule-title">પરિશિષ્ટ-૨</div>
    <div class="schedule-subtitle">મજકુર મીલકતનું વર્ણન</div>
    <p class="p-legal">
      જત રજીસ્ટ્રેશન ડીસ્ટ્રીક્ટ ગાંધીનગર સબ-ડીસ્ટ્રીક્ટ ગાંધીનગર (ઝોન-૨) ના ગાંધીનગર તાલુકાના મોજે ગામ ખોરજની સીમના સર્વે નંબર : ૩૫૩/૩ ની ૬૮૮૦ ચો.મી. જમીનનો ટી.પી.સ્કીમ નંબર : ૪૦૯/અ (ખોરજ-ત્રાગડ) માં સમાવેશ થતા તે અન્વયે ફાળવેલ ફા.પ્લોટ નં. ૮૨ની ૪૧૨૮ ચો.મી. જમીનનો સીટી સર્વે રેકર્ડમાં સમાવેશ થતા તેને સીટી સર્વે વોર્ડ-ખોરજ(બિનખેતી) ના શીટ નંબર : NA99 અન્વયે ફાળવવામાં આવેલ સીટી સર્વે નંબર : NA353/3 ની કુલ ૪૧૨૮ ચો.મી.ના ક્ષેત્રફળની મલ્ટીપર્પઝના હેતુની બિનખેતીની જમીન તથા સર્વે નંબર : ૩૫૬/૨ ની કુલ ૭૨૮૪ ચો.મી. જમીનનો ટી.પી.સ્કીમ નંબર : ૪૦૯/અ (ખોરજ-ત્રાગડ) માં સમાવેશ થતા તે અન્વયે ફાળવેલ ફા.પ્લોટ નં. ૮૭ ની ૪૩૭૦ ચો.મી. જમીનનો સીટી સર્વે રેકર્ડમાં સમાવેશ થતા તેને સીટી સર્વે વોર્ડ-ખોરજ(બિનખેતી) ના શીટ નંબર : NA99 અન્વયે ફાળવવામાં આવેલ સીટી સર્વે નંબર : NA356/2P1 ની કુલ ૪૩૭૦ ચો.મી.ના ક્ષેત્રફળની મલ્ટીપર્પઝના હેતુની બિનખેતીની જમીન આવેલ અને બંને સીટી સર્વે નંબરનું એકત્રીતકરણ કરતા એકત્રીત સીટી સર્વે નં.NA353/3 ની કુલ્લે ૮૪૯૮ ચો.મી ના ક્ષેત્રફળની મલ્ટીપર્પઝના હેતુની બિનખેતીની જમીનમાં મુકવામાં આવેલ <b>“સેન્ટોરા”</b> નામની યોજનાની નીચે જણાવેલ મીલકત તથા મજકુર રહેણાંક યોજનામાં મુકવામાં આવેલ કોમન એરીયા, કોમન એમીનીટીઝ અને ફેસીલીટીઝના વગર વહેંચાયેલા હકકો સહીતની મીલકતના ખુંટ ચારની વિગત :-
    </p>

    <div class="spec-row" style="margin-top: 10px;">
      <div class="spec-key">બ્લોક નંબર</div><div class="spec-colon">:</div><div class="spec-val"><span class="val-bold">${ctx.block}</span></div>
    </div>
  
    </div>
  </div>

  <!-- PAGE 17 -->
  <div class="doc-page">
    <div class="page-num">((...૧૭...))</div>
    <div class="page-content">
    <div class="spec-grid">
      <div class="spec-row"><div class="spec-key">${ctx.unitTypeGujarati} નંબર</div><div class="spec-colon">:</div><div class="spec-val"><span class="val-bold">${ctx.unitNo}</span></div></div>
      <div class="spec-row"><div class="spec-key">માળ/ફલોર</div><div class="spec-colon">:</div><div class="spec-val"><span class="val-bold">${ctx.floorGujarati}</span></div></div>
      <div class="spec-row"><div class="spec-key">જમીનનો વ.વ. હિસ્સો</div><div class="spec-colon">:</div><div class="spec-val"><span class="val-bold">${toGujaratiDigits(ctx.plotAreaSqmt)}</span> ચો.મી.</div></div>
      <div class="spec-row"><div class="spec-key">કારપેટ ક્ષેત્રફળ</div><div class="spec-colon">:</div><div class="spec-val"><span class="val-bold">${toGujaratiDigits(ctx.reraCarpetSqmt)}</span> ચો.મી.</div></div>
      <div class="spec-row"><div class="spec-key">બાલ્કની/વોશ એરીયા</div><div class="spec-colon">:</div><div class="spec-val"><span class="val-bold">${toGujaratiDigits(ctx.washBalconySqmt)}</span> ચો.મી.</div></div>
      <div class="spec-row"><div class="spec-key">કુલ ક્ષેત્રફળ</div><div class="spec-colon">:</div><div class="spec-val"><span class="val-bold">${toGujaratiDigits(ctx.builtUpSqmt)}</span> ચો.મી.</div></div>
      <div class="spec-row"><div class="spec-key">ટેરેસ એરીયા</div><div class="spec-colon">:</div><div class="spec-val"><span class="val-bold">${ctx.openTerraceSqmt > 0 ? toGujaratiDigits(ctx.openTerraceSqmt) + ' ચો.મી.' : '–'}</span> (ઓપન ટુ સ્કાય વાપર ઉપયોગ કરવા)</div></div>
    </div>

    <p style="text-align: center; font-weight: 800; margin: 12px 0 6px 0;">:: ખુંટચારની વિગત ::</p>
    <div class="spec-grid">
      <div class="spec-row"><div class="spec-key">પૂર્વ</div><div class="spec-colon">:</div><div class="spec-val"><span class="val-bold">${ctx.east}</span></div></div>
      <div class="spec-row"><div class="spec-key">પશ્ચિમ</div><div class="spec-colon">:</div><div class="spec-val"><span class="val-bold">${ctx.west}</span></div></div>
      <div class="spec-row"><div class="spec-key">ઉત્તાર</div><div class="spec-colon">:</div><div class="spec-val"><span class="val-bold">${ctx.north}</span></div></div>
      <div class="spec-row"><div class="spec-key">દક્ષિણ</div><div class="spec-colon">:</div><div class="spec-val"><span class="val-bold">${ctx.south}</span></div></div>
    </div>
    <p class="p-legal-noindent" style="text-align: center; font-style: italic; margin-bottom: 12px;">એ રીતે ખુંટચાર વચલી સઘળી મીલકત.</p>

    <div class="schedule-title">પરિશિષ્ટ-૩</div>
    <div class="schedule-subtitle">કોમન એમીનીટીઝ તથા ફેસીલીટીઝની વિગત</div>
    <p class="p-legal">
      સદર <b>“સેન્ટોરા”</b> નામની યોજનામાં મેઈન ગેટ, સીકયોરીટી કેબીન, લીફટ, સી.સી.ટી.વી. કેમેરા, ૨૪ કલાક પાણીની સુવિધા, ગાર્ડન, ચિલ્ડ્રન પ્લે એરીયા વિગેરેની સુવિધાઓનો કોમન ઉપયોગ કરવાના હકકો સહીતની મીલકત.
    </p>

    <p class="p-legal">
      ઉપર મુજબનો આ વેચાણ દસ્તાવેજ પક્ષકારોએ પોતાની રાજીખુશીથી તથા અકકલ હોંશીયારીથી શુદ્ધ બુદ્ધિપૂર્વક કોઈના કોઈપણ જાતના દાબ દબાણ વગર વાંચી, વંચાવી, સમજી વિચારીને કરેલ છે જે પક્ષકારોને તથા તેમના હાલના તથા વખતો વખતના વંશ, વાલી, વારસો, એસાઈની, એકઝીકયુટર્સ, એડમીનીસ્ટ્રેટર્સ, સકસેસર્સ વિગેરે તમામને કબુલ મંજુર અને બંધનકર્તા છે અને રહેશે. ઉપર લખ્યુ તે સહી છે.
    </p>

    <p class="p-legal-noindent" style="margin-top: 10px;">
      આજરોજ તા. <span class="val-bold">${ctx.dayGuj}</span> મી માહે <span class="val-bold">${ctx.monthGuj}</span> સને ૨૦૨૬ના રોજ અમદાવાદ મુકામે.
    </p>
    <p class="p-legal-noindent">
      અત્રે ............................... મતુ, અત્રે ............................... શાખ.
    </p>

    <div class="sign-area">
      <div class="sign-col">
        <div class="sign-title">એકતરફવાળા/વેચાણ આપનાર :-</div>
        <div style="font-size: 12px; font-weight: 600;">રૂદ્ર ડેવલોપર્સ એ નામની ભાગીદારી પેઢીના વતી અને તરફથી તેના વહીવટકર્તા ભાગ</div>
        <div class="sign-line">...................................................<br/>( &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; )</div>
      </div>
      <div class="sign-col">
        <div class="sign-title">સાક્ષી :-</div>
        <div style="margin-top: 14px; font-size: 12px;">૧. ...................................................</div>
        <div style="margin-top: 24px; font-size: 12px;">૨. ...................................................</div>
      </div>
    </div>
  
    </div>
  </div>

</body>
</html>`;
}

// ==========================================
// 2. BANAKHAT GENERATOR (બાનાખતનો કરાર - 27 PAGES)
// ==========================================
export function generateBanakhatHtml(ctx: DocContextData): string {
  return `<!DOCTYPE html>
<html lang="gu">
<head>
  <meta charset="UTF-8">
  <title>બાનાખતનો કરાર - ${ctx.unitNo}</title>
  ${LEGAL_DOC_CSS}
</head>
<body>

  <!-- PAGE 1 -->
  <div class="doc-page stamp-deed">
    <div class="page-content">
    <div class="main-heading">બાનાખતનો કરાર</div>
    <div class="sub-heading">(કબજા સીવાય)</div>
    <div class="double-rule"></div>
    
    <div class="party-block">
      <table style="width: 100%; border: none;">
        <tr>
          <td style="width: 135px; vertical-align: top; font-weight: 800; border: none; padding: 2px 0;">એક તરફવાળા:-<br/>વેચાણ આપનાર</td>
          <td style="vertical-align: top; border: none; padding: 2px 0;">
            <b>રૂદ્ર ડેવલોપર્સ</b> એ નામની ભાગીદારી પેઢી<br/>
            <b>PAN NO. : ABKFR 7901 A</b><br/>
            જેની ઓફીસ :- “સેન્ટોરા”, લુબી કોર્પોરેટ હાઉસ રોડ, ત્રાગડ અંડરપાસ, વૈષ્ણદેવી સર્કલની બાજુમાં, ખોરજ, અમદાવાદ-૩૮૨૪૨૧ મુકામે આવેલ જેના વતી અને તરફથી તેના વહીવટકર્તા ભાગીદાર<br/>
            <b>૧. પ્રશાંતકુમાર હસમુખભાઈ લીંબાણી</b><br/>
            <b>૨. જેનિલ વિપુલકુમાર શીંગાળા</b><br/>
            <b>૩. ધવલ કિશોરભાઈ ડોબરીયા</b>
          </td>
        </tr>
      </table>
    </div>
    <p class="p-legal">
      "જેમને હવે પછી આ બાનાખતના કરારમાં એકતરફવાળા અને/અગર વેચાણ આપનાર અને/અગર પ્રમોટર એ રીતે સંબોધવામાં આવશે જે શબ્દનાં અર્થમાં એકતરફવાળા તથા તેના હાલના તથા વખતોવખતનાં ભાગીદારો તથા તેમનાં સકસેસર્સ, એડમીનીસ્ટ્રેટર્સ, એસાઈની વિગેરે તમામનો સમાવેશ થયેલો ગણવાનો છે."
    </p>
  
    </div>
  </div>

  <!-- PAGE 2 -->
  <div class="doc-page">
    <div class="page-num">((... ૨ ...))</div>
    <div class="page-content">
    ${renderBuyerPartyBlock(ctx)}
    <p class="p-legal">
      "જેમને હવે પછી આ બાનાખતના કરારમાં બીજીતરફવાળા અને/અગર વેચાણ લેનાર અને/અગર એલોટી એ રીતે સંબોધવામાં આવશે જે શબ્દનાં અર્થમાં બીજીતરફવાળા તથા તેના હાલના તથા વખતો વખતનાં વંશ, વાલી, વારસો, સકસેસર્સ, એડમીનીસ્ટ્રેટર્સ, એસાઈની વિગેરે તમામનો સમાવેશ થયેલો ગણવાનો છે."
    </p>

    <p class="p-legal">
      <b>(એ)...</b>રજીસ્ટ્રેશન ડીસ્ટ્રીક્ટ ગાંધીનગર સબ-ડીસ્ટ્રીક્ટ ગાંધીનગર (ઝોન-૨) ના ગાંધીનગર તાલુકાના મોજે ગામ ખોરજની સીમના સર્વે નંબર : ૩૫૩/૩ ની ૬૮૮૦ ચો.મી. જમીનનો ટી.પી.સ્કીમ નંબર : ૪૦૯/અ (ખોરજ-ત્રાગડ) માં સમાવેશ થતા તે અન્વયે ફાળવેલ ફા.પ્લોટ નં. ૮૨ની ૪૧૨૮ ચો.મી. જમીનનો સીટી સર્વે રેકર્ડમાં સમાવેશ થતા તેને સીટી સર્વે વોર્ડ-ખોરજ(બિનખેતી) ના શીટ નંબર : NA99 અન્વયે ફાળવવામાં આવેલ સીટી સર્વે નંબર : NA353/3 ની કુલ ૪૧૨૮ ચો.મી.ના ક્ષેત્રફળની મલ્ટીપર્પઝના હેતુની બિનખેતીની જમીન તથા સર્વે નંબર : ૩૫૬/૨ ની કુલ ૭૨૮૪ ચો.મી. જમીનનો ટી.પી.સ્કીમ નંબર : ૪૦૯/અ (ખોરજ-ત્રાગડ) માં સમાવેશ થતા તે અન્વયે ફાળવેલ ફા.પ્લોટ નં. ૮૭ ની ૪૩૭૦ ચો.મી. જમીનનો સીટી સર્વે રેકર્ડમાં સમાવેશ થતા તેને સીટી સર્વે વોર્ડ-ખોરજ(બિનખેતી) ના શીટ નંબર : NA99 અન્વયે ફાળવવામાં આવેલ સીટી સર્વે નંબર : NA356/2P1 ની કુલ ૪૩૭૦ ચો.મી.ના ક્ષેત્રફળની મલ્ટીપર્પઝના હેતુની બિનખેતીની જમીન આવેલ અને બંને સીટી સર્વે નંબરનું એકત્રીતકરણ કરતા એકત્રીત સીટી સર્વે નં.NA353/3 ની કુલ્લે ૮૪૯૮ ચો.મી ના ક્ષેત્રફળની મલ્ટીપર્પઝના હેતુની બિનખેતીની જમીન કે જેનું વિગતવાર વર્ણન આ સાથેના પરિશીષ્ટ-૧ માં દર્શાવ્યા મુજબનુ છે કે જેને હવે પછી આ વેચાણ બાનાખતમાં <b>“મજકુર સઘળી જમીન”</b> એ રીતે સંબોધવામાં આવશે તે મજકુર સઘળી જમીન એકતરફવાળા વેચાણ આપનારની ભાગીદારી પેઢીની કુલ સંપૂર્ણ માલીકી પ્રત્યક્ષ કબજા ભોગવટામાં કોઈના કોઈપણ જાતના અવરોધ કે અંતરાય સીવાય આવેલી જમીન છે.
    </p>

    <p class="p-legal">
      <b>(બી)...</b>સદર સર્વે નંબર : ૩૫૩/૩ ની જમીનનો ટી.પી.સ્કીમ નંબર : ૪૦૯/અ માં સમાવેશ થતા તે અન્વયે ફાળવેલ ફા.પ્લોટ નં. ૮૨ ની ૪૧૨૮ ચો.મી. જમીનને બીનખેતીની મંજુરી અર્થે મહે.જીલ્લા કલેકટરશ્રી, ગાંધીનગર સાહેબશ્રીની કચેરીમાં અરજી કરેલ અને તે અરજી અન્વયે
    </p>
  
    </div>
  </div>

  <!-- PAGE 3 -->
  <div class="doc-page">
    <div class="page-num">((... ૩ ...))</div>
    <div class="page-content">
    <p class="p-legal-noindent">
      મહે.જીલ્લા કલેકટરશ્રી, ગાંધીનગર સાહેબશ્રીના હુકમ નંબર : ૩૪૫/૦૬/૦૩/૦૫૬/૨૦૨૧ થી તા.૧૫-૦૨-૨૦૨૧ ના રોજ ૪૧૨૮ ચો.મી જમીનને મલ્ટીપર્પઝ હેતુ સારૂ બિનખેતીની મંજુરી આપવામાં આવેલ જે અંગેની ફેરફાર નોંધ ગામના નમુના નંબર ૭ અને ૧૨ માં એન્ટ્રી નંબર : ૧૧૫૬૦ થી તા.૧૫-૦૨-૨૦૨૧ ના રોજ પાડવામાં આવેલ જે એન્ટ્રી પ્રમાણીત કરવામાં આવેલ છે.
    </p>
    <p class="p-legal">
      સદર સર્વે નંબર : ૩૫૬/૨ ની કુલ ૭૨૮૪ ચો.મી.જમીનનો ટી.પી.સ્કીમ નંબર : ૪૦૯/અ માં સમાવેશ થતા તે અન્વયે ફાળવેલ ફા.પ્લોટ નં. ૮૭ ની ૪૩૭૦ ચો.મી. જમીનને બીનખેતીની મંજુરી અર્થે મહે.જીલ્લા કલેકટરશ્રી, ગાંધીનગર સાહેબશ્રીની કચેરીમાં અરજી કરેલ અને તે અરજી અન્વયે મહે.જીલ્લા કલેકટરશ્રી, ગાંધીનગર સાહેબશ્રીના હુકમ નંબર : ૮૯૯/૦૬/૦૩/૦૫૬/૨૦૨૫ થી તા.૧૪-૦૪-૨૦૨૫ ના રોજ ૪૩૭૦ ચો.મી જમીનને મલ્ટીપર્પઝ હેતુ સારૂ બિનખેતીની મંજુરી આપવામાં આવેલ જે અંગેની ફેરફાર નોંધ ગામના નમુના નંબર ૭ અને ૧૨ માં એન્ટ્રી નંબર : ૧૩૩૦૧ થી તા.૧૪-૦૪-૨૦૨૫ ના રોજ પાડવામાં આવેલ જે એન્ટ્રી પ્રમાણીત કરવામાં આવેલ છે.
    </p>
    <p class="p-legal">
      <b>(સી)...</b>મજકુર ખોરજની સીમના સર્વે નંબર : ૩૫૩/૩ ની ૬૮૮૦ ચો.મી. જમીનનો ટી.પી.સ્કીમ નંબર : ૪૦૯/અ (ખોરજ-ત્રાગડ) માં સમાવેશ થતા તે અન્વયે ફાળવેલ ફા.પ્લોટ નં. ૮૨ની ૪૧૨૮ ચો.મી. જમીનનો સીટી સર્વે રેકર્ડમાં સમાવેશ થતા તેને સીટી સર્વે વોર્ડ-ખોરજ(બિનખેતી) ના શીટ નંબર : NA99 અન્વયે ફાળવવામાં આવેલ સીટી સર્વે નંબર : NA353/3 ની કુલ ૪૧૨૮ ચો.મી.ના ક્ષેત્રફળની મલ્ટીપર્પઝના હેતુની બિનખેતીની જમીન (૧) કેતન હર્ષદભાઈ પ્રજાપતિ, (૨) ઉમેશભાઈ હર્ષદભાઈ પ્રજાપતિની પ્રત્યક્ષ માલીકી કબજા ભોગવટાની આવેલ ત્યારબાદ સદર જમીન (૧) કેતન હર્ષદભાઈ પ્રજાપતિ, (૨) ઉમેશભાઈ હર્ષદભાઈ પ્રજાપતિની પાસેથી અમો વેચાણ આપનાર રૂદ્ર ડેવલોપર્સ એ નામની ભાગીદારી પેઢીએ વેચાણ રાખેલ અને વેચાણ અવેજની નકકી કરેલ રકમ ચુકતે ચુકાવી આપતા અમારી તરફેણમાં વેચાણ દસ્તાવેજ તૈયાર કરાવેલ અને તે વેચાણ દસ્તાવેજ તારીખ : ૧૨-૦૯-૨૦૨૫ ના રોજ ગાંધીનગર (ઝોન-૨) ના મે. સબ રજીસ્ટ્રારશ્રીની કચેરીમાં અનુક્રમ નં. ૨૬૫૩૬ થી નોંધવામાં આવેલ તે રજીસ્ટર્ડ વેચાણ દસ્તાવેજને આધીન સદર જમીનના અમો વેચાણ આપનાર રૂદ્ર ડેવલોપર્સ એ નામની ભાગીદારી પેઢીની પ્રત્યક્ષ માલીકી કબજા ભોગવટામાં આવેલ અને બનેલ જે બાબતની ફેરફાર નોંધ સીટી સર્વેના રેકર્ડમાં નોંધ નં. ૭૨૩ થી તા.૧૬-૦૯-૨૦૨૫ ના રોજ પાડવામાં આવેલ જે નોંધ તા.૩૦-૧૦-૨૦૨૫ ના રોજ પ્રમાણીત કરવામાં આવેલ છે.
    </p>
  
    </div>
  </div>

  <!-- PAGE 4 -->
  <div class="doc-page">
    <div class="page-num">((... ૪ ...))</div>
    <div class="page-content">
    <p class="p-legal-noindent">
      મજકુર મોજે ગામ ખોરજની સીમના સર્વે નંબર : ૩૫૬/૨ ની કુલ ૭૨૮૪ ચો.મી. જમીનનો ટી.પી.સ્કીમ નંબર : ૪૦૯/અ (ખોરજ-ત્રાગડ) માં સમાવેશ થતા તે અન્વયે ફાળવેલ ફા.પ્લોટ નં. ૮૭ ની ૪૩૭૦ ચો.મી. ના ક્ષેત્રફળની મલ્ટીપર્પઝના હેતુની બિનખેતીની જમીન (૧) ડાહ્યાભાઈ આત્મારામ પંચાલ, (૨) પ્રહલાદભાઈ આત્મારામ પંચાલ (૩) કલીબેન ઉર્ફે કૈલાસબેન તે આત્મારામ પંચાલની દિકરી તે અંબાલાલ પંચાલની પત્નિની પ્રત્યક્ષ માલીકી કબજા ભોગવટાની આવેલ ત્યારબાદ સદર જમીન (૧) ડાહ્યાભાઈ આત્મારામ પંચાલ, (૨) પ્રહલાદભાઈ આત્મારામ પંચાલ (૩) કલીબેન ઉર્ફે કૈલાસબેન તે આત્મારામ પંચાલની દિકરી તે અંબાલાલ પંચાલની પત્નિની પાસેથી અમો વેચાણ આપનાર રૂદ્ર ડેવલોપર્સ એ નામની ભાગીદારી પેઢીએ વેચાણ રાખેલ અને વેચાણ અવેજની નકકી કરેલ રકમ ચુકતે ચુકાવી આપતા અમારી તરફેણમાં વેચાણ દસ્તાવેજ તૈયાર કરાવેલ અને તે વેચાણ દસ્તાવેજ તારીખ : ૨૩-૦૪-૨૦૨૫ ના રોજ ગાંધીનગર (ઝોન-૨) ના મે. સબ રજીસ્ટ્રારશ્રીની કચેરીમાં અનુક્રમ નં. ૧૧૩૪૪ થી નોંધવામાં આવેલ તે રજીસ્ટર્ડ વેચાણ દસ્તાવેજને આધીન સદર જમીનના અમો વેચાણ આપનાર રૂદ્ર ડેવલોપર્સ એ નામની ભાગીદારી પેઢીની પ્રત્યક્ષ માલીકી કબજા ભોગવટામાં આવેલ અને બનેલ જે બાબતની ફેરફાર નોંધ સીટી સર્વેના રેકર્ડમાં નોંધ નં. ૬૩૦ થી તા.૧૩-૦૫-૨૦૨૫ ના રોજ પાડવામાં આવેલ જે નોંધ તા.૧૯-૦૬-૨૦૨૫ ના રોજ પ્રમાણીત કરવામાં આવેલ છે.
    </p>
    <p class="p-legal">
      આમ ઉપરોકત રજીસ્ટર્ડ વેચાણ દસ્તાવેજને આધીન સદર જમીનના અમો વેચાણ આપનાર રૂદ્ર ડેવલોપર્સ એ નામની ભાગીદારી પેઢીની પ્રત્યક્ષ માલીકી કબજા ભોગવટામાં આવેલ અને બનેલ.
    </p>
    <p class="p-legal">
      ત્યારબાદ સીટી સર્વે નંબર : NA353/3 ની કુલ ૪૧૨૮ ચો.મી.ના ક્ષેત્રફળની મલ્ટીપર્પઝના હેતુની બિનખેતીની જમીન તથા સીટી સર્વે નંબર : NA356/2P1 ની કુલ ૪૩૭૦ ચો.મી.ના ક્ષેત્રફળની મલ્ટીપર્પઝના હેતુની બિનખેતીની જમીનને એકત્રીત કરણ કરવા સીટી સર્વે સુપરિન્ટેન્ડેન્ટ તથા વધારાના મામલતદાર કચેરીમાં તા.૩૦/૧૨/૨૦૨૫ ના રોજ અરજી કરેલ અને તે અરજી અન્વયે બંને સીટી સર્વે નંબરમાં સમાન સત્તા પ્રકાર, એક જ માલીકી/કબજેદાર હોઈ તથા એકબીજાને લાગુ હોવાથી સીટી સર્વે સુપરિન્ટેન્ડન્ટ, ગાંધીનગર સાહેબશ્રીના હુકમ નંબર : સીટીએસ/એકત્ર/ખોરજ(બિ.ખે.)/સી.સ.નં.NA353/3, NA356/2/P/1/ ૨૦૨૬ થી તા૦૧-૦૧-૨૦૨૬ ના રોજના હુકમથી એકત્રીત સીટી સર્વે નંબર : NA353/3 નું ૮૪૯૮ ચો.મી. જમીન કરવા તથા સત્તા પ્રકાર સી કાયમ રાખવા હુકમ કરેલ છે જે બાબતની ફેરફાર નોંધ સીટી સર્વેના રેકર્ડમાં નોંધ નં. ૭૮૪ થી તા.૦૧-૦૧-૨૦૨૬
    </p>
  
    </div>
  </div>

  <!-- PAGE 5 -->
  <div class="doc-page">
    <div class="page-num">((... ૫ ...))</div>
    <div class="page-content">
    <p class="p-legal-noindent">
      ના રોજ પાડવામાં આવેલ છે જે નોંધ તા.૧૯-૦૧-૨૦૨૬ ના રોજ પ્રમાણીત કરવામાં આવેલ છે.
    </p>
    <p class="p-legal">
      <b>(ડી)...</b>મજકુર જમીન ઉ૫ર એકતરફવાળા વેચાણ આપનારે <b>“સેન્ટોરા”</b> નામની રહેણાંક/વાણિજ્ય ની યોજના મુકેલ છે અને તેના અનુસંધાને લે-આઉટ તથા બિલ્ડીંગ પ્લાન મંજુરી અર્થે ગાંધીનગર મ્યુનિસિપલ કોર્પોરેશનમાં રજુ કરેલ અને ગાંધીનગર મ્યુનિસિપલ કોર્પોરેશન દ્વારા સદરહુ યોજનામાં બ્લોક- એ, બી, સી, ડી, ઈ અને એફ ના રહેણાંક/વાણિજ્યના નકશા તા.૨૪-૦૨-૨૦૨૬ ના રોજ રજાચિઠ્ઠી ક્રમાંક :- પી.આર.એમ./GMC/૧૫૩/ખોરજ-૪૦૯-અ/૦૭/૨૦૨૫/૫૪૫૧ થી મંજુર કરેલ છે (જેને હવે પછી “મંજુર થયેલ પ્લાન” એ રીતે સંબોધવામાં આવશે) કે (જેને હવે પછી “રજાચિઠ્ઠી” એ રીતે સંબોધવામાં આવશે) આ બાનાખતના કરાર સારૂ જરૂરી લે-આઉટ પ્લાન અને રજાચિઠ્ઠીની નકલ આ સાથે એનેક્ષર-એ થી બીડેલ છે.
    </p>
    <p class="p-legal">
      <b>(ઈ)...</b>ઉપર જણાવ્યા મુજબ મંજુર થયેલ પ્લાનની રૂઈએ એકતરફવાળા વેચાણ આપનારે મજકુર જમીન ઉપર મજકુર યોજનામાં કુલ- બ્લોક- એ, બી, સી, ડી, ઈ અને એફ (૬) બિલ્ડીંગનો વિકાસ કરવાનું નકકી કરેલ છે જે સંયુકત બ્લોક-એ, બી, સી, ડી, ઈ અને એફ છે અને જેમાં બેઈઝમેન્ટમાં પાર્કિંગ અને ગ્રાઉન્ડ ફલોર ઉપર પાર્કિંગ તથા વાણિજ્ય હેતુના યુનિટો અને પ્રથમ માળ થી તેરમાં માળ સુધી મળી કુલ્લે રહેણાંક લાયક-૩૦૪ તથા વાણિજ્યના હેતુ સારૂ ૪૪ યુનીટો મળી કુલ્લે ૩૪૮ યુનિટનું બાંધકામ કરવાનાં છે.
    </p>
    <p class="p-legal">
      <b>(એફ)..</b>અને આ રીતે મજકુર જમીન એકતરફવાળા વેચાણ આપનારની કુલ સંપૂર્ણ માલીકી પ્રત્યક્ષ કબજા ભોગવટામાં કોઈના કોઈપણ જાતના અવરોધ કે અંતરાય સીવાય આવેલી જમીન છે અને મજકુર જમીન ઉપર મજકુર યોજના મુકવાનો અને તેનો વિકાસ કરવાનો, મજકુર યોજનાના તમામ યુનીટોનું વેચાણ કરવા, બાનાખત કરવા, દસ્તાવેજ કરવા વિગેરે તમામ કાર્યો કરવાનો તેમજ તેને આનુષાંગીક વેચાણ અવેજની રકમો સ્વીકારવાનો એકતરફવાળાને સંપૂર્ણ હકક અને અધીકાર છે.
    </p>
    <p class="p-legal">
      <b>(જી)...</b> બીજીતરફવાળા વેચાણ લેનાર એલોટીને મજકુર યોજનામાં રહેણાંક/વાણિજ્ય યુનિટ વેચાણ રાખવાની ઈચ્છા હોઈ એકતરફવાળા વેચાણ આપનારનો સંપર્ક કરેલ છે અને એકતરફવાળા તથા બીજીતરફવાળા વચ્ચે થયેલ વાટાઘાટો અને ચર્ચા વિચારણાના અનુસંધાને એકતરફવાળા વેચાણ આપનારે મજકુર યોજનામાંના બ્લોક નં.<span class="val-bold">${ctx.block}</span> ના <span class="val-bold">${ctx.floorGujarati}</span> માળ/ફલોર ઉપર આવેલ ${ctx.unitTypeGujarati}/દુકાન/ઓફીસ નં.<span class="val-bold">${ctx.unitNo}</span> ની <span class="val-bold">${toGujaratiDigits(ctx.reraCarpetSqmt)}</span> ચો.મી. કારપેટ એરીયાના બાંધકામવાળી
    </p>
  
    </div>
  </div>

  <!-- PAGE 6 -->
  <div class="doc-page">
    <div class="page-num">((... ૬ ...))</div>
    <div class="page-content">
    <p class="p-legal-noindent">
      મિલકત તેમજ તેમાં આવેલ <span class="val-bold">${toGujaratiDigits(ctx.washBalconySqmt)}</span> ચો.મી. બાલ્કની એરીયા તેમજ તેમાં આવેલ <span class="val-bold">${toGujaratiDigits(ctx.washBalconySqmt)}</span> ચો.મી. વોશ એરીયા સહિતની મિલકત કે જેને હવે પછી આ બાનાખતના કરારમાં <b>“મજકુર યુનિટ”</b> એ રીતે સંબોધવામાં આવશે તે મજકુર યુનિટ તેમજ મજકુર જમીન પૈકીની વરાડે પડતી વગર વહેંચાયેલ <span class="val-bold">${toGujaratiDigits(ctx.plotAreaSqmt)}</span> ચો.મી.ના હકકો સહિત (વગર વહેંચાયેલ હિસ્સો) કે જેને હવે પછી આ બાનાખતના કરારમાં <b>“મજકુર યુનિટ”</b> એ રીતે સંબોધવામાં આવશે તેમજ મજકુર યોજનામાં મંજુર થયેલ પ્લાન મુજબ મુકવામાં આવેલ કોમન એમીનીટીઝ તથા ફેસીલીટીઝ કે જેનુ વિગતવાર વર્ણન આ સાથેના <b>પરિશિષ્ટ-૨</b> માં દર્શાવ્યા મુજબનુ છે તે વાપરવાના વગર વહેંચાયેલા હકકો સહિતની સઘળી મિલકત બીજીતરફવાળા વેચાણ લેનારને વેચાણ આપવાનુ નકકી કરેલ છે.
    </p>
    <p class="p-legal-noindent">
      -મજકુર યોજનામાં મુકવામાં આવેલ કોમન એમીનીટીઝ તથા ફેસીલીટીઝ તેમજ મજકુર જમીન પૈકીનો વગર વહેંચાયેલ હિસ્સાને હવે પછી સંયુકત રીતે <b>કોમન એરીયા</b> તરીકે સંબોધવામાં આવશે.
    </p>
    <p class="p-legal-noindent">
      -મજકુર યુનિટ તથા કોમન એરીયાને હવે પછી સંયુકત રીતે <b>“મજકુર મિલકત”</b> એ રીતે સંબોધવામાં આવશે અને તેનુ વર્ણન આ સાથેના <b>પરિશિષ્ટ-૩</b> માં દર્શાવેલ છે.
    </p>
    <p class="p-legal-noindent">
      -મજકુર યુનિટની આંતરીક દિવાલોની અંદરના ક્ષેત્રફળને કારપેટ એરીયા ગણવામાં આવેલ છે જેમાં મજકુર યુનિટની બાહ્ય દિવાલો, બાલ્કની, વોશ એરીયાનો સમાવેશ થતો નથી પરંતુ મજકુર યુનિટની અંદરની વિભાજીત દિવાલો કારપેટ એરીયાનો ભાગ છે.
    </p>
    <p class="p-legal">
      <b>(એચ)..</b>બીજીતરફવાળા વેચાણ લેનાર એલોટીની માંગણી અને વિનંતીની રૂઈએ આ કરારના એકતરફવાળા વેચાણ આપનારે મજકુર યોજનાની સંપુર્ણ માહિતી જેવી કે મંજુર થયેલ પ્લાન, રજાચિઠ્ઠી, સ્પેસીફિકેશન, ડીઝાઈન કે જે એકતરફવાળાના અધિકૃત આર્કીટેકટ <b>હર્ષિત અશોકભાઈ ડોબરીયા</b> દ્વારા તૈયાર કરવામાં આવેલ છે તે વિગતો તેમજ મજકુર જમીનના અન્ય ટાઈટલ ડીડ્સ, રેવન્યુ રેકર્ડ, પરવાનગીઓ, મંજુરીઓ તેમજ મજકુર યોજનાના કોમન એરીયાની વિગતો વિગેરે કે જે રીયલ એસ્ટેટ (રેગ્યુલેશન એન્ડ ડેવલપમેન્ટ) એકટ, ૨૦૧૬ (મજકુર એકટ) તથા ધી ગુજરાત રીયલ એસ્ટેટ (રેગ્યુલેશન એન્ડ ડેવલપમેન્ટ) રૂલ્સ ૨૦૧૭ (મજકુર રૂલ્સ) મુજબ જરૂરી છે તે તમામ માહિતી બીજીતરફવાળા વેચાણ લેનારને આપેલ છે અને તેની બીજીતરફવાળા વેચાણ લેનારે પોતે જાતે અગર તેમના કાનુની સલાહકાર મારફતે ચકાસણી કરાવી લીધેલ છે અને તેનાથી બીજીતરફવાળા વેચાણ લેનારને સંપુર્ણ સંતોષ છે.
    </p>
    <p class="p-legal">
      <b>(આઈ)..</b>મજકુર યુનિટનુ બાંધકામ આ બાનાખતના કરારમાં દર્શાવેલ સમય મર્યાદામાં અને આ બાનાખતના કરારની અન્ય વિગતો તેમજ શરતોને આધિન પુર્ણ થયેથી એકતરફવાળા
    </p>
  
    </div>
  </div>

  <!-- PAGE 7 -->
  <div class="doc-page">
    <div class="page-num">((... ૭ ...))</div>
    <div class="page-content">
    <p class="p-legal-noindent">
      વેચાણ આપનારે ગાંધીનગર મ્યુનીસીપલ કોર્પોરેશન અગર સક્ષમ કચેરી પાસેથી બિલ્ડીંગ વપરાશનું પ્રમાણપત્ર યાને કે બિલ્ડીંગ યુઝ (બી.યુ.) પરમીશન મેળવી લેવાનુ રહેશે અને ત્યારબાદ આ બાનાખતની અન્ય શરતોને આધિન બીજીતરફવાળા વેચાણ લેનારની તરફેણમાં મજકુર મિલકતનો વેચાણ દસ્તાવેજ કરી આપવાનો છે.
    </p>
    <p class="p-legal">
      <b>(જે)...</b> અને તે રીતે એકતરફવાળા વેચાણ આપનાર દ્વારા મજકુર યોજનાના વિકાસના કાર્યો શરૂ કરેલા છે અને તે દરમ્યાન મજકુર એકટ તથા મજકુર રૂલ્સ અમલમાં આવતાં એકતરફવાળા વેચાણ આપનાર દ્વારા મજકુર યોજના ધી રીયલ એસ્ટેટ (રેગ્યુલેશન એન્ડ ડેવલપમેન્ટ) એકટ, ૨૦૧૬ (મજકુર એકટ) તથા ધી ગુજરાત રીયલ એસ્ટેટ (રેગ્યુલેશન એન્ડ ડેવલપમેન્ટ) જનરલ રૂલ્સ, ૨૦૧૭ (મજકુર રૂલ્સ) મુજબ ગુજરાત રીયલ એસ્ટેટ રેગ્યુલેટરી ઓથોરીટી (રેરા) સમક્ષ નોંધાવેલ છે અને તેનો નોંધણી નંબર : <span class="val-bold">PR/GJ/GANDHINAGAR/GANDHINAGAR/Others/RAA11520/240323</span> થી તારીખ : <span class="val-bold">૨૪-૦૩-૨૦૨૩</span> ના રોજનો છે.
    </p>
    <p class="p-legal">
      <b>(કે)...</b> બીજીતરફવાળા વેચાણ લેનારે મજકુર યુનિટના કુલ વેચાણ અવેજ પૈકી <b>રૂા.<span class="val-bold">${toGujaratiDigits(ctx.tokenAmount)}/-</span></b> અંકે રૂપીયા <b><span class="val-bold">${ctx.tokenAmountWords}</span></b> પુરા વેચાણ આપનારને બુકીંગ/બાનાપેટે ચુકવી આપેલ છે અને તે રીતે મજકુર એકટની કલમ-૧૩ ની જોગવાઈ મુજબ વેચાણ લેનાર દ્વારા વેચાણ અવેજ પૈકીની ૧૦ ટકા રકમ વેચાણ આપનારને ચુકવેલ હોઈ મજકુર મિલકતનો બાનાખતનો કરાર વેચાણ લેનારની તરફેણમાં કરવો જરૂરી છે.
    </p>
    <p class="p-legal">
      <b>(એલ)..</b>અને આ રીતે એકતરફવાળા વેચાણ આપનાર તથા બીજીતરફવાળા વેચાણ લેનારે મજકુર મિલકતના વેચાણ વ્યવહાર અંગે એકબીજાને આપેલ માહિતી, રજુઆત, ખાત્રી, બાંહેધરીને અનુસંધાને મજકુર મિલકત એકતરફવાળા વેચાણ આપનારે આ કરારના બીજીતરફવાળા વેચાણ લેનારને કુલ <b>રૂા.<span class="val-bold">${toGujaratiDigits(ctx.saleDeedAmount)}/-</span></b> અંકે રૂપીયા <b><span class="val-bold">${ctx.saleDeedAmountWords}</span></b> પુરામાં વેચાણ આપવાનુ નકકી કરેલ છે અને તે અંગેનો આ બાનાખતનો કરાર પક્ષકારો વચ્ચે નીચેની શરતોએ કરવામાં આવેલ છે.
    </p>
    <p style="font-weight: 800; font-size: 14px; margin-top: 14px;">શરતો :-</p>
    <p class="p-legal">
      <b>(૧)</b> મજકુર યોજનાના મંજુર થયેલ પ્લાન, ડીઝાઈન અને સ્પેસીફીકેશનને આનુષાંગીક જુદા જુદા બ્લોક જે સંયુક્ત બ્લોક- એ, બી, સી, ડી, ઈ અને એફ (૬) છે અને જેમાં બ્લોક-એ, બી, સી, ડી, ઈ અને એફ ના બેઈઝમેન્ટમાં પાર્કિંગ અને ગ્રાઉન્ડ ફલોર ઉપર પાર્કિંગ તથા વાણિજ્ય હેતુના યુનિટો અને પ્રથમ માળ થી તેરમાં માળ સુધી મળી કુલ્લે રહેણાંક લાયક-૩૦૪ તથા વાણિજ્યના હેતુ સારૂ ૪૪ યુનીટોનું બાંધકામ કરવાનાં છે અને મજકુર મિલકત સહિતના તેવા બાંધકામોમાં જો કોઈ કાયદામાં સુધારો થવાથી કે કાયદો અમલમાં આવવાથી કે સ્થાનિક, રાજ્ય કે કેન્દ્ર સરકારની સુચના મુજબ સુધારા-વધારા કરવા પાત્ર હોય તો તે
    </p>
  
    </div>
  </div>

  <!-- PAGE 8 -->
  <div class="doc-page">
    <div class="page-num">((... ૮ ...))</div>
    <div class="page-content">
    <p class="p-legal-noindent">
      વેચાણ આપનાર કરી શકશે પરંતુ તેવી જોગવાઈ સિવાય જો મજકુર મિલકત સહિતના બાંધકામોમાં જો કોઈ સુધારા-વધારા કરવા પાત્ર હોય તો તે વેચાણ આપનારે આ કરારના વેચાણ લેનારની લેખિત સંમતીથી કરવાના છે અને રહેશે.
    </p>
    <p class="p-legal">
      <b>(૧-એ)</b>એકતરફવાળા વેચાણ આપનારે આ કરારના બીજીતરફવાળા વેચાણ લેનાર એલોટીને મજકુર યોજનામાંના રહેણાંક યુનિટો પૈકી બ્લોક નં.<span class="val-bold">${ctx.block}</span> ના <span class="val-bold">${ctx.floorGujarati}</span> માળ ઉપર આવેલ ${ctx.unitTypeGujarati}/દુકાન/ઓફિસ નં.<span class="val-bold">${ctx.unitNo}</span> ની <span class="val-bold">${toGujaratiDigits(ctx.reraCarpetSqmt)}</span> ચો.મી. કારપેટ એરીયાના બાંધકામવાળી મિલકત તેમજ તેમાં આવેલ <span class="val-bold">${toGujaratiDigits(ctx.washBalconySqmt)}</span> ચો.મી. બાલ્કની એરીયા તેમજ તેમાં આવેલ <span class="val-bold">${toGujaratiDigits(ctx.washBalconySqmt)}</span> ચો.મી. વોશ એરીયા સહિતની કુલ <span class="val-bold">${toGujaratiDigits(ctx.builtUpSqmt)}</span> ચો.મી. મિલકત તેમજ મજકુર જમીન પૈકીની વગર વહેંચાયેલ હિસ્સાની <span class="val-bold">${toGujaratiDigits(ctx.plotAreaSqmt)}</span> ચો.મી. જમીન તેમજ મજકુર યોજનામાં મુકવામાં આવેલ કોમન એમીનીટીઝ તથા ફેસીલીટીઝના વરાડે પડતા વગર વહેંચાયેલ હકકોની કિંમત મળી કુલ્લે <b>રૂા.<span class="val-bold">${toGujaratiDigits(ctx.saleDeedAmount)}/-</span></b> અંકે રૂપીયા <b><span class="val-bold">${ctx.saleDeedAmountWords}</span></b> પુરામાં વેચાણ આપવાનુ નકકી કરેલ છે.
    </p>
    <p class="p-legal">
      <b>(૧-બી)</b> મજકુર મિલકતના કુલ વેચાણ અવેજ પૈકી બુકીંગ પેટે ચુકવેલ રકમ આજદીન સુધીમાં બીજીતરફવાળા વેચાણ લેનારે આ કરારના એકતરફવાળા વેચાણ આપનારને ચુકવી આપેલ છે અને તે મુજબની રકમો એકતરફવાળાને નીચે જણાવેલ વિગતે મળેલ છે, જે એકતરફવાળા વેચાણ આપનારે વેચાણ દસ્તાવેજ સમયે આ વેચાણ લેનારને કુલ વેચાણ અવેજમાંથી મજરે આપવાના રહેશે.
    </p>

    <table class="cheque-table">
      <thead>
        <tr>
          <th style="width: 25%;">રકમ રૂા.</th>
          <th style="width: 20%;">ચુકવણી / સંદર્ભ</th>
          <th style="width: 18%;">તારીખ</th>
          <th style="width: 22%;">બેંકનું નામ</th>
          <th style="width: 15%;">શાખા</th>
        </tr>
      </thead>
      <tbody>
        ${renderPaymentRows(ctx)}
      </tbody>
    </table>

    <p class="p-legal">
      <b>(૧-સી)</b> મજકુર મિલકતના કુલ વેચાણ અવેજની ૧૦ ટકા ચુકવેલ રકમ પૈકીની બાકી ચુકતે રકમો બીજીતરફવાળા વેચાણ લેનારે આ કરારના એકતરફવાળા વેચાણ આપનારને નીચે જણાવેલ વિગતે ચુકવી આપવાની છે અને રહેશે.
    </p>

    <div style="margin: 10px 0;">
      <table style="width: 100%; border: none;">
        <tr>
          <td style="width: 60px; font-weight: 800; border: none; vertical-align: top; padding: 4px 0;">૩૦%</td>
          <td style="border: none; vertical-align: top; padding: 4px 0;">
            કુલ વેચાણ અવેજના ત્રીસ ટકા જેટલી રકમ આ બાનાખત રજીસ્ટર્ડ થયાના સમયે અગર એકતરફવાળાની માંગણીના સમયે અગર કબજાની સોંપણીના સમયે
          </td>
        </tr>
        <tr>
          <td style="width: 60px; font-weight: 800; border: none; vertical-align: top; padding: 4px 0;">૪૫%</td>
          <td style="border: none; vertical-align: top; padding: 4px 0;">
            કુલ વેચાણ અવેજના પીસ્તાલીસ ટકા જેટલી રકમ મજકુર બિલ્ડીંગના પ્લીન્થ લેવલનુ કામ પુર્ણ થાય ત્યારે અગર એકતરફવાળાની માંગણીના સમયે અગર કબજાની
          </td>
        </tr>
      </table>
    </div>
  
    </div>
  </div>

  <!-- PAGE 9 -->
  <div class="doc-page">
    <div class="page-num">((... ૯ ...))</div>
    <div class="page-content">
    <div style="margin-bottom: 12px;">
      <table style="width: 100%; border: none;">
        <tr>
          <td style="width: 60px; font-weight: 800; border: none; vertical-align: top; padding: 3px 0;"></td>
          <td style="border: none; vertical-align: top; padding: 3px 0;">સોંપણીના સમયે</td>
        </tr>
        <tr>
          <td style="width: 60px; font-weight: 800; border: none; vertical-align: top; padding: 4px 0;">૭૦%</td>
          <td style="border: none; vertical-align: top; padding: 4px 0;">
            કુલ વેચાણ અવેજના સીતેર ટકા જેટલી રકમ બેઝમેન્ટથી એપાર્ટમેન્ટનું આર.સી.સી. બાંધકામના સ્લેબ, સ્ટીલ્ટ યાને કે પાયાનુ બાંધકામ તેમજ પોડીયમનુ બાંધકામ પાર્કિંગ થાય તે મુજબનુ કામ પુર્ણ થાય ત્યારે અગર એકતરફવાળાની માંગણીના સમયે અગર કબજાની સોંપણીના સમયે
          </td>
        </tr>
        <tr>
          <td style="width: 60px; font-weight: 800; border: none; vertical-align: top; padding: 4px 0;">૭૫%</td>
          <td style="border: none; vertical-align: top; padding: 4px 0;">
            કુલ વેચાણ અવેજના પંચોતેર ટકા જેટલી રકમ મજકુર યુનિટના દિવાલ, આંતરીક પ્લાસ્ટર, ફલોરીંગ, બારી, દરવાજાનુ બાંધકામ પુર્ણ થાય ત્યારે અગર એકતરફવાળાની માંગણીના સમયે અગર કબજાની સોંપણીના સમયે
          </td>
        </tr>
        <tr>
          <td style="width: 60px; font-weight: 800; border: none; vertical-align: top; padding: 4px 0;">૮૦%</td>
          <td style="border: none; vertical-align: top; padding: 4px 0;">
            કુલ વેચાણ અવેજના એંશી ટકા જેટલી રકમ સેનીટીરી ફીટીંગ્સ, સીડી, લીફટ, લોબી વિગેરેનુ તમામ માળ સુધીનુ બાંધકામ પુર્ણ થાય ત્યારે અગર એકતરફવાળાની માંગણીના સમયે અગર કબજાની સોંપણીના સમયે
          </td>
        </tr>
        <tr>
          <td style="width: 60px; font-weight: 800; border: none; vertical-align: top; padding: 4px 0;">૮૫%</td>
          <td style="border: none; vertical-align: top; padding: 4px 0;">
            કુલ વેચાણ અવેજના પંચાસી ટકા જેટલી રકમ પ્લમ્બીંગ તથા બાહ્ય દિવાલોનું પ્લાસ્ટર, એલીવેશન, વોટરપ્રુફીંગ સહિતના ધાબાનુ કામ પુર્ણ થાય ત્યારે અગર એકતરફવાળાની માંગણીના સમયે અગર કબજાની સોંપણીના સમયે
          </td>
        </tr>
        <tr>
          <td style="width: 60px; font-weight: 800; border: none; vertical-align: top; padding: 4px 0;">૯૫%</td>
          <td style="border: none; vertical-align: top; padding: 4px 0;">
            કુલ વેચાણ અવેજના પંચાણું ટકા જેટલી રકમ પાણીનો પંપ, વિજળી ફીટીંગ્સ, પર્યાવરણને લગતી જરૂરીયાતો, લોબી, ગેટ વિગેરે તમામ કામો પુર્ણ થાય ત્યારે અગર એકતરફવાળાની માંગણીના સમયે અગર કબજાની સોંપણીના સમયે
          </td>
        </tr>
        <tr>
          <td style="width: 60px; font-weight: 800; border: none; vertical-align: top; padding: 4px 0;">૧૦૦%</td>
          <td style="border: none; vertical-align: top; padding: 4px 0;">
            કુલ વેચાણ અવેજની બાકી ચુકતે રકમો બી.યુ. પરમીશન આવેથી અગર એકતરફવાળાની માંગણીના સમયે અગર કબજાની સોંપણીના સમયે
          </td>
        </tr>
      </table>
    </div>

    <p class="p-legal">
      વધુમાં સદર મિલકતનો વેચાણ અવેજ જો તમો બીજીતરફવાળાએ અન્ય વ્યક્તિના ખાતામાંથી આપેલ હોય તો તેવા સંજોગોમાં જેમના પણ ખાતામાંથી સદર વેચાણ અવેજની રકમ પ્રાપ્ત થાય તેઓનો સદર મિલકતમાં હકક સ્થાપિત થશે નહીં. પરંતુ તે અવેજ તમારા વતી મળેલ હોવાનુ ગણાશે એટલુ જ નહી પરંતુ તેવી તમામ રકમો અંગે તમો બીજીતરફવાળાએ ઈન્કમટેક્ષ કાયદાના તમામ નિતી-નિયમોનો અમલ કરવાનો રહેશે અને જો કોઈ સંજોગોમાં ઈન્કમટેક્ષ કાયદા હેઠળ કોઈ નોટીસ બજે અને અથવા તો બેનામી કાયદા હેઠળ સદર મિલકત એટેચમેન્ટમાં આવે તો તેની સંપુર્ણ જવાબદારી તમો બીજીતરફવાળાની રહેશે અને તે માટે અમો એકતરફવાળા જવાબદાર રહીશું નહીં.
    </p>
    <p class="p-legal">
      <b>(૧-ડી)</b> ઉપર જણાવ્યા મુજબ મજકુર મિલકતના કુલ વેચાણ અવેજમાં મજકુર મિલકતનો વેચાણ થાય ત્યાં સુધીના ચુકવવાપાત્ર જી.એસ.ટી., શૈક્ષણિક કર, ઉપકર અગર અન્ય કોઈપણ કર, ચાર્જીસનો સમાવેશ થયેલ છે અને તે તમામ રકમો વેચાણ આપનારે ચુકવવાની છે.
    </p>
  
    </div>
  </div>

  <!-- PAGE 10 -->
  <div class="doc-page">
    <div class="page-num">((... ૧૦ ...))</div>
    <div class="page-content">
    <p class="p-legal-noindent">
      <b>(૧-ઈ)</b>મજકુર મિલકતની વેચાણ અવેજની કિંમત કોઈપણ જાતના વધારા સિવાયની કિંમત છે, સિવાય કે સક્ષમ અધિકારી દ્વારા અગર સ્થાનિક કચેરી અગર સરકારશ્રી દ્વારા અગર અન્ય કોઈ કારણોસર ડેવલપમેન્ટ ચાર્જીસમાં કે અન્ય લાગા, કર, વેરા વિગેરેમાં સુધારો વધારો કરવામાં આવે અને તે મુજબનો ખર્ચ, કર, વેરા, ચાર્જીસમાં કરવા પાત્ર સુધારા-વધારા કરતાં તે અગાઉ તે અંગેના જરૂરી પરિપત્રો, જાહેરનામાઓ, હુકમો, નિયમોથી એકતરફવાળા વેચાણ આપનારે આ કરારના વેચાણ લેનારને માહિતગાર કરવાના રહેશે તેની વેચાણ આપનાર બાંહેધરી આપે છે અને ત્યારબાદ વેચાણ આપનાર તેવા વધારાની રકમની માંગણી વેચાણ લેનાર પાસેથી કરી શકશે જે વધારાની ચુકવણીની રકમની ચુકવણી બાકી વેચાણ અવેજની રકમોની આગામી ચુકવણીના તબક્કામાં ઉમેરવાની રહેશે.
    </p>
    <p class="p-legal">
      <b>(૧-એફ)</b> મજકુર યુનિટના કારપેટ એરિયાનું ક્ષેત્રફળ એકતરફવાળા વેચાણ આપનારે ચકાસેલ છે અને તે મુજબનુ બાંધકામ થયા બાદ અને બી.યુ. પરમીશન મેળવ્યા બાદ તેવા કારપેટ એરિયાનુ ક્ષેત્રફળ વેચાણ લેનારને મેળવી આપવાનુ રહેશે અગર તેવા કાર્પેટ એરિયાના ક્ષેત્રફળમાં ૩% (ત્રણ ટકા) થી વધારેની વધઘટ હોય તો તેની જાણ વેચાણ લેનારને કરવાની રહેશે અને બંને પક્ષકારો દ્વારા કાર્પેટ એરીયાની સંયુક્ત રીતે ફેરમાપણી કરવાની રહેશે અને તેવી ફેરમાપણી દરમ્યાન જો મજકુર યુનિટના નકકી કરેલ કારપેટ એરીયા કરતાં ક્ષેત્રફળ ઓછુ થાય તો તેવા ઓછા ક્ષેત્રફળની વરાડે પડતી રકમ વેચાણ લેનાર દ્વારા ચુકવવામાં આવેલ વધારાની રકમના દિવસથી ગણતાં માર્જીનલ કોસ્ટ ઓફ લેન્ડિંગ રેટ (SBI MCLR) ઉપરાંત ૨ ટકા ના વાર્ષિક સાદા વ્યાજ સહિત દિન-૪૫ (પીસ્તાલીસ) સુધીમાં વેચાણ આપનારે પરત ચુકવવાની રહેશે અને જો કારપેટ એરીયાના ક્ષેત્રફળમાં વધારો થયેલ હશે તો તેવા વધારાના ક્ષેત્રફળની રકમ વેચાણ લેનારે મજકુર યુનિટ અંગે મુળ નકકી કરેલ ભાવ પ્રમાણે ગણતરી કરી ચુકવણીના જે તે તબક્કા દરમ્યાન આ કરારના વેચાણ આપનારને ચુકવવાની રહેશે.
    </p>
    <p class="p-legal">
      <b>(૧-જી)</b> વેચાણ લેનાર આથી આ કરારના વેચાણ આપનારને મજકુર મિલકતના વેચાણ અવેજ પેટે ચુકવેલ તમામ રકમો અગર તેનો કોઈપણ ભાગ મજકુર યોજનાને પરિપુર્ણ કરવા સારૂ કરવાપાત્ર ખર્ચ અગર ચાર્જ અગર ટેક્ષની ભરપાઈ કરવા વાપરવાના અધિકાર આપે છે જે વેચાણ આપનાર તેમની ઈચ્છા મુજબ ખર્ચ કરી શકશે અને તેમાં વેચાણ લેનારે કોઈપણ જાતનો વાંધો કે તકરાર લેવાની નથી અગર તેવી રકમની અન્ય રીતે વપરાશ કરવા અંગેની કોઈપણ સુચના વેચાણ આપનારને આપવાની નથી.
    </p>
    <p class="p-legal">
      <b>(૨-૧)</b> સ્થાનિક સક્ષમ સત્તા દ્વારા મજકુર યોજના મંજુર થાય તે દરમ્યાન અગર ત્યારબાદ અગર મજકુર મિલકતનો પ્રત્યક્ષ કબજો વેચાણ લેનારને સોંપવામાં આવે તે અગાઉ અગર મજકુર મિલકત અંગેની બી.યુ. પરમીશન મેળવવાની થાય તે સમયે અગર તે અગાઉ મંજુર થયેલ
    </p>
  
    </div>
  </div>

  <!-- PAGE 11 -->
  <div class="doc-page">
    <div class="page-num">((... ૧૧ ...))</div>
    <div class="page-content">
    <p class="p-legal-noindent">
      પ્લાન અંગે અન્ય શરતો, ઠરાવો, નિયંત્રણો વિગેરે અમલમાં આવે તો તે તમામનુ પાલન કરવા આથી એકતરફવાળા વેચાણ આપનાર સંમતી આપે છે.
    </p>
    <p class="p-legal">
      <b>(૨-૨)</b>સમય મર્યાદા તે વેચાણ આપનાર તથા વેચાણ લેનાર માટે મહત્વનું પાસુ છે. મજકુર યોજનાને પરિપુર્ણ કરવા, કોમન એરિયાની વ્યવસ્થા કરવા તેમજ મજકુર યુનિટનો પ્રત્યક્ષ કબજો વેચાણ લેનારને સુપ્રત કરવા વિગેરે તમામની સમય મર્યાદાનુ વેચાણ આપનાર પાલન કરશે.
    </p>
    <p class="p-legal">
      તમો વેચાણ લેનારે આ કરારના વેચાણ આપનારને બાંધકામના સમયાંતરે અગર હપ્તેથી ઉપર પેરા-૧ (સી) માં દર્શાવ્યા પ્રમાણેની રકમોની ચુકવણી કરવાની રહેશે તેમજ આ બાનાખતના કરારની અન્ય શરતોનુ પણ પાલન કરવાનુ રહેશે. (પેમેન્ટ પ્લાન)
    </p>
    <p class="p-legal">
      <b>(૩)...</b>વેચાણ આપનાર આથી જાહેર કરે છે કે સરકયુલર નંબર ૧૫ માં જણાવ્યા મુજબ ડ્રાફટ એગ્રીમેન્ટ ફોર સેલમાં એફ.એસ.આઈ. અંગેની જોગવાઈ નીચે મુજબ છે જેમાં એફ.એસ.આઈ. અંગેની વિગત દર્શાવવા સંબંધી માર્ગદર્શનરૂપ સ્પષ્ટતા નીચે મુજબ કરેલ છે.
    </p>
    <p class="p-legal">
      “પ્રમોટર આથી જાહેર કરે છે કે પ્રોજેકટની જમીનના સંબંધમાં આજની તારીખ પ્રમાણે ફલોર સ્પેસ ઈન્ડેક્ષ ફકત ૧૫૨૯૬.૪૦ ચો.મી. છે અને પ્રમોટરે વિકાસ નિયંત્રણ વિનિમયમાં જણાવેલી વિવિધ યોજનાનો અમલ કરીને અથવા વિકાસ નિયંત્રણ વિનિમયના સદરહું પ્રોજેકટને લાગુ પડતા ફેરફાર ઉપર ભવિષ્યમાં મેળવી શકાય તેવી વધારેલી એફએસઆઈ ની અપેક્ષાને આધારે પ્રિમિયમની અથવા ઈન્સેન્ટિવ એફએસઆઈ તરીકે ઉપલબ્ધ એફએસઆઈની ચુકવણી પર મળતાં ટીડીઆર અથવા એફએસઆઈનો લાભ મેળવીને ૭૬૪૮.૨૦ ચો.મી. ના ફલોર સ્પેસ ઈન્ડેકસનો ઉપયોગ કરવાનુ આયોજન કરેલ છે પ્રમોટરે સદરહું જમીન ઉપર પોતે લાભ લેવા ધારેલ ૨૨૯૧૮.૪૫ ચો.મી.નો ફલોર સ્પેસ ઈન્ડેકસ જાહેર કર્યા છે અને એલોટીએ સુચિત બાંધકામ અને વેચાણના આધારે અને જાહેર કરેલો સુચિત એફએસઆઈનો લાભ ફકત પ્રમોટરને મળેલ છે તેવી સમજુતીના આધારે એપાર્ટમેન્ટ ખરીદવાનું કબુલ રાખેલ છે” અને બી.યુ.પરમીશન આવી ગયા પછી વધારાની એફએસઆઈ મળવાપાત્ર થાય તો તે એફએસઆઈ નો હકક તમો લખાવી લેનાર અને યોજનાના તમામ સભ્યોનો સંયુક્ત હકક રહેશે અને તેના ઉપર અમો લખીઆપનાર પેઢીનો કોઈ હકક, હિસ્સો રહેશે નહીં.
    </p>
    <p class="p-legal">
      <b>(૪.૧)..</b>જો વેચાણ આપનાર આ બાનાખતના કરારની અન્ય શરતોને આધિન બાનાખતમાં જણાવેલ સમય મર્યાદામાં મજકુર યુનિટનો કબજો વેચાણ લેનારને સોંપે નહી અને તે સંજોગોમાં જો વેચાણ લેનાર આ બાનાખતની અન્ય શરતો અને જવાબદારીને આધિન મજકુર યુનિટ વેચાણ રાખવા રાજી હોય તો મજકુર યુનિટનો કબજો સોંપવામાં થયેલ વિલંબથી જ્યાં સુધી કબજો સોંપવામાં ન આવે ત્યાં સુધીના સમય માટે એકતરફવાળા વેચાણ આપનારે આ કરારના વેચાણ લેનારને વેચાણ અવેજ પેટે જે રકમો ચુકવી હોય તે રકમ ઉપર માર્જીનલ કોસ્ટ ઓફ
    </p>
  
    </div>
  </div>

  <!-- PAGE 12 -->
  <div class="doc-page">
    <div class="page-num">((... ૧૨ ...))</div>
    <div class="page-content">
    <p class="p-legal-noindent">
      લેન્ડિંગ રેટ (SBI MCLR) ઉપરાંત ૨ ટકા મુજબ વ્યાજ ચુકવાનુ રહેશે. તેવી જ રીતે જો વેચાણ લેનાર દ્વારા આ બાનાખતના કરારમાં જણાવ્યા મુજબની વેચાણ અવેજની રકમની ચુકવણીમાં ચુક કરવામાં આવે તો વેચાણ લેનારે બાનાખત ના કરારમાં જણાવ્યા મુજબ પેમેન્ટ પ્લાન પૈકીની બાકી રકમની ચુકવણી ઉપર જ્યાં સુધી રકમની ચુકવણી ન થાય ત્યાં સુધી માર્જીનલ કોસ્ટ ઓફ લેન્ડિંગ રેટ (SBI MCLR) ઉપરાંત ૨ ટકા મુજબનુ વ્યાજ વેચાણ આપનારને ચુકવવાનુ રહેશે.
    </p>
    <p class="p-legal">
      <b>(૪.૨)</b> વેચાણ લેનાર દ્વારા જો પેમેન્ટ પ્લાન પૈકીની રકમો તેમજ સક્ષમ કચેરીમાં ચુકવવાપાત્ર ટેક્ષ, વેરા, ચાર્જીસ વિગેરે પૈકીની વેચાણ લેનારને ચુકવવાપાત્ર વરાડે પડતી રકમો સહિતની ચુકવણીમાં ચુક થાય તો અગર વેચાણ લેનાર દ્વારા સળંગ માસિક હપ્તાની ચુકવણી ઉપર ત્રણ કે તેથી વધુ વખત નિષ્ફળ જાય તો ઉપર પેરા-૪.૧માં જણાવ્યા મુજબ વેચાણ લેનાર પાસેથી વાર્ષિક વ્યાજ લેવાના હકકો કોઈપણ પુર્વગ્રહ વગર અબાધિત રાખીને વેચાણ આપનાર મજકુર મિલકતનો આ બાનાખતનો કરાર રદબાતલ કરવા હકકદાર હોવાનુ ગણાશે.
    </p>
    <p class="p-legal">
      જો વેચાણ આપનાર મજકુર મિલકતનો આ બાનાખતનો કરાર રદબાતલ કરવાનુ નકકી કરે તો તે સંજોગોમાં વેચાણ આપનારે આ કરારના વેચાણ લેનારને દિન-૧૫ (પંદર) ની લેખિત નોટીસ વેચાણ લેનાર દ્વારા આપવામાં આવેલ સરનામે રજીસ્ટર્ડ પોસ્ટ એ.ડી. મારફતે તેમજ ઈ-મેઈલ મારફતે આપવાની રહેશે અને તેવી નોટીસ મળેથી વેચાણ લેનાર દ્વારા કરવામાં આવેલ કસુર અગર શરતભંગને દિન-૧૫ સુધીમાં સુધારી ન શકે તો નોટીસની સમય મર્યાદા પુર્ણ થયેથી વેચાણ આપનારે મજકુર મિલકતનો આ બાનાખતનો કરાર રદબાતલ કરી શકશે.
    </p>
    <p class="p-legal">
      વધુમાં વેચાણ આપનાર દ્વારા આ બાનાખતનો કરાર રદબાતલ કરવામાં આવે તો વેચાણ લેનાર દ્વારા પેમેન્ટ પ્લાન હેઠળ અગર માસિક હપ્તેથી જે કોઈપણ વેચાણ અવેજની રકમોની ચુકવણી કરેલ હોય તે રકમો પૈકી ૧૦% (દસ) રકમ નિર્ધારિત નુકશાન તરીકે કપાત કરી બાકીની બાનાખતનો કરાર રદબાતલ કર્યેથી રકમો દિન-૩૦ સુધીમાં વેચાણ લેનારને પરત કરવાની રહેશે.
    </p>
    <p class="p-legal">
      <b>(૫)...</b> મજકુર યોજનામાં મુકવામાં આવનાર એમીનીટી અને સ્પેસીફિકેશનની વિગતો વેચાણ આપનારે આ સાથેના <b>એનેક્ષર-સી</b> માં જણાવ્યા મુજબની છે.
    </p>
    <p class="p-legal">
      <b>(૬)</b> મજકુર યુનિટનો પ્રત્યક્ષ કબજો આ બાનાખતની અન્ય શરતો અને પક્ષકારોની જવાબદારીઓને આધિન એકતરફવાળા વેચાણ આપનારે આ કરારના વેચાણ લેનારને અંદાજે તારીખ : <b>૩૦-૦૬-૨૦૩૧</b> સુધીમાં સોંપવાનો રહેશે. જો વેચાણ આપનાર અગર તેના એજન્ટની નિયંત્રણની
    </p>
  
    </div>
  </div>

  <!-- PAGE 13 -->
  <div class="doc-page">
    <div class="page-num">((... ૧૩ ...))</div>
    <div class="page-content">
    <p class="p-legal-noindent">
      બહારના સંજોગો સિવાયના કારણે મજકુર યુનિટનો કબજો બીજીતરફવાળા વેચાણ લેનારને સમયમર્યાદામાં સોંપવામાં નિષ્ફળ જાય અગર કસુર કરે તો તે સંજોગોમાં વેચાણ લેનાર દ્વારા ચુકવવામાં આવેલ વેચાણ અવેજની રકમો પરત ચુકવવાની માંગણી કરવામાં આવે તો વેચાણ આપનારે તેવી ચુકવવામાં આવેલ રકમો જયારે ચુકવવામાં આવેલી હોય તે દિવસથી તે રકમો પરત ચુકવવામાં ન આવે ત્યાં સુધી પેરા-૪.૧ માં જણાવ્યા મુજબના વ્યાજ સહિત વેચાણ આપનારે આ કરારના વેચાણ લેનારને પરત ચુકવણી કરવાની રહેશે.
    </p>
    <p class="p-legal">
      પરંતુ જો મજકુર યુનિટનુ બાંધકામ નીચેના કારણોસર પુર્ણ થયેલ ન હોય અગર મજકુર યુનિટનો કબજો નીચેના કારણોસર વેચાણ લેનારને સુપ્રત ન કરી શકાય તો તેવા સંજોગોમાં વેચાણ આપનાર મજકુર યુનિટનો કબજો વેચાણ લેનારને સુપ્રત કરવાની સમયમર્યાદામાં યોગ્ય વધારો કરી શકશે.
    </p>
    <div style="padding-left: 18px; margin: 8px 0;">
      <p style="margin: 4px 0;">- જો કોઈ યુદ્ધ, સામાજીક ધાંધલધમાલ, કુદરતી અને માનવસર્જીત આફતોને કારણે,</p>
      <p style="margin: 4px 0;">- કેન્દ્ર રાજ્ય કે સ્થાનિક સરકાર દ્વારા અગર ડેવલપમેન્ટ ઓથોરીટી દ્વારા કોઈ કાયદા અને નિયમોમાં ફેરફાર કરવામાં આવે અગર કોઈ જાહેરનામુ, ઠરાવ કે હુકમ બહાર પાડવામાં આવે,</p>
      <p style="margin: 4px 0;">- મજુરો અથવા બિલ્ડીંગ મટીરીયલ્સ સપ્લાયરોની હડતાલ થવાથી,</p>
    </div>
    <p class="p-legal">
      <b>(૭.૧) કબજો સોંપવાની તથા મેળવવાની કાર્યવાહી.</b><br/>
      વેચાણ લેનાર દ્વારા મજકુર મિલકત અંગેની આ બાનાખતના કરારમાં નકકી કર્યા મુજબની વેચાણ અવેજની તથા અન્ય ખર્ચા, વેરા, ચાર્જીસ વિગેરે તમામ પ્રકારની રકમની ચુકવણી કરે અને વેચાણ લેનારની વિનંતી અને સંમતિથી વેચાણ આપનારે મજકુર મિલકતનો કબજો વેચાણ લેનારને સોંપવા તૈયાર હોય તેવા સમયે વેચાણ લેનારે મજકુર યુનિટનો શાંત, ખાલી અને પ્રત્યક્ષ કબજો વેચાણ આપનાર પાસેથી મેળવી લેવાનો રહેશે. તેમજ ત્યારથી વેચાણ લેનાર મજકુર યોજનાના યોગ્ય વહીવટ સારૂના વહીવટી ખર્ચની તથા વહીવટી ફાળાની નકકી કરવામાં આવેલી રકમો વેચાણ આપનારને અગર સર્વિસ સોસાયટીને ચુકવવા બંધાયેલા છે અને રહેશે.
    </p>
    <p class="p-legal">
      <b>(૭.૨)</b> મજકુર યુનિટના કબજા અંગેની નોટીસ વેચાણ લેનારને મળેથી દિન-૧૫ સુધીમાં વેચાણ લેનાર મજકુર યુનિટનો કબજો વેચાણ આપનાર પાસેથી મેળવી શકશે.
    </p>
  
    </div>
  </div>

  <!-- PAGE 14 -->
  <div class="doc-page">
    <div class="page-num">((... ૧૪ ...))</div>
    <div class="page-content">
    <p class="p-legal-noindent">
      <b>(૭.૩) કબજો મેળવવામાં નિષ્ફળતા.</b><br/>
      જો વેચાણ લેનાર વેચાણ આપનાર તરફથી જાણ કર્યા બાદ આ કરારમાં જણાવ્યા મુજબની બાંહેધરી, ઈન્ડેમ્નીટી તથા અન્ય જરૂરી લખાણો પરિપુર્ણ કરીને તેમજ આ કરારમાં જણાવ્યા મુજબ કબજો સોંપતી સમયે ચુકવવાપાત્ર વેચાણ અવેજની બાકી રકમોની ચુકવણી કરીને મજકુર યુનિટનો પ્રત્યક્ષ કબજો વેચાણ આપનાર પાસેથી મેળવી લેવાનો રહેશે અને જો વેચાણ લેનાર તે મુજબનો કબજો મેળવવામાં કસુર કરે તેમ છતાં વેચાણ લેનાર નકકી કરવામાં આવેલ માસીક વહીવટી ફાળાની રકમો નકકી થયેલ વ્યાજ સહિત વેચાણ આપનારને અગર સર્વિસ સોસાયટીને ચુકવવા તેમજ વેચાણ અવેજની બાકી રકમો પણ નકકી થયેલ વ્યાજ સહિત ચુકવવા બંધાયેલા છે અને રહેશે.
    </p>
    <p class="p-legal">
      <b>(૭.૪)</b>મજકુર યુનિટનો કબજો વેચાણ લેનારને સોંપવામાં આવે ત્યારથી ૫ (પાંચ) વર્ષ દરમ્યાન જો વેચાણ લેનારને મજકુર યુનિટ અગર તેના બિલ્ડીંગના ફકત સ્ટ્રકચરર બાંધકામમાં કોઈ ક્ષતિ અગર ખામી જણાય અગર મજકુર યોજનાની જનરલ સેવામાં ચુક જણાય તો તેની લેખિત જાણ વેચાણ આપનારને કરવાની રહેશે અને તેવી લેખિત જાણ વેચાણ આપનારને મળેથી વેચાણ આપનારે જ્યાં શકય હોય તે તમામ જગ્યાએ સ્વખર્ચે તેવી ખામીઓ સુધારો કરી આપવાનો રહેશે અને જો આવી ખામીઓ સુધારવી શક્ય ન હોય તો એકબીજાની અનુકુળતા મુજબ તે પ્રશ્નનો ખાનગીમાં યોગ્ય નિકાલ કરશે.
    </p>
    <p class="p-legal">
      પરંતુ તેવી બાંધકામની ક્ષતિ અગર ખામી વેચાણ આપનારની નિયંત્રણ બહારના સંજોગોના કારણે, કુદરતી આફતના કારણે, કારીગરીની ખામીના કારણે અગર વેચાણ લેનાર, તેના કારીગરો, સભ્યો વિગેરેની વપરાશી અને ઉપયોગની ભુલના કારણે કોઈ ખામી અગર ક્ષતિ થયેલ હોય તો વેચાણ આપનાર તેવી ખામી અગર ક્ષતિ દુર કરી આપવા અગર સુધારો કરી આપવા અગર વળતર આપવા બંધાયેલા રહેશે નહી.
    </p>
    <p class="p-legal">
      <b>(૮)...</b> મજકુર યુનિટનો ઉપયોગ વેચાણ લેનારે માત્ર રહેણાંક તરીકે જ કરવાનો રહેશે અને મજકુર બિલ્ડીંગમાં દર્શાવવામાં આવેલ ઓપન તેમજ ભોંયતળીયાના પાર્કિંગનો ઉપયોગ માત્ર વાહનો પાર્ક કરવા સારૂ જ કરવાનો રહેશે.
    </p>
    <p class="p-legal">
      <b>(૯)...</b> મજકુર યોજનામાં મુકવામાં આવેલ કોમન એરીયા તથા કોમન એમીનીટીઝ તથા ફેસીલીટીઝના યોગ્ય વહીવટ અને જાળવણી સારૂ વેચાણ લેનારે મજકુર યોજનાના અન્ય વેચાણ લેનારાઓ સાથે મળી કોઈ એસોસીએશન અગર સોસાયટી અગર અન્ય સંસ્થાની સ્થાપના કરવાની રહેશે અને આ રીતે સ્થાપવામાં આવનાર સંસ્થાને હવે પછી <b>“મજકુર સોસાયટી”</b> તરીકે સંબોધવામાં આવશે અને મજકુર સોસાયટીની યોગ્ય નોંધણી કરવા સારૂ જરૂરી કાગળો, સભાસદોની યાદી, કારોબારી સભ્યોના હોદ્દા સહિતની યાદી, પેટાનિયમો, અરજીઓ વિગેરે
    </p>
  
    </div>
  </div>

  <!-- PAGE 15 -->
  <div class="doc-page">
    <div class="page-num">((... ૧૫ ...))</div>
    <div class="page-content">
    <p class="p-legal-noindent">
      જે કોઈ માહિતી વેચાણ આપનાર દ્વારા વેચાણ લેનારને આપવામાં આવેલી હોય તે તમામ દિન-૭ (સાત) સુધીમાં પરિપુર્ણ કરીને વેચાણ આપનારને સહી-સિકકા કરીને સક્ષમ કચેરીમાં નોંધણી કરવા સારૂની કાર્યવાહી કરવા સુપ્રત કરવાની રહેશે અને મજકુર સોસાયટીના જીલ્લા રજીસ્ટ્રાર, સહકારી મંડળીઓ અગર રજીસ્ટ્રાર ઓફ કંપનીઝ અગર અન્ય સક્ષમ અધિકૃત કચેરી દ્વારા સુચવવામાં આવે તે મુજબના સુધારા વધારા પેટાનિયમોમાં કરવામાં આવે તો તે અંગે વેચાણ લેનાર દ્વારા કોઈ વાંધો કે તકરાર લેવાના નથી.
    </p>
    <p class="p-legal">
      <b>(૯.૧)</b>વેચાણ આપનાર દ્વારા મજકુર યુનિટનો કબજો મેળવી લીધાના સમયથી મજકુર યોજનામાં રહેલા કોમન એરીયાના વરાડે પડતા વગર વહેંચાયેલા હકકો અંગે તેમજ મજકુર જમીનમાં રહેલા વરાડે પડતા ટેક્ષ, વેરા, મહેસુલ, ઉપકર, રૂપાંતર કર, વહીવટી ખર્ચ, વીમા ખર્ચ, પાણી ચાર્જીસ, કોમન સમારકામ ખર્ચ, કોમન વિજળી ખર્ચ, કોમન એમીનીટીઝ તથા ફેસીલીટીઝના સમારકામ, સુધારા વધારાના ખર્ચ, ચોકીદારો, સફાઈ કામદારો, એકાઉન્ટ કલાર્ક વિગેરેના પગાર/ફી તેમજ મજકુર યોજનાના યોગ્ય વહીવટ અને વ્યવસ્થા અંગે જરૂરી તમામ ખર્ચાઓનો મજકુર મિલકત મુજબ વરાડે પડતી રકમો ભરવા વેચાણ લેનાર બંધાયેલા છે અને રહેશે. જ્યાં સુધી સોસાયટી દ્વારા કોઈ એક યોગ્ય રકમ નકકી કરવામાં ન આવે ત્યાં સુધી ઉપર મુજબના ખર્ચ અંગે વેચાણ લેનારે જમા કરાવેલ ડિપોઝીટની રકમો જ્યાં સુધી યોગ્ય સોસાયટી/સંસ્થા/મેઈન્ટેનન્સ કંપનીની સ્થાપના કરવામાં ન આવે ત્યાં સુધી વેચાણ આપનાર પાસે વગર વ્યાજે જમા રહેશે અને તેમાંથી વેચાણ આપનારે ઉપર મુજબના ખર્ચ કરવાના રહેશે.
    </p>
    <p class="p-legal">
      <b>(૧૦)...</b>આ કરારની અન્ય જોગવાઈમાં દર્શાવવામાં ન આવેલ હોય પરંતુ મજકુર યોજના અંગે જો કોઈપણ ખર્ચ ચુકવવાપાત્ર થાય તો તેવા ખર્ચની રકમો પૈકી વેચાણ લેનારને મજકુર યુનિટ મુજબ વરાડે પડતી વગર વહેંચાયેલ રકમ વેચાણ આપનારને મજકુર યુનિટનો કબજો વેચાણ લેનારને સોંપવામાં આવે તે તારીખથી ગણી ચુકવવાની છે અને રહેશે.
    </p>
    <p class="p-legal">
      <b>(૧૧)...</b>મજકુર યોજનાના યોગ્ય વહીવટ અને વ્યવસ્થા સારૂ મજકુર સોસાયટી/મેઈન્ટેનન્સ કંપની/એસોસીએશનની યોગ્ય રચના કરવા અંગે જરૂરી અરજીઓ કરવા, પેટાનિયમો તૈયાર કરવા, સક્ષમ અધિકારીની કચેરીમાં રજુઆત કરવા તેને લગતા અન્ય કાગળો તૈયાર કરવા, દસ્તાવેજો તૈયાર કરવા, તેની નોંધણી કરાવવા વિગેરે કાર્યો કરવા જે કોઈપણ કાનુની સલાહકાર, વકીલ, સોલીસીટર્સ, ચાર્ટર્ડ એકાઉન્ટન્ટ વિગેરે રોકવાની જરૂરીયાત ઉપસ્થિત થાય તો તે અંગેની જરૂરી ફી તથા જે-તે કચેરીમાં ચુકવવાના ખર્ચ તથા ચાર્જીસ અંગે વેચાણ લેનારે મજકુર યુનિટના ધોરણે વરાડે પડતી રકમ અલગથી ચુકવવાની રહેશે નહી.
    </p>
  
    </div>
  </div>

  <!-- PAGE 16 -->
  <div class="doc-page">
    <div class="page-num">((... ૧૬ ...))</div>
    <div class="page-content">
    <p class="p-legal-noindent">
      <b>(૧૨)...</b>તેમજ મજકુર જમીન પૈકીની વગર વહેંચાયેલ વરાડે પડતી જમીનમાં હકકો વેચાણ લેનારને મળવાપાત્ર છે અને તે રીતે મજકુર જમીન અંગેનો દસ્તાવેજ મજકુર સોસાયટીની તરફેણમાં કરવાપાત્ર નથી તેમ છતાં જો મજકુર જમીનનો દસ્તાવેજ સોસાયટીની તરફેણમાં કરવાની જરૂરીયાત ઉપસ્થિત થાય તો અગર મજકુર યોજનામાં મુકવામાં આવેલ કોમન એરીયા તથા કોમન એમીનીટીઝ તથા ફેસીલીટીઝને સોસાયટીના નામે ભાડાપટ્ટે સોંપણી કરવામાં આવે તો તે અંગેની સ્ટેમ્પ ડયુટી તેમજ નોંધણી ફી ની રકમ જે ભરવાપાત્ર થાય તે રકમો પૈકીની મજકુર યુનિટ મુજબની વરાડે પડતી રકમો ચુકવવા વેચાણ લેનાર જવાબદાર છે અને રહેશે.
    </p>
    <p class="p-legal">
      <b>(૧૩)...વેચાણ આપનારની ખાતરી અને બાંહેધરી</b><br/>
      <b>૧૩.૧</b> આ કરારના વેચાણ આપનારના મજકુર જમીન તથા મજકુર યોજનાના તમામ રાઈટ ટાઈટલ કલીયર, માર્કેટેબલ અને સેલેબલ છે અને તે મુજબનુ ટાઈટલ કલીયરન્સ સર્ટીફિકેટ તેમના એડવોકેટ પાસેથી મેળવી લીધેલ છે અને વેચાણ આપનાર કાયદેસર રીતે મજકુર જમીનનો કબજો ધારણ કરે છે અને તે રીતે મજકુર જમીન ઉપર મજકુર યોજના મુકવાનો વેચાણ આપનારને સંપુર્ણ હકક અને અધિકાર છે.<br/>
      <b>૧૩.૨</b> મજકુર યોજનાના વિકાસ સારૂ જે-તે સક્ષમ કચેરી/અધિકારી પાસેથી મેળવવાપાત્ર તમામ મંજુરીઓ/હુકમો/પરવાનગીઓ વેચાણ આપનારે મેળવેલ છે.<br/>
      <b>૧૩.૩</b> મજકુર જમીનમાં ટાઈટલ રીપોર્ટમાં જણાવ્યા મુજબ કોઈપણ પ્રકારનો અવરોધ નથી.<br/>
      <b>૧૩.૪</b> મજકુર જમીન ઉપર કોઈપણ પ્રકારના હુકમો કે મુકદમા હાલ જારી નથી.<br/>
      <b>૧૩.૫</b> મજકુર જમીન, મજકુર યોજના અને મજકુર યુનિટ અંગે જે કોઈપણ પરવાનગી, હુકમો, મંજુરીઓ મેળવવાની થતી હોય તે તમામ વેચાણ આપનારે કાયદેસરની પ્રક્રિયા કરીને મેળવેલ છે.<br/>
      <b>૧૩.૬</b> મજકુર મીલકતનો આ બાનાખત કરવા સારૂ વેચાણ આપનાર કાયદેસર રીતે હકકદાર છે અને મજકુર મિલકતના રાઈટ, ટાઈટલને નુકશાન થાય અગર તેને અસર કરે તેવુ કોઈપણ કૃત્ય વેચાણ આપનારે કરેલ નથી.<br/>
      <b>૧૩.૭</b> વેચાણ લેનારને અસર કરે તે મુજબના મજકુર યોજના કે તેના કોઈપણ ભાગ અંગે અગર મજકુર યુનિટ અંગે અન્ય કોઈપણ વ્યક્તિ કે વિકાસકાર કે સંસ્થા સાથે કોઈપણ જાતના કરારો, લખાણો, વ્યવહારો વેચાણ આપનારે કરેલ નથી.<br/>
      <b>૧૩.૮</b> મજકુર યુનિટનુ વેચાણ લેનારની તરફેણમાં વેચાણ કરવા અંગે વેચાણ આપનાર કોઈપણ રીતે અબાધિત નથી તેની વેચાણ આપનાર આથી બાંહેધરી આપે છે.
    </p>
  
    </div>
  </div>

  <!-- PAGE 17 -->
  <div class="doc-page">
    <div class="page-num">((... ૧૭ ...))</div>
    <div class="page-content">
    <p class="p-legal-noindent">
      <b>૧૩.૯</b> મજકુર યોજનાના તમામ યુનિટોનુ વેચાણ થયેથી વેચાણ આપનાર મજકુર યોજનાની કોમન એમીનીટીઝ તથા ફેસીલીટીઝ તેમજ કોમન એરીયાનો વહીવટ તેમજ તેને આનુષાંગીક જમા કરવામાં આવેલ વહીવટી ડિપોઝીટની રકમ તથા તેમાંથી થયેલ ખર્ચ સહિતના હિસાબો સહિત તથા મજકુર યોજનાના તમામ બંધારણ સહિત સ્થાપવામાં આવનાર સોસાયટીને સોંપવાના રહેશે.<br/>
      <b>૧૩.૧૦</b> મજકુર યુનિટનો કબજો વેચાણ લેનારને સોંપવામાં આવે અગર મજકુર યુનિટનો વેચાણ દસ્તાવેજ વેચાણ લેનારની તરફેણમાં કરવામાં આવે, તે બે માંથી જે પ્રથમ થાય ત્યાં સુધી વેચાણ આપનારે મજકુર યોજનાના સંદર્ભમાં મજકુર યુનિટ મુજબ વરાડે પડતી ચુકવવાપાત્ર રકમો, વહીવટી ખર્ચ, ટેક્ષ, લાગા, વેરા, ઉપકર, જમીન, મહેસુલ, વિગેરે તમામ ચુકવણી ચાલુ રાખવાની રહેશે.<br/>
      <b>૧૩.૧૧</b> મજકુર યોજના અગર મજકુર જમીનને સંપાદનમાં અગર અધિગ્રહણ કરવા અંગેનો કોઈ સ્થાનિક/રાજય/કેન્દ્ર સરકાર દ્વારા જાહેરનામુ, વટહુકમ કે ખાનગી નોટીસ વેચાણ આપનારને આપવામાં આવેલ નથી અગર મળેલ નથી.
    </p>
    <p class="p-legal">
      <b>(૧૪)...વેચાણ લેનાર પોતે જાતે તથા તેના કુટુંબના સભ્યો તથા મજકુર યુનિટનો ઉપયોગ કરનાર વ્યક્તિઓ વતી આથી વેચાણ આપનારને ખાત્રી અને બાંહેધરી આપે છે કે,</b><br/>
      <b>૧૪.૧</b> વેચાણ લેનારને મજકુર યુનિટનો કબજો સોંપવામાં આવે ત્યારથી વેચાણ લેનારે મજકુર યુનિટની સાર-સંભાળ તથા વહીવટ પોતાના ખર્ચે યોગ્ય રીતે કરવાનો રહેશે તેમજ મજકુર યુનિટને અગર મજકુર યોજનાના અન્ય યુનિટોને તેમજ મજકુર યોજનાના અન્ય ભાગોને નુકશાન થાય તે મુજબના કોઈપણ જાતના સુધારા-વધારા મજકુર યુનિટમાં કરવાના નથી તેમજ કાયદેસરના જે કોઈપણ સુધારા-વધારા મજકુર યુનિટમાં કરવાપાત્ર હોય તે તમામ વેચાણ લેનારે વેચાણ આપનાર અગર મજકુર સોસાયટી અગર સક્ષમ હકુમતી અધિકારીની લેખિત પરવાનગી મેળવીને કરવાના છે અને રહેશે.<br/>
      <b>૧૪.૨</b> મજકુર યુનિટને અગર મજકુર યોજનાના કોઈપણ આંતરીક કે બાહ્ય ભાગને નુકશાન થાય અગર જાનમાલની હાની થાય અગર પ્રકૃતિને નુકશાન થાય તેવા કોઈપણ ગેરકાયદેસરના અને જોખમી પ્રવાહી, માલસામાન વિગેરે વેચાણ લેનારે મજકુર યુનિટમાં સંગ્રહ કરવાનો નથી. તેમજ મજકુર યુનિટમાં કોઈપણ જાતનો માલસામાન, મજકુર યોજનાના દરવાજા, સીડી, દિવાલો કે અન્ય કોમન એમીનીટીઝ કે ફેસીલીટીઝને અગર અન્ય યુનિટોને નુકશાન ન થાય તે રીતે લાવવા-લઈ જવાનો રહેશે તેમ છતાં જો વેચાણ લેનાર દ્વારા આ મુજબનુ કૃત્ય કરવામાં આવશે તો તે અંગેના પરિણામો, નુકશાન તથા ખર્ચની તમામ જવાબદારી વેચાણ લેનારની હોવાનુ ગણાશે.
    </p>
  
    </div>
  </div>

  <!-- PAGE 18 -->
  <div class="doc-page">
    <div class="page-num">((... ૧૮ ...))</div>
    <div class="page-content">
    <p class="p-legal-noindent">
      <b>૧૪.૩</b> વેચાણ લેનારે મજકુર યુનિટના આંતરીક અને બાહ્ય ભાગોમાં અગર આર.સી.સી. બીમ, સીલીંગ, કોલમ, સ્લેબ વિગેરેમાં અગર મજકુર યોજનાના અન્ય યુનિટો, બિલ્ડીંગ કે અન્ય ભાગોને નુકશાન થાય તે મુજબની તોડફોડ કરવાની નથી કે મજકુર યુનિટની બાહ્ય દિવાલમાં કરવામાં આવેલ રંગરોગાન કે દેખાવમાં કોઈ ફેરફાર કરવાનો નથી. અગર મજકુર યુનિટમાં કરવામાં આવેલ નળ-ગટર-પાણીના જોડાણો કે વીજળીના જોડાણોમાં વેચાણ આપનાર અગર મજકુર સોસાયટી અગર સ્થાનિક સક્ષમ અધિકારીની લેખિત સૂચના/સંમતી વગર ફેરફારો કરવા-કરાવવાના નથી. તેમ છતાં જો વેચાણ લેનાર દ્વારા આ મુજબનુ કૃત્ય કરવામા આવશે તો તે અંગેના પરિણામો, નુકશાન તથા ખર્ચની તમામ જવાબદારી વેચાણ લેનારની હોવાનુ ગણાશે.<br/>
      <b>૧૪.૪</b> મજકુર યોજનાનુ નામ હંરહંમેશ માટે માત્ર <b>“સેન્ટોરા”</b> રહેશે અને તે કોઈપણ સંજોગોમાં બદલવાનુ રહેશે નહી.<br/>
      <b>૧૪.૫</b> મજકુર યોજનાના વિમાની રકમ અગર ચુકવવાપાત્ર પ્રિમીયમની રકમમાં વધારો થઈ શકે તેવુ કોઈપણ જાતનુ કૃત્ય કે કાર્યવાહી વેચાણ લેનારે કરવા-કરાવવાની નથી તેમ છતાં જો તેવુ કોઈ કૃત્ય વેચાણ લેનાર દ્વારા કરવામાં આવશે તો તેવા વધારાના ચુકવવાપાત્ર રકમની જવાબદારી વેચાણ લેનારની રહેશે.<br/>
      <b>૧૪.૬</b> મજકુર યોજનાના યોગ્ય વહીવટ અને વ્યવસ્થા સારૂ સફાઈ કામદારો રાખવામાં આવશે અને તે રીતે વેચાણ લેનારે મજકુર યોજનાના કોઈપણ ભાગમાં ગંદકી થાય તે મુજબનો સુકો કે લીલો કચરો કોઈપણ જગ્યાએ ફેંકવાનો નથી પરંતુ તેવો કચરો પોતાના યુનિટમાં દૈનિક ધોરણે એકઠો કરવાનો રહેશે અને સફાઈ કામદારને સોંપવાનો રહેશે.<br/>
      <b>૧૪.૭</b> વેચાણ આપનાર અગર મજકુર સોસાયટી દ્વારા માંગણી કરવામાં આવે ત્યારે અગર અગાઉ જે સુચના આપવામાં આવેલી હોય તે મુજબ દિન-૧૦ સુધીમાં વેચાણ લેનારે સોસાયટીની ઓફિસમાં વરાડે પડતી ચુકવવાની સીકયોરીટી ડીપોઝીટની રકમો તેમજ માસિક વહીવટી ખર્ચની રકમો વિગેરે વિના આનાકાનીએ ચુકવવાની રહેશે.<br/>
      <b>૧૪.૮</b> મજકુર યુનિટના સ્થાનિક અધિકૃત કચેરીને ચુકવવાપાત્ર ટેક્ષ, બીલ, વેરા, વીમો વિગેરેની રકમો વેચાણ લેનારે યોગ્ય સમયે ચુકવવાની રહેશે. તેમજ મજકુર યુનિટમાં વેચાણ લેનાર દ્વારા જો કોઈ ફેરફાર કરવામાં આવે અને તે કારણોસર આ મુજબની રકમોમાં વધારો થાય તો તે પણ વેચાણ લેનારે ચુકવવાની રહેશે.<br/>
      <b>૧૪.૯</b> જ્યાં સુધી વેચાણ આપનાર અગર મજકુર સોસાયટીને ચુકવવાપાત્ર રકમોની ચુકવણી ન થાય ત્યાં સુધી તેમજ વેચાણ આપનાર અગર મજકુર સોસાયટી દ્વારા અગાઉથી લેખિતમાં પરવાનગી આપવામાં ન આવે ત્યાં સુધી વેચાણ લેનાર આ બાનાખતના કરારના લાભ અને
    </p>
  
    </div>
  </div>

  <!-- PAGE 19 -->
  <div class="doc-page">
    <div class="page-num">((... ૧૯ ...))</div>
    <div class="page-content">
    <p class="p-legal-noindent">
      પરિબળ સહિત મજકુર યુનિટને વેચાણ, ભાડાપટ્ટે, એસાઈન તબદિલી કે અન્ય કોઈપણ રીતે સોંપી શકશે નહીં.<br/>
      <b>૧૪.૧૦</b> મજકુર યોજનાના યોગ્ય વહીવટ અને વ્યવસ્થા સારૂ વેચાણ આપનાર તથા મજકુર સોસાયટી દ્વારા નકકી કરવામાં આવેલ ધારાધોરણ, નિતી-નિયમોનુ વેચાણ લેનારે પાલન કરવાનુ રહેશે. તેમજ ભવિષ્યમાં તેવા ધારાધોરણ, નિતી નિયમોમાં સર્વસંમતીથી અગર બહુમતીથી સુધારા-વધારા, ફેરફાર કરવામાં આવે તો તમામનુ પણ વેચાણ લેનારે અગર વખતોવખતના કબજેદારોએ પાલન કરવાનુ છે અને રહેશે. તેમજ કેન્દ્ર/રાજ્ય સરકાર કે સ્થાનિક હકુમત દ્વારા જો કોઈ નિયમો કાયદાઓમાં સુધારા, વધારા કે અમલમાં મુકવામાં આવે તો તમામનુ પણ વેચાણ લેનારે પાલન કરવાનુ છે અને રહેશે અને તે કારણોસર વેચાણ લેનાર મજકુર યુનિટ અંગે જે કોઈપણ રકમો ચુકવતા આવતા હોય તેમાં સુધારો વધારો થાય તે રકમો વેચાણ લેનારે ચુકવવાની છે અને રહેશે.<br/>
      <b>૧૪.૧૧</b> વેચાણ લેનાર આ કરારના વેચાણ આપનારને તથા તેના સર્વેયર, કર્મચારીઓ વિગેરેને યોગ્ય સમયે મજકુર યુનિટની પરિસ્થિતિ ની ચકાસણી કરવા મજકુર યુનિટમાં પ્રવેશ કરવાની પરવાનગી આપશે.
    </p>
    <p class="p-legal">
      <b>(૧૫)...</b>વેચાણ આપનારને વહીવટી ફાળા તરીકે અગાઉથી ચુકવવામાં આવેલી રકમો અગર જમા કરવામાં આવેલ રકમો, તેમજ સોસાયટીની સ્થાપના કરવા અંગે મેળવેલ રકમો તેમજ મજકુર યોજનાના કોમન વહીવટી ખર્ચ અંગે મેળવેલ રકમો, કાનુની સલાહકારને ચુકવવાને મેળવેલ રકમો અંગે વેચાણ આપનારને સ્થાનિક યોગ્ય બેંકમાં ખાતુ ખોલાવવાનુ રહેશે અને તે તમામ રકમો તેમાં જમા કરાવવાની રહેશે અને તે રકમોનો વેચાણ આપનારે માત્ર તે મુજબના ખર્ચ સારૂ જ ઉપયોગ કરવાનો રહેશે.
    </p>
    <p class="p-legal">
      <b>(૧૬)...</b>આ બાનાખતના કરારમાં દર્શાવેલ ન હોય તેવી કોઈપણ વિષય, વસ્તુ કે મજકુર યોજનાના કોઈપણ ભાગને કોઈપણ સંજોગોમાં મજકુર યુનિટ સાથેનો ભાગ કે હકક ગણવાનો રહેશે નહીં. તેમજ વેચાણ લેનારે મજકુર યુનિટ સાથે પ્રાપ્ત થયેલ કોમન એરીયાના વરાડે પડતા વગર વહેંચાયેલા હકકો સિવાય કોઈપણ હકક પ્રાપ્ત થશે નહીં અને જ્યાં સુધી વેચાણ આપનાર દ્વારા મજકુર યોજનાના ખુલ્લા ભાગો તથા અન્ય કોમન વિસ્તાર વેચાણ કે તબદીલ કરવામાં ન આવે ત્યાં સુધીની તેની માલીકી વેચાણ આપનારની હોવાનુ ગણાશે.
    </p>
    <p class="p-legal">
      <b>(૧૭)...મજકુર “સેન્ટોરા” નામની યોજના અંગે અમો વેચાણ આપનારે બજાજ હાઉસીંગ ફાયનાન્સ લીમીટેડ ની મુંબઈ શાખા (મજકુર બેંક) પાસેથી રૂા.૩૮,૦૦,૦૦,૦૦૦/- અંકે રૂપિયા આડત્રીસ કરોડ પુરા પ્રોજેકટ લોન લીધેલ છે જે અંગેનું મોર્ગેજ ડીડ ગાંધીનગર (ઝોન-૨) ના સબ રજીસ્ટ્રાર સાહેબશ્રીની કચેરીમાં દસ્તાવેજ નંબર : </b>
    </p>
  
    </div>
  </div>

  <!-- PAGE 20 -->
  <div class="doc-page">
    <div class="page-num">((... ૨૦ ...))</div>
    <div class="page-content">
    <p class="p-legal-noindent">
      <b>૧૬૬૦૧ થી તા.૦૧-૦૬-૨૦૨૬ ના રોજ નોંધાવેલ છે જે હાલ જારી છે અને તેની ચુકવણી કરવાની જવાબદારી અમો વેચાણ આપનાર ભાગીદારી પેઢીની છે અને તે રીતે મજકુર યુનિટ સહીતની મજુકર યોજના મજકુર બેંક પાસે ગીરો છે અને મજકુર યુનીટના વેચાણ દસ્તાવેજ પહેલા બેંક માંથી મજકુર યુનીટના વેચાણની સામે કોઈ વાંધો નથી (NOC) તે મુજબનું પ્રમાણપત્ર બેંકમાંથી અમો વેચાણ આપનારે લાવી આપવાનું રહેશે જેની ખાત્રી અને બાંહેધરી આપીએ છીએ.</b>
    </p>
    <p class="p-legal">
      <b>(૧૮)..</b>આ બાનાખતના કરાર વેચાણ આપનાર દ્વારા વેચાણ લેનારને ચકાસણી અર્થે સોંપવામાં આવશે પરંતુ તેનાથી કોઈપણ પક્ષકાર ઉપર કોઈપણ જાતની જવાબદારી ઉપસ્થિત થશે નહીં. જ્યાં સુધી આ બાનાખતના કરારમાં જણાવેલ પેમેન્ટ પ્લાનની વિગતો મુજબ ચુકવણી સહિત તથા અન્ય શરતો અને જોગવાઈઓ મંજુર કરીને દિન-૩૦ માં સહીમતા કરીને વેચાણ આપનારને સુપ્રત ન કરે તેમજ વેચાણ આપનારની સુચના મુજબ તેની જરૂરી નોંધણી ન કરાવે ત્યાં સુધી આ બાનાખતમાં જણાવેલ જોગવાઈઓનો અમલ થયેલો ગણાશે નહીં. જો વેચાણ લેનાર બાનાખતનો કરાર મળેથી દિન-૩૦ (ત્રીસ) માં તેની સહીમતા કરીને સુપ્રત કરવામાં અગર વેચાણ આપનારની સુચના મુજબ તેની નોંધણી કરવામાં નિષ્ફળ જાય તો વેચાણ આપનાર તેવુ કૃત્ય સુધારવા સારૂ વેચાણ લેનારને દિન-૧૫ (પંદર) ની લેખિત નોટીસ આપીને જાણ કરશે અને તે નોટીસ મુજબ જો વેચાણ લેનાર દ્વારા વર્તન કરવામાં ન આવે તો વેચાણ આપનાર મજકુર યુનિટ અંગેની વેચાણ લેનારની બુકીંગ અરજી રદ કરવા હકકદાર રહેશે અને તે મુજબના કસુરના કારણે વેચાણ લેનાર દ્વારા જમા કરવામાં આવેલ રકમના ૧૦% રકમ ફોરફીટ કરીને બાકીની રકમ વેચાણ આપનારે વિના વ્યાજે તેમજ વિના વળતરે વેચાણ લેનારને પરત કરવાની રહેશે.
    </p>
    <p class="p-legal">
      <b>(૧૯)..</b>આ બાનાખતનો કરાર તથા તેમાં દર્શાવવામાં આવેલ પરિશિષ્ટ, એનેક્ષર વિગેરે આ કરારના પક્ષકારો વચ્ચે મજકુર યુનિટના વેચાણ વ્યવહાર સારૂ બંધારણ ઉપસ્થિત કરે છે અને તે રીતે મજકુર યુનિટ અંગે અગાઉ જે કોઈપણ મૌખિક કે લેખિત કરાર, એલોટમેન્ટ, પત્રવ્યવહાર, સમજુતી વિગેરે પક્ષકારો વચ્ચે કરવામાં આવેલ હોય તે તમામ આ કરારમાં આવરી લેવામાં આવેલ હોઈ રદબાતલ ગણવામાં આવે છે.
    </p>
    <p class="p-legal">
      <b>(૨૦)..</b>આ બાનાખતના કરારની શરતો અને જોગવાઈઓમાં બંને પક્ષકારોની લેખિત સંમતીથી સુધારો વધારો કરી શકાશે.
    </p>
    <p class="p-legal">
      <b>(૨૧)...</b>આ બાનાખતના કરારમાં જણાવેલ શરતો, જોગવાઈઓ અને જવાબદારીઓ મજકુર યુનિટના
    </p>
  
    </div>
  </div>

  <!-- PAGE 21 -->
  <div class="doc-page">
    <div class="page-num">((... ૨૧ ...))</div>
    <div class="page-content">
    <p class="p-legal-noindent">
      વેચાણ લેનાર તેમજ તેના કુટુંબના સભ્યો, વંશ, વાલી, વારસો, વખતોવખતના માલિકો, કબજેદારો વિગેરે તમામને હરહંમેશ લાગુ પડશે અને તેઓ તેનો અમલ કરવા બંધાયેલા રહેશે તે હકીકત વેચાણ લેનાર સ્પષ્ટપણે કબુલ મંજુર રાખે છે.
    </p>
    <p class="p-legal">
      <b>(૨૨)..</b>જો આ બાનાખતના જણાવેલ શરતો, જોગવાઈઓ કે નિયમો કેન્દ્ર/રાજય સરકારના કોઈ કાયદા અગર કોઈ કોર્ટ/કચેરીનાં હુકમો મુજબ અયોગ્ય અગર બિનઅસરકારક હોવાનું ફલીત થાય તો તે સંજોગોમાં તેવી શરત, જોગવાઈ કે નિયમોમાં સુધારો કરવાનો રહેશે અગર તે રદ કરવાનો રહેશે તેમજ તેના બદલે કાયદા મુજબ જો કોઈ નવી શરત, જોગવાઈ કે નિયમોનો ઉમેરો કરવામાં આવે તો તે બંને પક્ષકારોને બંધનકર્તા રહેશે તેમજ આ મુજબનાં કારણોસર આ બાનાખત કરારની અન્ય શરતો કે જોગવાઈઓ કે નિયમોને કોઈપણ જાતની અસર થશે નહીં અને તેનો અમલ જારી રહેશે.
    </p>
    <p class="p-legal">
      <b>(૨૩)..</b>વેચાણ લેનારે મજકુર યોજનાના અન્ય યુનીટના વેચાણ લેનારાઓ સાથે મજકુર યોજના અંગે ચુકવવાની રકમો અંગે વેચાણ આપનાર દ્વારા મજુકર યુનીટના કારપેટ એરીયા મુજબ મજકુર યોજનાના કોમન એરીયા વેચાણ લેનારને વરાડે પડતો વગર વહેંચાયેલ હકક, હિત, હિસ્સો આપવામાં આવેલ છે અને વેચાણ લેનારે તે મુજબના વરાડે પડતા વગર વહેંચાયેલ હિસ્સા મુજબનું ધોરણ અમલમાં લેવાનું રહેશે.
    </p>
    <p class="p-legal">
      <b>(૨૪)..</b>આ બાનાખતના કરારમાં જણાવેલ શરતો, જોગવાઈઓ અને નિયમોને આધીન મજકુર યુનીટનાં વેચાણ વ્યવહારનો યોગ્ય અમલ કરવા સારૂ જો પક્ષકારો વચ્ચે અન્ય કોઈપણ લખાણો, દસ્તાવેજો, કાગળો વિગેરે કરવાની જરૂરીયાત ઉપસ્થિત થાય તો બંને પક્ષકારોએ તેવા લખાણો, દસ્તાવેજો, કાગળો વિગેરે જે તે પક્ષકારની તરફેણમાં વિના આનાકાનીએ કરી આપવાના રહેશે.
    </p>
    <p class="p-legal">
      <b>(૨૫)..</b>આ બાનાખતનો કરાર વેચાણ આપનારની ઓફીસે અગર બંને પક્ષકારોને માન્ય તેવા શહેર અમદાવાદના કોઈપણ સ્થળે કરવાનો રહેશે અને આ બાનાખતના કરારમાં વેચાણ આપનારે અગર તેના અધિકૃત વ્યક્તિએ અગર પાવર ઓફ એટર્નીએ સહીમતા કરવાના રહેશે અને તેની નોંધણી સક્ષમ નોંધણીની કચેરીમાં અગર અન્ય સક્ષમ અધિકૃત અધિકારી પાસે કરાવવાની રહેશે અને તે મુજબ આ બાનાખતના કરારનો અમલ થયેલો ગણવાનો રહેશે.
    </p>
    <p class="p-legal">
      <b>(૨૬)..</b>મજકુર મીલકત અંગેનો આ બાનાખતનો કરાર તેમજ વેચાણ દસ્તાવેજ કે અન્ય કોઈપણ દસ્તાવેજ વેચાણ લેનાર અગર વેચાણ આપનાર અગર વેચાણ આપનારના અધિકૃત વ્યક્તિએ નોંધણી અર્થે નોંધણી અધિનિયમની જોગવાઈઓને આધીન યોગ્ય સમય મર્યાદામાં સક્ષમ કચેરીમાં રજુ કરવાનો છે અને રહેશે.
    </p>
    <p class="p-legal">
      <b>(૨૭)..</b>મજકુર મીલકતનાં આ બાનાખતના કરારને આધીન આ બાનાખતના પક્ષકારોને મોકલવાપાત્ર
    </p>
  
    </div>
  </div>

  <!-- PAGE 22 -->
  <div class="doc-page">
    <div class="page-num">((... ૨૨ ...))</div>
    <div class="page-content">
    <p class="p-legal-noindent">
      તમામ વ્યવહારની બજવણી પક્ષકારોના નીચે મુજબના સરનામે રજીસ્ટર્ડ પોસ્ટ એ.ડી. થી તેમજ ઈ-મેઈલથી અગર યોગ્ય પોસ્ટલ પ્રમાણીત મારફતે કરવાની છે અને રહેશે અને મુજબ કરવામાં આવેલ પત્રવ્યવહારને માન્ય ગણવામાં આવશે.
    </p>
    
    <div style="margin: 16px 0;">
      <p style="font-weight: 800; font-size: 13.5px; margin-bottom: 4px;">વેચાણ આપનાર :-</p>
      <div class="spec-grid">
        <div class="spec-row"><div class="spec-key">નામ</div><div class="spec-colon">:</div><div class="spec-val">રૂદ્ર ડેવલોપર્સ એ નામની ભાગીદારી પેઢી</div></div>
        <div class="spec-row"><div class="spec-key">સરનામું</div><div class="spec-colon">:</div><div class="spec-val">“સેન્ટોરા”, લુબી કોર્પોરેટ હાઉસ રોડ, ત્રાગડ અંડરપાસ, વૈષ્ણદેવી સર્કલની બાજુમાં, ખોરજ, અમદાવાદ-૩૮૨૪૨૧</div></div>
        <div class="spec-row"><div class="spec-key">ઈમેઈલ</div><div class="spec-colon">:</div><div class="spec-val">rudradev6225@gmail.com</div></div>
      </div>

      <p style="font-weight: 800; font-size: 13.5px; margin: 12px 0 4px 0;">વેચાણ લેનાર :-</p>
      <div class="spec-grid">
        <div class="spec-row"><div class="spec-key">નામ</div><div class="spec-colon">:</div><div class="spec-val"><span class="val-bold">${[ctx.buyerName, ...(ctx.jointBuyers || []).map(b => b.name)].filter(Boolean).length > 1 ? [ctx.buyerName, ...(ctx.jointBuyers || []).map(b => b.name)].filter(Boolean).map((n, i) => `${['(૧)', '(૨)', '(૩)', '(૪)', '(૫)'][i] || `(${i + 1})`} ${n}`).join('&nbsp;&nbsp;') : ctx.buyerName}</span></div></div>
        <div class="spec-row"><div class="spec-key">સરનામું</div><div class="spec-colon">:</div><div class="spec-val"><span class="val-bold">${ctx.buyerAddress || 'અમદાવાદ, ગુજરાત'}</span></div></div>
        <div class="spec-row"><div class="spec-key">ઈ-મેઈલ / ફોન</div><div class="spec-colon">:</div><div class="spec-val"><span class="val-bold">${ctx.buyerPhone || '—'}</span></div></div>
      </div>
    </div>

    <p class="p-legal">
      આ બાનાખતનો કરાર કર્યા તારીખથી જો ઉપર જણાવ્યા મુજબના વેચાણ આપનાર અગર વેચાણ લેનારની પત્રવ્યવહારની વિગતોમાં કોઈ સુધારો કરવામાં આવે તો તેની લેખીત જાણ જે તે પક્ષકારને કરવાની રહેશે અને જો તે મુજબની જાણ જે તે પક્ષકાર દ્વારા અન્ય પક્ષકારને કરવામાં ન આવે તો તે સંજોગોમાં જે તે પક્ષકાર પાસે રહેલ પત્રવ્યવહારની અંતિમ વિગત માન્ય વિગત ગણાશે અને તે મુજબના પત્રવ્યવહાર જે તે પક્ષકારોને બંધનકર્તા રહેશે.
    </p>
    <p class="p-legal">
      <b>(૨૮)..</b>જો મજકુર મીલકત એક થી વધુ વ્યક્તિ દ્વારા ધારણકર્તા હોય તો તે સંજોગોમાં આ બાનાખતના કરારમાં તેમજ તબદીલીના દસ્તાવેજમાં વેચાણ લેનાર તરીકે જે પ્રથમ વ્યક્તિનું નામ હોય તો વ્યક્તિના નામે તથા સરનામે પત્રવ્યવહાર કરવામાં આવશે અને તેવા પત્રવ્યવહાર તમામ વેચાણ લેનારને મોકલવામાં આવેલ છે અને મળેલ છે તેમ માનવામાં આવશે.
    </p>
    <p class="p-legal">
      <b>(૨૯)..</b>મજકુર મીલકતના આ બાનાખતના કરાર તેમજ તબદીલીના દસ્તાવેજ અગર આ બાનાખતના કરારમાં જણાવ્યા મુજબના અન્ય કોઈપણ કાગળો, લખાણો વિગેરે ભરવાપાત્ર સ્ટેમ્પ ડયુટી તથા નોંધણી ફી નો ખર્ચ વેચાણ લેનારે ભોગવવાનો છે અને રહેશે.
    </p>
    <p class="p-legal">
      <b>(૩૦)</b>જો આ બાનાખતના કરારમાં જણાવેલ કોઈપણ શરતો, જોગવાઈઓ અને જવાબદારીઓ અંગે પક્ષકારો વચ્ચે મતભેદ કે તકરાર ઉપસ્થિત થાય તો તેનું નિરાકરણ બંને પક્ષકારોએ વાટાઘાટોથી કરવાનું રહેશે તેમ છતાં જો નિરાકરણ ન આવે તો જે તે પક્ષકાર ગુજરાત
    </p>
  
    </div>
  </div>

  <!-- PAGE 23 -->
  <div class="doc-page">
    <div class="page-num">((... ૨૩ ...))</div>
    <div class="page-content">
    <p class="p-legal-noindent">
      રીયલ એસ્ટેટ રેગ્યુલેશનના નિવેડા અધીકારી દ્વારા નિકાલ કરવામાં આવશે.
    </p>
    <p class="p-legal">
      <b>(૩૧)</b>આ બાનાખતના કરારમાં જણાવેલ શરતો, જોગવાઈઓ અને જવાબદારીઓ તેમજ તેને ઉદભવતા પ્રશ્નોને ભારત દેશમાં અમલમાં હોય તેમજ વખતોવખત અમલમાં મુકવામાં આવે તેવા તમામ કાયદા અને નિયમો લાગુ હોવાનું ગણાંશે અને આ બાનાખતના કરારની જોગવાઈઓ અને જવાબદારીના અમલ અંગેનું ન્યાયીક અદાલતનું અધિકારક્ષેત્ર શહેર <b>અમદાવાદ</b> હોવાનું ગણાંશે.
    </p>

    <div class="schedule-title">પરિશિષ્ટ-૧</div>
    <div class="schedule-subtitle">મજકુર સઘળી જમીનનું વર્ણન</div>
    <p class="p-legal">
      જત રજીસ્ટ્રેશન ડીસ્ટ્રીક્ટ ગાંધીનગર સબ-ડીસ્ટ્રીક્ટ ગાંધીનગર (ઝોન-૨) ના ગાંધીનગર તાલુકાના મોજે ગામ ખોરજની સીમના સર્વે નંબર : ૩૫૩/૩ ની ૬૮૮૦ ચો.મી. જમીનનો ટી.પી.સ્કીમ નંબર : ૪૦૯/અ (ખોરજ-ત્રાગડ) માં સમાવેશ થતા તે અન્વયે ફાળવેલ ફા.પ્લોટ નં. ૮૨ની ૪૧૨૮ ચો.મી. જમીનનો સીટી સર્વે રેકર્ડમાં સમાવેશ થતા તેને સીટી સર્વે વોર્ડ-ખોરજ(બિનખેતી) ના શીટ નંબર : NA99 અન્વયે ફાળવવામાં આવેલ સીટી સર્વે નંબર : NA353/3 ની કુલ ૪૧૨૮ ચો.મી.ના ક્ષેત્રફળની મલ્ટીપર્પઝના હેતુની બિનખેતીની જમીન તથા સર્વે નંબર : ૩૫૬/૨ ની કુલ ૭૨૮૪ ચો.મી. જમીનનો ટી.પી.સ્કીમ નંબર : ૪૦૯/અ (ખોરજ-ત્રાગડ) માં સમાવેશ થતા તે અન્વયે ફાળવેલ ફા.પ્લોટ નં. ૮૭ ની ૪૩૭૦ ચો.મી. જમીનનો સીટી સર્વે રેકર્ડમાં સમાવેશ થતા તેને સીટી સર્વે વોર્ડ-ખોરજ(બિનખેતી) ના શીટ નંબર : NA99 અન્વયે ફાળવવામાં આવેલ સીટી સર્વે નંબર : NA356/2P1 ની કુલ ૪૩૭૦ ચો.મી.ના ક્ષેત્રફળની મલ્ટીપર્પઝના હેતુની બિનખેતીની જમીન આવેલ અને બંને સીટી સર્વે નંબરનું એકત્રીતકરણ કરતા એકત્રીત સીટી સર્વે નં.NA353/3 ની કુલ્લે ૮૪૯૮ ચો.મી ના ક્ષેત્રફળની મલ્ટીપર્પઝના હેતુની બિનખેતીની જમીન તથા તેનાં ખુંટ ચારની વિગત.
    </p>

    <div class="spec-grid" style="margin: 12px 0;">
      <div class="spec-row"><div class="spec-key">પૂર્વ</div><div class="spec-colon">:</div><div class="spec-val">ફા.પ્લોટ નંબર : ૮૧ વાળી જમીન</div></div>
      <div class="spec-row"><div class="spec-key">પશ્ચિમ</div><div class="spec-colon">:</div><div class="spec-val">૧૮ મીટર ટી.પી.રોડ</div></div>
      <div class="spec-row"><div class="spec-key">ઉત્તાર</div><div class="spec-colon">:</div><div class="spec-val">૧૮ મીટર ટી.પી.રોડ</div></div>
      <div class="spec-row"><div class="spec-key">દક્ષિણ</div><div class="spec-colon">:</div><div class="spec-val">રીઝર્વેશન પ્લોટ</div></div>
    </div>

    <div class="schedule-title">પરિશિષ્ટ-૨</div>
    <div class="schedule-subtitle">કોમન એમીનીટીઝ તથા ફેસીલીટીઝની વિગત</div>
    <p class="p-legal">
      સદર <b>“સેન્ટોરા”</b> નામની યોજનામાં મેઈન ગેટ, સીકયોરીટી કેબીન, લીફટ, સી.સી.ટી.વી. કેમેરા, ૨૪ કલાક પાણીની સુવિધા, ગાર્ડન, ચિલ્ડ્રન પ્લે એરીયા વિગેરેની સુવિધાઓનો કોમન ઉપયોગ કરવાના હકકો સહીતની મીલકત.
    </p>

    <div class="schedule-title" style="margin-top: 14px;">પરિશિષ્ટ-૩</div>
  
    </div>
  </div>

  <!-- PAGE 24 -->
  <div class="doc-page">
    <div class="page-num">((... ૨૪ ...))</div>
    <div class="page-content">
    <div class="schedule-subtitle">મજકુર મીલકતનું વર્ણન</div>
    <p class="p-legal">
      જત રજીસ્ટ્રેશન ડીસ્ટ્રીક્ટ ગાંધીનગર સબ-ડીસ્ટ્રીક્ટ ગાંધીનગર (ઝોન-૨) ના ગાંધીનગર તાલુકાના મોજે ગામ ખોરજની સીમના સર્વે નંબર : ૩૫૩/૩ ની ૬૮૮૦ ચો.મી. જમીનનો ટી.પી.સ્કીમ નંબર : ૪૦૯/અ (ખોરજ-ત્રાગડ) માં સમાવેશ થતા તે અન્વયે ફાળવેલ ફા.પ્લોટ નં. ૮૨ની ૪૧૨૮ ચો.મી. જમીનનો સીટી સર્વે રેકર્ડમાં સમાવેશ થતા તેને સીટી સર્વે વોર્ડ-ખોરજ(બિનખેતી) ના શીટ નંબર : NA99 અન્વયે ફાળવવામાં આવેલ સીટી સર્વે નંબર : NA353/3 ની કુલ ૪૧૨૮ ચો.મી.ના ક્ષેત્રફળની મલ્ટીપર્પઝના હેતુની બિનખેતીની જમીન તથા સર્વે નંબર : ૩૫૬/૨ ની કુલ ૭૨૮૪ ચો.મી. જમીનનો ટી.પી.સ્કીમ નંબર : ૪૦૯/અ (ખોરજ-ત્રાગડ) માં સમાવેશ થતા તે અન્વયે ફાળવેલ ફા.પ્લોટ નં. ૮૭ ની ૪૩૭૦ ચો.મી. જમીનનો સીટી સર્વે રેકર્ડમાં સમાવેશ થતા તેને સીટી સર્વે વોર્ડ-ખોરજ(બિનખેતી) ના શીટ નંબર : NA99 અન્વયે ફાળવવામાં આવેલ સીટી સર્વે નંબર : NA356/2P1 ની કુલ ૪૩૭૦ ચો.મી.ના ક્ષેત્રફળની મલ્ટીપર્પઝના હેતુની બિનખેતીની જમીન આવેલ અને બંને સીટી સર્વે નંબરનું એકત્રીતકરણ કરતા એકત્રીત સીટી સર્વે નં.NA353/3 ની કુલ્લે ૮૪૯૮ ચો.મી ના ક્ષેત્રફળની મલ્ટીપર્પઝના હેતુની બિનખેતીની જમીનમાં મુકવામાં આવેલ <b>“સેન્ટોરા”</b> નામની યોજનાની નીચે જણાવેલ મીલકત તથા મજકુર રહેણાંક યોજનામાં મુકવામાં આવેલ કોમન એરીયા, કોમન એમીનીટીઝ અને ફેસીલીટીઝના વગર વહેંચાયેલા હકકો સહીતની મીલકતના ખુંટ ચારની વિગત :-
    </p>

    <div class="spec-grid">
      <div class="spec-row"><div class="spec-key">બ્લોક નંબર</div><div class="spec-colon">:</div><div class="spec-val"><span class="val-bold">${ctx.block}</span></div></div>
      <div class="spec-row"><div class="spec-key">${ctx.unitTypeGujarati} નંબર</div><div class="spec-colon">:</div><div class="spec-val"><span class="val-bold">${ctx.unitNo}</span></div></div>
      <div class="spec-row"><div class="spec-key">માળ/ ફલોર</div><div class="spec-colon">:</div><div class="spec-val"><span class="val-bold">${ctx.floorGujarati}</span></div></div>
      <div class="spec-row"><div class="spec-key">જમીનનો વ.વ. હિસ્સો</div><div class="spec-colon">:</div><div class="spec-val"><span class="val-bold">${toGujaratiDigits(ctx.plotAreaSqmt)}</span> ચો.મી.</div></div>
      <div class="spec-row"><div class="spec-key">કારપેટ ક્ષેત્રફળ</div><div class="spec-colon">:</div><div class="spec-val"><span class="val-bold">${toGujaratiDigits(ctx.reraCarpetSqmt)}</span> ચો.મી.</div></div>
      <div class="spec-row"><div class="spec-key">બાલ્કની/વોશ એરીયા</div><div class="spec-colon">:</div><div class="spec-val"><span class="val-bold">${toGujaratiDigits(ctx.washBalconySqmt)}</span> ચો.મી.</div></div>
      <div class="spec-row"><div class="spec-key">કુલ ક્ષેત્રફળ</div><div class="spec-colon">:</div><div class="spec-val"><span class="val-bold">${toGujaratiDigits(ctx.builtUpSqmt)}</span> ચો.મી.</div></div>
      <div class="spec-row"><div class="spec-key">ટેરેસ એરીયા</div><div class="spec-colon">:</div><div class="spec-val"><span class="val-bold">${ctx.openTerraceSqmt > 0 ? toGujaratiDigits(ctx.openTerraceSqmt) + ' ચો.મી.' : '–'}</span> (ઓપન ટુ સ્કાય વાપર ઉપયોગ કરવા)</div></div>
    </div>

    <p style="text-align: center; font-weight: 800; margin: 12px 0 6px 0;">:: ખુંટચારની વિગત ::</p>
    <div class="spec-grid">
      <div class="spec-row"><div class="spec-key">પૂર્વ</div><div class="spec-colon">:</div><div class="spec-val"><span class="val-bold">${ctx.east}</span></div></div>
      <div class="spec-row"><div class="spec-key">પશ્ચિમ</div><div class="spec-colon">:</div><div class="spec-val"><span class="val-bold">${ctx.west}</span></div></div>
      <div class="spec-row"><div class="spec-key">ઉત્તાર</div><div class="spec-colon">:</div><div class="spec-val"><span class="val-bold">${ctx.north}</span></div></div>
      <div class="spec-row"><div class="spec-key">દક્ષિણ</div><div class="spec-colon">:</div><div class="spec-val"><span class="val-bold">${ctx.south}</span></div></div>
    </div>
  
    </div>
  </div>

  <!-- PAGE 25 -->
  <div class="doc-page">
    <div class="page-num">((... ૨૫ ...))</div>
    <div class="page-content">
    <p class="p-legal-noindent" style="text-align: center; font-style: italic; margin-bottom: 14px;">એ રીતે ખુંટચાર વચલી સઘળી મીલકત.</p>

    <div style="margin: 10px 0; text-align: center;">
      <div style="font-weight: 800; font-size: 14px; text-decoration: underline;">પરિશિષ્ટ-બી</div>
      <div style="font-weight: 700; margin-top: 2px;">મજકુર યુનીટના ફલોર પ્લાનની નકલ</div>
      <div style="font-size: 12px; color: #475569;">અલગથી આપવામાં આવેલ છે.</div>
    </div>

    <div style="margin: 10px 0; text-align: center;">
      <div style="font-weight: 800; font-size: 14px; text-decoration: underline;">એનેક્ષર-એ</div>
      <div style="font-weight: 700; margin-top: 2px;">મજકુર યુનીટને લગતા લે-આઉટ પ્લાન અને રજાચિઠ્ઠીની નકલ</div>
      <div style="font-size: 12px; color: #475569;">અલગથી આપવામાં આવેલ છે.</div>
    </div>

    <div style="margin: 10px 0; text-align: center;">
      <div style="font-weight: 800; font-size: 14px; text-decoration: underline;">એનેક્ષર-બી</div>
      <div style="font-weight: 700; margin-top: 2px;">રેરા નોંધણી પ્રમાણપત્રની નકલ</div>
      <div style="font-size: 12px; color: #475569;">અલગથી આપવામાં આવેલ છે.</div>
    </div>

    <div style="margin: 14px 0;">
      <div style="font-weight: 800; font-size: 14px; text-align: center; text-decoration: underline; margin-bottom: 8px;">એનેક્ષર-સી</div>
      <div style="font-weight: 800; font-size: 13.5px; text-align: center; margin-bottom: 12px;">સ્પેશીફીકેશન</div>
      
      <div class="spec-grid">
        <div class="spec-row"><div class="spec-key">સ્ટ્રકચર</div><div class="spec-colon">:-</div><div class="spec-val">આર.સી.સી. ફ્રેમ</div></div>
        <div class="spec-row"><div class="spec-key">ફલોરીંગ</div><div class="spec-colon">:-</div><div class="spec-val">વીટ્રીફાઈડ ટાઈલ્સ</div></div>
        <div class="spec-row"><div class="spec-key">દરવાજા અને બારી</div><div class="spec-colon">:-</div><div class="spec-val">ડેકોરેટીવ મેઈન ડોર તથા અન્ય ફલશ ડોર, બારીઓ એલ્યુમિનીયમ સેકસન.</div></div>
        <div class="spec-row"><div class="spec-key">પ્લાસ્ટર</div><div class="spec-colon">:-</div><div class="spec-val">બહારની તરફ ડબલ કોટ પ્લાસ્ટર, એક્રેલીક કલર સાથે તથા અંદરની તરફ ફીનીશ પ્લાસ્ટર અને પુટ્ટી ફીનીશ</div></div>
        <div class="spec-row"><div class="spec-key">કીચન</div><div class="spec-colon">:-</div><div class="spec-val">મીરર પોલીસ ગ્રેનાઈટ પ્લેટફોર્મ અને એસ.એસ. સીંક અને લીંન્ટલ લેવલ ટાઈલ્સ</div></div>
        <div class="spec-row"><div class="spec-key">ટોઈલેટ અને પ્લમ્બીંગ</div><div class="spec-colon">:-</div><div class="spec-val">સારૂ પાઈપ ફીટીંગ, કન્સીલ્ડ પ્લમ્બીંગ સાથે અને ટાઈલ્સ લીંન્ટલ લેવલ</div></div>
        <div class="spec-row"><div class="spec-key">ઈલેક્ટ્રીફીકેશન</div><div class="spec-colon">:-</div><div class="spec-val">સારી કંપનીની એસેસરીઝ તેમજ સારી કંપનીના કોપર વાયરીંગ સાથે</div></div>
        <div class="spec-row"><div class="spec-key">લીફટ</div><div class="spec-colon">:-</div><div class="spec-val">સારી કંપનીની લીફટ</div></div>
      </div>
    </div>

    <p class="p-legal">
      ઉપર મુજબનો આ બાનાખતનો કરાર બંને પક્ષકારોએ પોતાની રાજીખુશીથી તથા અકકલ હોંશીયારીથી શુદ્ધ બુદ્ધિપૂર્વક કોઈના કોઈપણ જાતના દાબ દબાણ વગર વાંચી, વંચાવી, સમજી વિચારીને કરેલ છે જે બંને પક્ષકારોને તથા તેમના હાલના તથા વખતો વખતના ભાગીદારો,
    </p>
  
    </div>
  </div>

  <!-- PAGE 26 -->
  <div class="doc-page">
    <div class="page-num">((... ૨૬ ...))</div>
    <div class="page-content">
    <p class="p-legal-noindent">
      ડાયરેકટર્સ, વંશ, વાલી, વારસો, એસાઈની, એકઝીકયુટર્સ, એડમીનીસ્ટ્રેટર્સ, સકસેસર્સ વિગેરે તમામને કબુલ મંજુર અને બંધનકર્તા છે અને રહેશે. ઉપર લખ્યુ તે સહી છે.
    </p>

    <div style="margin: 16px 0;">
      <p style="margin: 4px 0;"><b>સ્થળ :</b> અમદાવાદ.</p>
      <p style="margin: 4px 0;"><b>તારીખ :</b> <span class="val-bold">${ctx.dateStr}</span></p>
      <p style="margin: 12px 0 6px 0;">અત્રે ............................... મતુ, અત્રે ............................... શાખ.</p>
    </div>

    <div class="sign-area" style="margin-top: 30px;">
      <div class="sign-col">
        <div class="sign-title">એકતરફવાળા/વેચાણ આપનાર :-</div>
        <div style="font-size: 12px; font-weight: 700; line-height: 1.6;">
          રૂદ્ર ડેવલોપર્સ એ નામની ભાગીદારી પેઢીના<br/>
          વતી અને તરફથી તેના વહીવટકર્તા ભાગીદાર
        </div>
        <div class="sign-line">
          ...................................................<br/>
          ( &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; )
        </div>
      </div>
      <div class="sign-col">
        <div class="sign-title">સાક્ષી :-</div>
        <div style="margin-top: 20px; font-size: 12px;">૧. ...................................................</div>
        <div style="margin-top: 36px; font-size: 12px;">૨. ...................................................</div>
      </div>
    </div>
  
    </div>
  </div>

  <!-- PAGE 27 -->
  <div class="doc-page cover-page" style="page-break-after: avoid;">
    <div class="page-content">
    <div class="cover-container">
      <div class="cover-main-title">બાનાખત</div>
      <div class="cover-project-title">સાંતોરા</div>
      <div class="cover-unit-title">${ctx.unitTypeGujarati} નં. <span class="val-bold">${ctx.unitNo}</span></div>
    </div>
  
    </div>
  </div>

</body>
</html>`;
}
