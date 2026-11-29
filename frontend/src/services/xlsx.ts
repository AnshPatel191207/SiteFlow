import * as XLSX from 'xlsx';
import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import type { MonthlyReport } from '../utils/partners';

export interface FlatShopRow {
  srNo: string;
  projectName: string;
  block: string;
  floor: string;
  detail: string;
  flatNo: string;
  plotAreaSqmt: number;
  builtUpAreaSqmt: number;
  reraCarpetAreaSqmt: number;
  washBalconyAreaSqmt: number;
  openTerraceSqmt: number;
  saleDeedAmount: number;
  east: string;
  west: string;
  north: string;
  south: string;
  isShop: boolean;
}

export interface BookingRow {
  buyerName: string;
  buyerPhone: string;
  unitRef: string;
  amount: number;
  tokenAmount: number;
  status: string;
}

function parseNumber(v: unknown, decimals?: number): number {
  if (v === null || v === undefined) return 0;
  let n = typeof v === 'number' ? v : Number(String(v).replace(/[,\s]/g, ''));
  if (!Number.isFinite(n)) return 0;
  if (typeof decimals === 'number') {
    return Number(n.toFixed(decimals));
  }
  return n;
}

export async function parseFlatShopXlsx(ab: ArrayBuffer): Promise<{ rows: FlatShopRow[]; errors: string[] }> {
  try {
    const data = new Uint8Array(ab);
    const wb = XLSX.read(data, { type: 'array' });
    if (!wb.SheetNames || wb.SheetNames.length === 0) {
      return { rows: [], errors: ['No sheets found in workbook'] };
    }

    // Pick first matching or fallback to first sheet
    const targetSheetName =
      wb.SheetNames.find((name) => /flat|shop|inventory|unit|santora/i.test(name)) ||
      wb.SheetNames[0];

    const sheet = wb.Sheets[targetSheetName];
    if (!sheet) {
      return { rows: [], errors: ['Target sheet is empty'] };
    }

    // Parse as 2D array of cells so we can normalize header names flexibly
    const rawGrid: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
    if (!rawGrid || rawGrid.length < 2) {
      return { rows: [], errors: ['No data rows found in spreadsheet'] };
    }

    // Find the header row (sometimes header is at row 0, sometimes row 1)
    let headerRowIdx = 0;
    for (let r = 0; r < Math.min(5, rawGrid.length); r++) {
      const rowStr = rawGrid[r].map((c) => String(c || '').toLowerCase()).join(' ');
      if (rowStr.includes('flat') || rowStr.includes('unit') || rowStr.includes('block') || rowStr.includes('sr.no')) {
        headerRowIdx = r;
        break;
      }
    }

    const header = rawGrid[headerRowIdx].map((h: any) =>
      String(h || '').toLowerCase().replace(/[^a-z0-9]/g, '')
    );

    const ci = (...names: string[]) => {
      for (const name of names) {
        const idx = header.indexOf(name);
        if (idx !== -1) return idx;
      }
      return -1;
    };

    const get = (row: any[], idx: number): string => (idx >= 0 && row[idx] !== undefined ? String(row[idx]).trim() : '');

    const rows: FlatShopRow[] = [];
    const errors: string[] = [];

    for (let i = headerRowIdx + 1; i < rawGrid.length; i++) {
      const row = rawGrid[i];
      if (!row || row.length === 0) continue;

      const flatNo = get(row, ci('flatno', 'unitno', 'unit', 'flat'));
      const detail = get(row, ci('floordetail', 'detail'));
      const floor = get(row, ci('floordetail', 'floor'));
      const block = get(row, ci('block'));
      const projectName = get(row, ci('projectname', 'project'));
      const saleAmt = get(row, ci('saledeedamount', 'saleamount', 'amount', 'price'));
      const plotArea = get(row, ci('propplotareainsqmt', 'plotareasqmt', 'plotarea'));

      if (!flatNo && !detail && !saleAmt && !plotArea) {
        continue;
      }

      const isShop = /shop/i.test(detail) || /shop/i.test(flatNo);

      rows.push({
        srNo: get(row, ci('srno', 'sno')) || String(rows.length + 1),
        projectName: projectName || 'Santora',
        block: block || (flatNo ? flatNo.charAt(0) : ''),
        floor: floor || 'Ground Floor',
        detail: detail || `${floor || ''} - ${flatNo}`,
        flatNo: flatNo || detail,
        plotAreaSqmt: parseNumber(plotArea, 2),
        builtUpAreaSqmt: parseNumber(get(row, ci('unitbuiltupareainsqmt', 'builtupareasqmt', 'builtuparea')), 2),
        reraCarpetAreaSqmt: parseNumber(get(row, ci('reracarpetareainsqmt', 'reracarpetarea', 'carpetarea')), 2),
        washBalconyAreaSqmt: parseNumber(get(row, ci('washbalconyareainsqmt', 'washbalconyarea')), 2),
        openTerraceSqmt: parseNumber(get(row, ci('openterraceinsqmt', 'openterracesqmt')), 2),
        saleDeedAmount: parseNumber(saleAmt),
        east: get(row, ci('east')),
        west: get(row, ci('west')),
        north: get(row, ci('north')),
        south: get(row, ci('south')),
        isShop,
      });
    }

    if (rows.length === 0) {
      return { rows: [], errors: ['No valid unit rows could be parsed from sheet'] };
    }

    return { rows, errors };
  } catch (err: any) {
    return { rows: [], errors: [err.message || 'Failed to parse Excel file'] };
  }
}

export async function parseBookingsXlsx(ab: ArrayBuffer): Promise<{ rows: BookingRow[]; errors: string[] }> {
  try {
    const data = new Uint8Array(ab);
    const wb = XLSX.read(data, { type: 'array' });
    const targetSheetName =
      wb.SheetNames.find((name) => /booking|sales|buyer/i.test(name)) ||
      wb.SheetNames[0];

    const sheet = wb.Sheets[targetSheetName];
    if (!sheet) return { rows: [], errors: ['No sheet found'] };

    const rawGrid: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
    if (!rawGrid || rawGrid.length < 2) return { rows: [], errors: ['No data rows found'] };

    const header = rawGrid[0].map((h: any) =>
      String(h || '').toLowerCase().replace(/[^a-z0-9]/g, '')
    );

    const ci = (...names: string[]) => {
      for (const name of names) {
        const idx = header.indexOf(name);
        if (idx !== -1) return idx;
      }
      return -1;
    };

    const get = (row: any[], idx: number): string => (idx >= 0 && row[idx] !== undefined ? String(row[idx]).trim() : '');

    const rows: BookingRow[] = [];
    for (let i = 1; i < rawGrid.length; i++) {
      const row = rawGrid[i];
      const buyerName = get(row, ci('buyername', 'name', 'buyer', 'customer'));
      const buyerPhone = get(row, ci('buyerphone', 'phone', 'mobile', 'contact'));
      const unitRef = get(row, ci('unitref', 'unit', 'flatno', 'flat', 'shop'));
      const amount = parseNumber(get(row, ci('amount', 'price', 'totalamount', 'total')));
      const tokenAmount = parseNumber(get(row, ci('tokenamount', 'token', 'advance')));
      const status = get(row, ci('status')) || 'booked';

      if (!buyerName && !unitRef && !amount) continue;

      rows.push({
        buyerName: buyerName || 'Unnamed Buyer',
        buyerPhone,
        unitRef: unitRef || 'TBD',
        amount,
        tokenAmount,
        status,
      });
    }

    return { rows, errors: [] };
  } catch (err: any) {
    return { rows: [], errors: [err.message || 'Failed to parse Bookings Excel file'] };
  }
}

function safeSheetName(title: string, used: Set<string>): string {
  const cleaned = title.replace(/[\\/?*[\]:]/g, ' ').trim() || 'Sheet';
  let base = cleaned.slice(0, 31);
  let candidate = base;
  let counter = 2;
  while (used.has(candidate.toLowerCase())) {
    const suffix = ` ${counter}`;
    candidate = base.slice(0, 31 - suffix.length) + suffix;
    counter += 1;
  }
  used.add(candidate.toLowerCase());
  return candidate;
}

async function saveWorkbook(wb: XLSX.WorkBook, fileName: string): Promise<void> {
  const cleanName = (fileName || `Report_${Date.now()}`).replace(/[^a-zA-Z0-9.\-_]/g, '_');
  const fullName = cleanName.toLowerCase().endsWith('.xlsx') ? cleanName : `${cleanName}.xlsx`;

  if (Platform.OS === 'web') {
    const ab = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([ab], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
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
  const b64 = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' });
  const targetUri = `${FileSystem.cacheDirectory}${fullName}`;
  await FileSystem.writeAsStringAsync(targetUri, b64, {
    encoding: FileSystem.EncodingType.Base64,
  });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(targetUri, {
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      UTI: 'com.microsoft.excel.xlsx',
    });
  }
}

export async function exportReportToExcel(
  report: MonthlyReport,
  fromDateStr: string,
  toDateStr: string,
): Promise<void> {
  const wb = XLSX.utils.book_new();
  const used = new Set<string>();

  const summaryRows: (string | number)[][] = [
    ['Project', report.site],
    ['Period', `${fromDateStr} to ${toDateStr}`],
    [],
    ['Metric', 'Value'],
    ...report.metrics.map(([k, v]) => [k, v]),
  ];
  const summaryWs = XLSX.utils.aoa_to_sheet(summaryRows);
  XLSX.utils.book_append_sheet(wb, summaryWs, safeSheetName('Summary', used));

  for (const s of report.sections) {
    const sheetData: (string | number)[][] = [
      s.columns,
      ...(s.rows.length ? s.rows : [['No records in this date range.']]),
    ];
    const ws = XLSX.utils.aoa_to_sheet(sheetData);
    XLSX.utils.book_append_sheet(wb, ws, safeSheetName(s.title, used));
  }

  await saveWorkbook(wb, `Report_${report.site}_${fromDateStr}_to_${toDateStr}`);
}

export async function exportSectionToExcel(
  siteName: string,
  section: MonthlyReport['sections'][number],
  fromDateStr: string,
  toDateStr: string,
): Promise<void> {
  const wb = XLSX.utils.book_new();
  const used = new Set<string>();
  const sheetData: (string | number)[][] = [
    [`${siteName} - ${section.title}`],
    [`Period: ${fromDateStr} to ${toDateStr}`],
    [],
    section.columns,
    ...(section.rows.length ? section.rows : [['No records in this date range.']]),
  ];
  const ws = XLSX.utils.aoa_to_sheet(sheetData);
  XLSX.utils.book_append_sheet(wb, ws, safeSheetName(section.title, used));
  await saveWorkbook(wb, `Report_${siteName}_${section.title}_${fromDateStr}_to_${toDateStr}`);
}
