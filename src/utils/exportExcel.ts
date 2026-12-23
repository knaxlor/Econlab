import ExcelJS from 'exceljs';
import type {
  AdAsParams,
  ConsumerParams,
  CustomStudioState,
  ForexParams,
  IsLmParams,
  Language,
  ModelId,
  MonopolyParams,
  PhillipsParams,
  PpfParams,
  ShortRunCostParams,
  SupplyDemandParams,
  TimeSeriesState,
} from '../types/econ';
import { computeSupplyDemand } from '../math/supplyDemand';
import { computeMonopoly } from '../math/monopoly';
import { computeIsLm, IS_LM_CONSTANTS } from '../math/isLm';
import { AD_AS_CONSTANTS, computeAdAs } from '../math/adAs';
import { computePpf, ppfYAtX } from '../math/ppf';
import { computeConsumer, indifferenceY } from '../math/consumer';
import {
  computeShortRunCosts,
  COST_CC,
  costAFC,
  costATC,
  costAVC,
  costMC,
} from '../math/shortRunCosts';
import { computePhillips } from '../math/phillips';
import { computeForex, FOREX_CONSTANTS } from '../math/forex';
import { triggerBlobDownload } from './exportGraph';
import {
  injectNativeScatterChart,
  type NativeScatterChartConfig,
} from './ooxmlChartInjector';

export interface ExportExcelOptions {
  model: ModelId;
  lang: Language;
  sdParams: SupplyDemandParams;
  monoParams: MonopolyParams;
  isLmParams: IsLmParams;
  adAsParams: AdAsParams;
  ppfParams: PpfParams;
  consumerParams: ConsumerParams;
  costParams: ShortRunCostParams;
  phillipsParams: PhillipsParams;
  forexParams: ForexParams;
  timeSeriesState: TimeSeriesState;
  customStudioState: CustomStudioState;
}

const COLORS = {
  navy: 'FF1E3A8A',
  slateHeader: 'FF334155',
  sectionBg: 'FFEFF6FF',
  sectionText: 'FF1E40AF',
  inputBg: 'FFDBEAFE',
  inputText: 'FF1E3A8A',
  zebraBg: 'FFF9FAFB',
  border: 'FFCBD5E1',
  white: 'FFFFFFFF',
};

function styleTitleBanner(
  ws: ExcelJS.Worksheet,
  title: string,
  subtitle: string,
  lastCol: string
) {
  ws.mergeCells(`A1:${lastCol}1`);
  const c1 = ws.getCell('A1');
  c1.value = title;
  c1.font = { name: 'Calibri', size: 15, bold: true, color: { argb: COLORS.white } };
  c1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.navy } };
  c1.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  ws.getRow(1).height = 30;

  ws.mergeCells(`A2:${lastCol}2`);
  const c2 = ws.getCell('A2');
  c2.value = subtitle;
  c2.font = { name: 'Calibri', size: 10.5, italic: true, color: { argb: 'FF334155' } };
  c2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.sectionBg } };
  c2.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  ws.getRow(2).height = 21;
}

function styleSectionRow(ws: ExcelJS.Worksheet, rowIdx: number, title: string, lastCol: string) {
  ws.mergeCells(`A${rowIdx}:${lastCol}${rowIdx}`);
  const cell = ws.getCell(`A${rowIdx}`);
  cell.value = title;
  cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: COLORS.sectionText } };
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.sectionBg } };
  cell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  ws.getRow(rowIdx).height = 22;
}

function styleTableHeader(ws: ExcelJS.Worksheet, rowIdx: number, headers: string[]) {
  const row = ws.getRow(rowIdx);
  headers.forEach((h, idx) => {
    const cell = row.getCell(idx + 1);
    cell.value = h;
    cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: COLORS.white } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.slateHeader } };
    cell.alignment = { vertical: 'middle', horizontal: idx >= 2 ? 'right' : 'left' };
    cell.border = {
      top: { style: 'thin', color: { argb: COLORS.border } },
      bottom: { style: 'thin', color: { argb: COLORS.border } },
      left: { style: 'thin', color: { argb: COLORS.border } },
      right: { style: 'thin', color: { argb: COLORS.border } },
    };
  });
  row.height = 21;
}

function applyRowBorders(row: ExcelJS.Row, colCount: number) {
  for (let i = 1; i <= colCount; i++) {
    row.getCell(i).border = {
      top: { style: 'thin', color: { argb: COLORS.border } },
      bottom: { style: 'thin', color: { argb: COLORS.border } },
      left: { style: 'thin', color: { argb: COLORS.border } },
      right: { style: 'thin', color: { argb: COLORS.border } },
    };
  }
}

/**
 * Generates the complete .xlsx Uint8Array with live formulas AND injected native OOXML scatter chart.
 * Exported separately so it can also be unit-verified cleanly in Node.
 */
export async function buildNativeExcelBuffer(opts: ExportExcelOptions): Promise<Uint8Array> {
  const {
    model,
    lang,
    sdParams,
    monoParams,
    isLmParams,
    adAsParams,
    ppfParams,
    consumerParams,
    costParams,
    phillipsParams,
    forexParams,
    timeSeriesState,
    customStudioState,
  } = opts;

  const wb = new ExcelJS.Workbook();
  wb.creator = 'EconLab';
  wb.created = new Date();
  wb.calcProperties.fullCalcOnLoad = true;

  const isTr = lang === 'tr';
  const liveSubtitle = isTr
    ? 'Mavi hücrelerdeki parametreleri değiştirin — hem formüller hem de sağdaki yerel Excel grafiği anında güncellenir!'
    : 'Edit any blue parameter cell — both the formulas and the live native Excel chart update automatically!';

  let chartConfig!: NativeScatterChartConfig;

  if (model === 'supply-demand') {
    const sheetName = isTr ? 'ArzTalep' : 'SupplyDemand';
    const ws = wb.addWorksheet(sheetName);
    ws.columns = [{ width: 30 }, { width: 14 }, { width: 15 }, { width: 28 }, { width: 4 }];
    const r = computeSupplyDemand(sdParams);
    const qTax = Math.max(0, (sdParams.a - sdParams.c - r.effTax) / (sdParams.b + sdParams.d));
    const pTaxB = qTax > 0 ? Math.max(0, sdParams.a - sdParams.b * qTax) : Math.max(0, sdParams.a);

    styleTitleBanner(ws, isTr ? 'EconLab — Arz-Talep & Piyasa Müdahaleleri' : 'EconLab — Supply & Demand Lab', liveSubtitle, 'D');
    styleSectionRow(ws, 4, isTr ? '1. Model Parametreleri (Düzenlenebilir)' : '1. Model Parameters (Editable)', 'D');
    styleTableHeader(ws, 5, [isTr ? 'Parametre' : 'Parameter', isTr ? 'Sembol' : 'Symbol', isTr ? 'Değer' : 'Value', isTr ? 'Not' : 'Note']);

    const pRows: Array<[string, string, number, string, string]> = [
      [isTr ? 'Talep Keseni' : 'Demand Intercept', 'a', sdParams.a, 'P = a - bQ', '0.00'],
      [isTr ? 'Talep Eğimi' : 'Demand Slope', 'b', sdParams.b, 'P = a - bQ', '0.00'],
      [isTr ? 'Arz Keseni' : 'Supply Intercept', 'c', sdParams.c, 'P = c + dQ', '0.00'],
      [isTr ? 'Arz Eğimi' : 'Supply Slope', 'd', sdParams.d, 'P = c + dQ', '0.00'],
      [isTr ? 'Birim Vergi' : 'Per-Unit Tax', 't', r.effTax, 'S + t', '0.00'],
      [isTr ? 'Tavan Fiyat Aktif (1/0)' : 'Ceiling On (1/0)', 'Ceil_On', sdParams.ceilingEnabled ? 1 : 0, '1=Aktif', '0'],
      [isTr ? 'Tavan Fiyat' : 'Price Ceiling', 'Pc', sdParams.priceCeiling, 'P <= Pc', '0.00'],
      [isTr ? 'Taban Fiyat Aktif (1/0)' : 'Floor On (1/0)', 'Floor_On', !sdParams.ceilingEnabled && sdParams.floorEnabled ? 1 : 0, '1=Aktif', '0'],
      [isTr ? 'Taban Fiyat' : 'Price Floor', 'Pf', sdParams.priceFloor, 'P >= Pf', '0.00'],
    ];

    pRows.forEach(([name, sym, val, note, fmt], i) => {
      const row = ws.getRow(6 + i);
      row.values = [name, sym, val, note];
      row.getCell(2).alignment = { horizontal: 'center' };
      row.getCell(3).numFmt = fmt;
      row.getCell(3).font = { bold: true, color: { argb: COLORS.inputText } };
      row.getCell(3).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.inputBg } };
      applyRowBorders(row, 4);
    });

    styleSectionRow(ws, 16, isTr ? '2. Denge & Refah Sonuçları (Canlı Formüller)' : '2. Equilibrium & Welfare (Live Formulas)', 'D');
    styleTableHeader(ws, 17, [isTr ? 'Gösterge' : 'Metric', isTr ? 'Sembol' : 'Symbol', isTr ? 'Değer' : 'Value', isTr ? 'Formül' : 'Formula']);

    const fRows: Array<[string, string, string, number, string]> = [
      [isTr ? 'Serbest Denge Miktarı' : 'Free Quantity', 'Q_free', 'MAX(0,(C6-C8)/(C7+C9))', r.qFree, '(a-c)/(b+d)'],
      [isTr ? 'Serbest Denge Fiyatı' : 'Free Price', 'P_free', 'IF(C18>0,C8+C9*C18,MAX(0,C6))', r.pFree, 'c+d*Q_free'],
      [isTr ? 'Vergili Denge Miktarı' : 'Tax Qty', 'Q_tax', 'MAX(0,(C6-C8-C10)/(C7+C9))', qTax, '(a-c-t)/(b+d)'],
      [isTr ? 'Vergili Alıcı Fiyatı' : 'Tax Buyer Price', 'P_tax_b', 'IF(C20>0,MAX(0,C6-C7*C20),MAX(0,C6))', pTaxB, 'a-b*Q_tax'],
      [isTr ? 'Alıcı Fiyatı' : 'Buyer Price', 'Pb', 'IF(AND(C11=1,C12<C21),MAX(0,C12),IF(AND(C13=1,C14>C21),MAX(0,C14),C21))', r.pBuyer, 'P_buyer'],
      [isTr ? 'Satıcı Net Fiyatı' : 'Seller Net Price', 'Ps', 'MAX(0,C22-C10)', r.pSeller, 'Pb - t'],
      [isTr ? 'Gerçekleşen Miktar' : 'Actual Quantity', 'Q*', 'IF(OR(AND(C11=1,C12<C21),AND(C13=1,C14>C21)),MIN(MAX(0,(C6-C22)/C7),MAX(0,(C23-C8)/C9)),C20)', r.qActual, 'min(Qd,Qs)'],
      [isTr ? 'Talep Değeri Pd(Q*)' : 'Demand at Q*', 'Pd(Q*)', 'MAX(0,C6-C7*C24)', r.pDemandAtQ, 'a-b*Q*'],
      [isTr ? 'Arz Maliyeti Ps(Q*)' : 'Supply at Q*', 'Ps(Q*)', 'MAX(0,C8+C9*C24)', r.pSupplyAtQ, 'c+d*Q*'],
      [isTr ? 'Tüketici Rantı' : 'Consumer Surplus', 'CS', 'IF(C24>0,MAX(0,0.5*((C6-C22)+(C25-C22))*C24),0)', r.cs, 'Trapezoid/Triangle'],
      [isTr ? 'Üretici Rantı' : 'Producer Surplus', 'PS', 'IF(C24>0,MAX(0,0.5*((C23-C8)+(C23-C26))*C24),0)', r.ps, 'Trapezoid/Triangle'],
      [isTr ? 'Vergi Geliri' : 'Tax Revenue', 'TR', 'MAX(0,C10*C24)', r.taxRevenue, 't * Q*'],
      [isTr ? 'Dara Kaybı' : 'Deadweight Loss', 'DWL', 'MAX(0,0.5*MAX(0,C25-C26)*MAX(0,C18-C24))', r.dwl, '0.5*(Pd-Ps)*ΔQ'],
      [isTr ? 'Toplam Refah' : 'Total Surplus', 'TS', 'C27+C28+C29', r.totalSurplus, 'CS+PS+TR'],
    ];

    fRows.forEach(([name, sym, formula, result, note], i) => {
      const row = ws.getRow(18 + i);
      row.getCell(1).value = name;
      row.getCell(2).value = sym;
      row.getCell(2).alignment = { horizontal: 'center' };
      row.getCell(3).value = { formula, result };
      row.getCell(3).numFmt = '#,##0.00';
      row.getCell(3).font = { bold: i >= 9 };
      row.getCell(4).value = note;
      applyRowBorders(row, 4);
    });

    // 21-row Coordinate Table (Rows 35..55, Q = 0..100 step 5)
    styleSectionRow(ws, 33, isTr ? '3. Grafik Koordinat Tablosu (21 Satır)' : '3. Chart Coordinate Table (21 Rows)', 'D');
    styleTableHeader(ws, 34, ['Q', isTr ? 'Talep (D)' : 'Demand (D)', isTr ? 'Arz (S)' : 'Supply (S)', isTr ? 'Vergili Arz (S+t)' : 'Supply + Tax (S+t)']);

    const qVals: number[] = [];
    const dVals: Array<number | null> = [];
    const sVals: number[] = [];
    const stVals: number[] = [];

    for (let i = 0; i < 21; i++) {
      const qVal = i * 5;
      const rowIdx = 35 + i;
      const row = ws.getRow(rowIdx);
      const pdRaw = sdParams.a - sdParams.b * qVal;
      const pd = pdRaw >= 0 ? pdRaw : null;
      const ps = sdParams.c + sdParams.d * qVal;
      const pst = sdParams.c + r.effTax + sdParams.d * qVal;

      qVals.push(qVal);
      dVals.push(pd);
      sVals.push(ps);
      stVals.push(pst);

      row.getCell(1).value = qVal;
      row.getCell(2).value = { formula: `IF($C$6-$C$7*A${rowIdx}<0,NA(),$C$6-$C$7*A${rowIdx})`, result: pd ?? undefined };
      row.getCell(3).value = { formula: `$C$8+$C$9*A${rowIdx}`, result: ps };
      row.getCell(4).value = { formula: `$C$8+$C$10+$C$9*A${rowIdx}`, result: pst };
      for (let c = 2; c <= 4; c++) row.getCell(c).numFmt = '0.00';
      applyRowBorders(row, 4);
    }

    const qSheet = `'${sheetName}'`;
    chartConfig = {
      title: isTr ? 'Arz-Talep Piyasa Dengesi (Canlı Grafik)' : 'Supply & Demand Equilibrium (Live Chart)',
      xAxisTitle: isTr ? 'Miktar (Q)' : 'Quantity (Q)',
      yAxisTitle: isTr ? 'Fiyat (P)' : 'Price (P)',
      xMax: 100,
      yMax: 150,
      anchor: { fromCol: 5, fromRow: 3, toCol: 15, toRow: 28 },
      series: [
        {
          name: isTr ? 'Talep (D)' : 'Demand (D)',
          nameFormula: `${qSheet}!$B$34`,
          xFormula: `${qSheet}!$A$35:$A$55`,
          yFormula: `${qSheet}!$B$35:$B$55`,
          xValues: qVals,
          yValues: dVals,
          colorHex: '1D4ED8',
          lineStyle: 'solid',
        },
        {
          name: isTr ? 'Arz (S)' : 'Supply (S)',
          nameFormula: `${qSheet}!$C$34`,
          xFormula: `${qSheet}!$A$35:$A$55`,
          yFormula: `${qSheet}!$C$35:$C$55`,
          xValues: qVals,
          yValues: sVals,
          colorHex: 'DC2626',
          lineStyle: r.effTax > 0 ? 'dash' : 'solid',
        },
        ...(r.effTax > 0
          ? [
              {
                name: 'S + t',
                nameFormula: `${qSheet}!$D$34`,
                xFormula: `${qSheet}!$A$35:$A$55`,
                yFormula: `${qSheet}!$D$35:$D$55`,
                xValues: qVals,
                yValues: stVals,
                colorHex: '7C3AED',
                lineStyle: 'solid' as const,
              },
            ]
          : []),
        {
          name: isTr ? 'Denge (E*)' : 'Equilibrium (E*)',
          xFormula: `${qSheet}!$C$24`,
          yFormula: `${qSheet}!$C$22`,
          xValues: [r.qActual],
          yValues: [r.pBuyer],
          colorHex: '0F172A',
          lineStyle: 'none',
          marker: true,
        },
      ],
    };
  } else if (model === 'monopoly') {
    const sheetName = isTr ? 'Tekel' : 'Monopoly';
    const ws = wb.addWorksheet(sheetName);
    ws.columns = [{ width: 30 }, { width: 13 }, { width: 15 }, { width: 15 }, { width: 15 }, { width: 4 }];
    const r = computeMonopoly(monoParams);

    styleTitleBanner(ws, isTr ? 'EconLab — Tekel vs. Tam Rekabet' : 'EconLab — Monopoly vs. Perfect Competition', liveSubtitle, 'E');
    styleSectionRow(ws, 4, isTr ? '1. Model Parametreleri' : '1. Model Parameters', 'E');
    styleTableHeader(ws, 5, [isTr ? 'Parametre' : 'Parameter', isTr ? 'Sembol' : 'Symbol', isTr ? 'Değer' : 'Value', isTr ? 'Not' : 'Note', '']);

    const pRows: Array<[string, string, number, string]> = [
      [isTr ? 'Talep Keseni' : 'Demand Intercept', 'a', monoParams.a, 'P = a - bQ'],
      [isTr ? 'Talep Eğimi' : 'Demand Slope', 'b', monoParams.b, 'MR = a - 2bQ'],
      [isTr ? 'Sabit Maliyet' : 'Fixed Cost', 'F', monoParams.F, 'TC = F+cQ+0.5dQ²'],
      [isTr ? 'MC Keseni' : 'MC Intercept', 'c', monoParams.c, 'MC = c + dQ'],
      [isTr ? 'MC Eğimi' : 'MC Slope', 'd', monoParams.d, 'MC = c + dQ'],
    ];

    pRows.forEach(([name, sym, val, note], i) => {
      const row = ws.getRow(6 + i);
      row.values = [name, sym, val, note, ''];
      row.getCell(2).alignment = { horizontal: 'center' };
      row.getCell(3).numFmt = '0.00';
      row.getCell(3).font = { bold: true, color: { argb: COLORS.inputText } };
      row.getCell(3).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.inputBg } };
      applyRowBorders(row, 5);
    });

    styleSectionRow(ws, 12, isTr ? '2. Denge & Refah (Canlı Formüller)' : '2. Equilibrium & Welfare (Live Formulas)', 'E');
    styleTableHeader(ws, 13, [isTr ? 'Gösterge' : 'Metric', isTr ? 'Sembol' : 'Symbol', isTr ? 'Değer' : 'Value', isTr ? 'Formül' : 'Formula', '']);

    const fRows: Array<[string, string, string, number, string, string?]> = [
      [isTr ? 'Tekel Miktarı' : 'Monopoly Qty', 'Qm', 'MAX(0,(C6-C9)/(2*C7+C10))', r.qMonopoly, '(a-c)/(2b+d)'],
      [isTr ? 'Tekel Fiyatı' : 'Monopoly Price', 'Pm', 'MAX(0,C6-C7*C14)', r.pMonopoly, 'a - b*Qm'],
      [isTr ? 'MC(Qm)' : 'MC at Qm', 'MCm', 'C9+C10*C14', r.mcAtQm, 'c + d*Qm'],
      [isTr ? 'ATC(Qm)' : 'ATC at Qm', 'ATCm', 'IF(C14>0,C8/C14+C9+0.5*C10*C14,0)', r.atcAtQm, 'F/Qm+c+0.5dQm'],
      [isTr ? 'Tekel Kârı / Zararı' : 'Monopoly Profit', 'Π', '(C15-C17)*C14', r.profit, '(Pm-ATC)*Qm'],
      [isTr ? 'Tam Rekabet Miktarı' : 'Competitive Qty', 'Qc', 'MAX(0,(C6-C9)/(C7+C10))', r.qCompetitive, '(a-c)/(b+d)'],
      [isTr ? 'Tam Rekabet Fiyatı' : 'Competitive Price', 'Pc', 'MAX(0,C9+C10*C19)', r.pCompetitive, 'c + d*Qc'],
      [isTr ? 'Tüketici Rantı' : 'Consumer Surplus', 'CS', '0.5*MAX(0,C6-C15)*C14', r.csMonopoly, '0.5*(a-Pm)*Qm'],
      [isTr ? 'Dara Kaybı' : 'Deadweight Loss', 'DWL', '0.5*MAX(0,C15-C16)*MAX(0,C19-C14)', r.dwl, '0.5*(Pm-MC)*(Qc-Qm)'],
      [isTr ? 'Lerner Endeksi' : 'Lerner Index', 'L', 'IF(C15>0,(C15-C16)/C15,0)', r.lernerIndex, '(Pm-MC)/Pm', '0.0%'],
    ];

    fRows.forEach(([name, sym, formula, result, note, numFmt], i) => {
      const row = ws.getRow(14 + i);
      row.getCell(1).value = name;
      row.getCell(2).value = sym;
      row.getCell(2).alignment = { horizontal: 'center' };
      row.getCell(3).value = { formula, result };
      row.getCell(3).numFmt = numFmt ?? '#,##0.00';
      row.getCell(3).font = { bold: i === 4 || i === 8 };
      row.getCell(4).value = note;
      applyRowBorders(row, 5);
    });

    // 22 rows: Q = 4..88 step 4 (Rows 27..48)
    styleSectionRow(ws, 25, isTr ? '3. Grafik Koordinat Tablosu (22 Satır)' : '3. Curve Coordinates (22 Rows)', 'E');
    styleTableHeader(ws, 26, ['Q', 'D (P)', 'MR', 'MC', 'ATC']);

    const qVals: number[] = [];
    const dVals: Array<number | null> = [];
    const mrVals: Array<number | null> = [];
    const mcVals: number[] = [];
    const atcVals: Array<number | null> = [];

    for (let i = 0; i < 22; i++) {
      const q = 4 + i * 4;
      const rowIdx = 27 + i;
      const row = ws.getRow(rowIdx);
      const dV = monoParams.a - monoParams.b * q;
      const mrV = monoParams.a - 2 * monoParams.b * q;
      const mcV = monoParams.c + monoParams.d * q;
      const atcV = monoParams.F / q + monoParams.c + 0.5 * monoParams.d * q;

      qVals.push(q);
      dVals.push(dV >= 0 ? dV : null);
      mrVals.push(mrV >= 0 ? mrV : null);
      mcVals.push(mcV);
      atcVals.push(atcV <= 160 ? atcV : null);

      row.getCell(1).value = q;
      row.getCell(2).value = { formula: `IF($C$6-$C$7*A${rowIdx}<0,NA(),$C$6-$C$7*A${rowIdx})`, result: dV >= 0 ? dV : undefined };
      row.getCell(3).value = { formula: `IF($C$6-2*$C$7*A${rowIdx}<0,NA(),$C$6-2*$C$7*A${rowIdx})`, result: mrV >= 0 ? mrV : undefined };
      row.getCell(4).value = { formula: `$C$9+$C$10*A${rowIdx}`, result: mcV };
      row.getCell(5).value = { formula: `IF($C$8/A${rowIdx}+$C$9+0.5*$C$10*A${rowIdx}>160,NA(),$C$8/A${rowIdx}+$C$9+0.5*$C$10*A${rowIdx})`, result: atcV <= 160 ? atcV : undefined };
      for (let c = 2; c <= 5; c++) row.getCell(c).numFmt = '0.00';
      applyRowBorders(row, 5);
    }

    const qSheet = `'${sheetName}'`;
    chartConfig = {
      title: isTr ? 'Tekel vs. Tam Rekabet (Canlı Grafik)' : 'Monopoly vs. Perfect Competition (Live Chart)',
      xAxisTitle: isTr ? 'Miktar (Q)' : 'Quantity (Q)',
      yAxisTitle: isTr ? 'Fiyat / Maliyet (P)' : 'Price / Cost (P)',
      xMax: 100,
      yMax: 160,
      anchor: { fromCol: 6, fromRow: 3, toCol: 16, toRow: 28 },
      series: [
        { name: 'D', nameFormula: `${qSheet}!$B$26`, xFormula: `${qSheet}!$A$27:$A$48`, yFormula: `${qSheet}!$B$27:$B$48`, xValues: qVals, yValues: dVals, colorHex: '1D4ED8' },
        { name: 'MR', nameFormula: `${qSheet}!$C$26`, xFormula: `${qSheet}!$A$27:$A$48`, yFormula: `${qSheet}!$C$27:$C$48`, xValues: qVals, yValues: mrVals, colorHex: '7C3AED', lineStyle: 'dash' },
        { name: 'MC', nameFormula: `${qSheet}!$D$26`, xFormula: `${qSheet}!$A$27:$A$48`, yFormula: `${qSheet}!$D$27:$D$48`, xValues: qVals, yValues: mcVals, colorHex: 'DC2626' },
        { name: 'ATC', nameFormula: `${qSheet}!$E$26`, xFormula: `${qSheet}!$A$27:$A$48`, yFormula: `${qSheet}!$E$27:$E$48`, xValues: qVals, yValues: atcVals, colorHex: '0D9488', smooth: true },
        { name: 'Em (Pm)', xFormula: `${qSheet}!$C$14`, yFormula: `${qSheet}!$C$15`, xValues: [r.qMonopoly], yValues: [r.pMonopoly], colorHex: '1D4ED8', lineStyle: 'none', marker: true },
      ],
    };
  } else if (model === 'is-lm') {
    const sheetName = 'ISLM';
    const ws = wb.addWorksheet(sheetName);
    ws.columns = [{ width: 30 }, { width: 13 }, { width: 15 }, { width: 26 }, { width: 4 }];
    const r = computeIsLm(isLmParams);
    const { C0, I0, bI, km, hm } = IS_LM_CONSTANTS;
    const rawY = (hm * r.A + bI * isLmParams.MP) / (hm * (1 - isLmParams.mpc) + bI * km);

    styleTitleBanner(ws, isTr ? 'EconLab — IS-LM Makroekonomik Denge' : 'EconLab — IS-LM Macroeconomic Model', liveSubtitle, 'D');
    styleSectionRow(ws, 4, isTr ? '1. Politika ve Yapısal Parametreler' : '1. Policy & Structural Parameters', 'D');
    styleTableHeader(ws, 5, [isTr ? 'Parametre' : 'Parameter', isTr ? 'Sembol' : 'Symbol', isTr ? 'Değer' : 'Value', isTr ? 'Not' : 'Note']);

    const pRows: Array<[string, string, number, string]> = [
      [isTr ? 'Kamu Harcamaları' : 'Gov. Spending', 'G', isLmParams.G, 'Maliye'],
      [isTr ? 'Vergiler' : 'Taxes', 'T', isLmParams.T, 'Maliye'],
      [isTr ? 'Reel Para Arzı' : 'Real Money Supply', 'M/P', isLmParams.MP, 'Para'],
      [isTr ? 'Marjinal Tüketim Eğilimi' : 'MPC', 'mpc', isLmParams.mpc, '0<mpc<1'],
      [isTr ? 'Otonom Tüketim' : 'Autonomous C0', 'C0', C0, 'Sabit'],
      [isTr ? 'Otonom Yatırım' : 'Autonomous I0', 'I0', I0, 'Sabit'],
      [isTr ? 'Yatırım Duyarlılığı' : 'Investment bI', 'bI', bI, 'Sabit'],
      [isTr ? 'Para Talebi k' : 'Money Demand k', 'km', km, 'Sabit'],
      [isTr ? 'Para Talebi h' : 'Money Demand h', 'hm', hm, 'Sabit'],
      [isTr ? 'Başlangıç Faizi r0' : 'Baseline r0', 'r0', 5.0, 'Dışlama'],
    ];
    pRows.forEach(([name, sym, val, note], i) => {
      const row = ws.getRow(6 + i);
      row.values = [name, sym, val, note];
      row.getCell(2).alignment = { horizontal: 'center' };
      row.getCell(3).numFmt = '0.00';
      if (i < 4) {
        row.getCell(3).font = { bold: true, color: { argb: COLORS.inputText } };
        row.getCell(3).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.inputBg } };
      }
      applyRowBorders(row, 4);
    });

    styleSectionRow(ws, 17, isTr ? '2. Denge & Dışlama Etkisi (Canlı Formüller)' : '2. Equilibrium & Crowding Out', 'D');
    styleTableHeader(ws, 18, [isTr ? 'Gösterge' : 'Metric', isTr ? 'Sembol' : 'Symbol', isTr ? 'Değer' : 'Value', isTr ? 'Not' : 'Note']);

    const fRows: Array<[string, string, string, number, string]> = [
      [isTr ? 'Otonom Harcama' : 'Autonomous Spending', 'A', 'C10+C11+C6-C9*C7', r.A, 'C0+I0+G-mpc*T'],
      [isTr ? 'Ham Denge Hasılası' : 'Raw Output', 'Y_raw', '(C14*C19+C12*C8)/(C14*(1-C9)+C12*C13)', rawY, 'IS=LM'],
      [isTr ? 'Denge Faiz Oranı (%)' : 'Equilibrium r (%)', 'r*', 'MAX(0,(C13*C20-C8)/C14)', r.r, 'ZLB>=0'],
      [isTr ? 'Denge Reel Hasıla' : 'Equilibrium GDP', 'Y*', 'IF((C13*C20-C8)/C14<0,MAX(0,C19/(1-C9)),C20)', r.Y, 'ZLB'],
      [isTr ? 'Tüketim' : 'Consumption', 'C', 'MAX(0,C10+C9*(C22-C7))', r.C, 'C0+mpc*(Y-T)'],
      [isTr ? 'Özel Yatırım' : 'Investment', 'I', 'MAX(0,C11-C12*C21)', r.I, 'I0-bI*r*'],
      [isTr ? 'Sabit r0 Hasılası' : 'Y at Fixed r0', 'Y_no_co', 'MAX(0,(C19-C12*C15)/(1-C9))', r.YNoCrowdingOut, 'No crowding out'],
      [isTr ? 'Dışlama Etkisi' : 'Crowding Out', 'ΔY_co', 'IF(AND(C25>700.5,C21>C15+0.02),MAX(0,C25-C22),0)', r.crowdingOutY, 'Y_no_co - Y*'],
    ];
    fRows.forEach(([name, sym, formula, result, note], i) => {
      const row = ws.getRow(19 + i);
      row.getCell(1).value = name;
      row.getCell(2).value = sym;
      row.getCell(2).alignment = { horizontal: 'center' };
      row.getCell(3).value = { formula, result };
      row.getCell(3).numFmt = '#,##0.00';
      row.getCell(4).value = note;
      applyRowBorders(row, 4);
    });

    // 22 rows: Y = 100..1360 step 60 (Rows 30..51)
    styleSectionRow(ws, 28, isTr ? '3. IS ve LM Koordinat Tablosu (22 Satır)' : '3. IS & LM Coordinates (22 Rows)', 'D');
    styleTableHeader(ws, 29, ['Y', 'r_IS (%)', 'r_LM (%)', '']);

    const yVals: number[] = [];
    const isVals: Array<number | null> = [];
    const lmVals: Array<number | null> = [];
    for (let i = 0; i < 22; i++) {
      const yVal = 100 + i * 60;
      const rowIdx = 30 + i;
      const row = ws.getRow(rowIdx);
      const rIs = (r.A - (1 - isLmParams.mpc) * yVal) / bI;
      const rLm = (km * yVal - isLmParams.MP) / hm;
      yVals.push(yVal);
      isVals.push(rIs >= 0 && rIs <= 14 ? rIs : null);
      lmVals.push(rLm >= 0 && rLm <= 14 ? rLm : null);

      row.getCell(1).value = yVal;
      row.getCell(2).value = { formula: `IF(OR(($C$19-(1-$C$9)*A${rowIdx})/$C$12<0,($C$19-(1-$C$9)*A${rowIdx})/$C$12>14),NA(),($C$19-(1-$C$9)*A${rowIdx})/$C$12)`, result: isVals[i] ?? undefined };
      row.getCell(3).value = { formula: `IF(OR(($C$13*A${rowIdx}-$C$8)/$C$14<0,($C$13*A${rowIdx}-$C$8)/$C$14>14),NA(),($C$13*A${rowIdx}-$C$8)/$C$14)`, result: lmVals[i] ?? undefined };
      row.getCell(2).numFmt = '0.00';
      row.getCell(3).numFmt = '0.00';
      applyRowBorders(row, 4);
    }

    const qSheet = `'${sheetName}'`;
    chartConfig = {
      title: isTr ? 'IS-LM Makroekonomik Denge (Canlı Grafik)' : 'IS-LM Equilibrium (Live Chart)',
      xAxisTitle: isTr ? 'Reel GSYH (Y)' : 'Real GDP (Y)',
      yAxisTitle: isTr ? 'Faiz Oranı (r %)' : 'Interest Rate (r %)',
      xMax: 1400,
      yMax: 14,
      anchor: { fromCol: 5, fromRow: 3, toCol: 15, toRow: 28 },
      series: [
        { name: 'IS', nameFormula: `${qSheet}!$B$29`, xFormula: `${qSheet}!$A$30:$A$51`, yFormula: `${qSheet}!$B$30:$B$51`, xValues: yVals, yValues: isVals, colorHex: '1D4ED8' },
        { name: 'LM', nameFormula: `${qSheet}!$C$29`, xFormula: `${qSheet}!$A$30:$A$51`, yFormula: `${qSheet}!$C$30:$C$51`, xValues: yVals, yValues: lmVals, colorHex: 'B45309' },
        { name: 'E*', xFormula: `${qSheet}!$C$22`, yFormula: `${qSheet}!$C$21`, xValues: [r.Y], yValues: [r.r], colorHex: '0F172A', lineStyle: 'none', marker: true },
      ],
    };
  } else if (model === 'ad-as') {
    const sheetName = 'ADAS';
    const ws = wb.addWorksheet(sheetName);
    ws.columns = [{ width: 28 }, { width: 13 }, { width: 14 }, { width: 14 }, { width: 14 }, { width: 4 }];
    const r = computeAdAs(adAsParams);

    styleTitleBanner(ws, isTr ? 'EconLab — Toplam Talep & Toplam Arz (AD-AS)' : 'EconLab — Aggregate Demand & Supply (AD-AS)', liveSubtitle, 'E');
    styleSectionRow(ws, 4, isTr ? '1. Model Parametreleri' : '1. Model Parameters', 'E');
    styleTableHeader(ws, 5, [isTr ? 'Parametre' : 'Parameter', isTr ? 'Sembol' : 'Symbol', isTr ? 'Değer' : 'Value', isTr ? 'Not' : 'Note', '']);

    const pRows: Array<[string, string, number, string]> = [
      [isTr ? 'Talep Şoku' : 'Demand Shock', 'ΔAD', adAsParams.adShock, '+/-'],
      [isTr ? 'Maliyet / Arz Şoku' : 'Supply Shock', 'ΔSRAS', adAsParams.srasShock, '+ Yukarı'],
      [isTr ? 'Potansiyel Hasıla' : 'Potential GDP', 'Yp', adAsParams.Yp, 'LRAS'],
      [isTr ? 'SRAS Eğimi' : 'SRAS Slope', 'd', adAsParams.srasSlope, 'Eğim'],
      [isTr ? 'Baz AD Keseni' : 'Base AD', 'AD_0', AD_AS_CONSTANTS.adInterceptBase, 'Sabit'],
      [isTr ? 'AD Eğimi' : 'AD Slope', 'b_AD', AD_AS_CONSTANTS.adSlope, 'Sabit'],
    ];
    pRows.forEach(([name, sym, val, note], i) => {
      const row = ws.getRow(6 + i);
      row.values = [name, sym, val, note, ''];
      row.getCell(2).alignment = { horizontal: 'center' };
      row.getCell(3).numFmt = '0.00';
      if (i < 4) {
        row.getCell(3).font = { bold: true, color: { argb: COLORS.inputText } };
        row.getCell(3).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.inputBg } };
      }
      applyRowBorders(row, 5);
    });

    styleSectionRow(ws, 13, isTr ? '2. Denge Sonuçları (Canlı Formüller)' : '2. Equilibrium Results (Live Formulas)', 'E');
    styleTableHeader(ws, 14, [isTr ? 'Gösterge' : 'Metric', isTr ? 'Sembol' : 'Symbol', isTr ? 'Değer' : 'Value', isTr ? 'Not' : 'Note', '']);

    const fRows: Array<[string, string, string, number, string]> = [
      [isTr ? 'Aktif AD Keseni' : 'AD Intercept', 'a_AD', 'C10+C6', r.adIntercept, '200+ΔAD'],
      [isTr ? 'Aktif SRAS Keseni' : 'SRAS Intercept', 'c_AS', '(100-C9*100)+C7', r.srasIntercept, 'Pivot+ΔSRAS'],
      [isTr ? 'Kısa Dönem Hasıla' : 'Short-Run GDP', 'Y*', 'MAX(0,MIN(200,(C15-C16)/(C11+C9)))', r.Y, 'AD=SRAS'],
      [isTr ? 'Kısa Dönem Fiyat' : 'Price Level', 'P*', 'MAX(5,C15-C11*C17)', r.P, 'a_AD-Y*'],
      [isTr ? 'Hasıla Açığı' : 'Output Gap', 'Y*-Yp', 'C17-C8', r.gap, '>0 Enf, <0 Durg'],
    ];
    fRows.forEach(([name, sym, formula, result, note], i) => {
      const row = ws.getRow(15 + i);
      row.getCell(1).value = name;
      row.getCell(2).value = sym;
      row.getCell(2).alignment = { horizontal: 'center' };
      row.getCell(3).value = { formula, result };
      row.getCell(3).numFmt = '#,##0.00';
      row.getCell(4).value = note;
      applyRowBorders(row, 5);
    });

    // 21 rows (Rows 23..43) + LRAS 2-point helper in Cols D & E rows 23..24
    styleSectionRow(ws, 21, isTr ? '3. AD, SRAS & LRAS Koordinat Tablosu (21 Satır)' : '3. AD, SRAS & LRAS Coordinates (21 Rows)', 'E');
    styleTableHeader(ws, 22, ['Y', 'AD (P)', 'SRAS (P)', 'LRAS_X', 'LRAS_P']);

    const yVals: number[] = [];
    const adVals: Array<number | null> = [];
    const srasVals: Array<number | null> = [];

    for (let i = 0; i < 21; i++) {
      const yVal = i * 10;
      const rowIdx = 23 + i;
      const row = ws.getRow(rowIdx);
      const pAd = r.adIntercept - AD_AS_CONSTANTS.adSlope * yVal;
      const pSr = r.srasIntercept + adAsParams.srasSlope * yVal;
      yVals.push(yVal);
      adVals.push(pAd >= 0 && pAd <= 200 ? pAd : null);
      srasVals.push(pSr >= 0 && pSr <= 200 ? pSr : null);

      row.getCell(1).value = yVal;
      row.getCell(2).value = { formula: `IF(OR($C$15-$C$11*A${rowIdx}<0,$C$15-$C$11*A${rowIdx}>200),NA(),$C$15-$C$11*A${rowIdx})`, result: adVals[i] ?? undefined };
      row.getCell(3).value = { formula: `IF(OR($C$16+$C$9*A${rowIdx}<0,$C$16+$C$9*A${rowIdx}>200),NA(),$C$16+$C$9*A${rowIdx})`, result: srasVals[i] ?? undefined };
      if (i === 0) {
        row.getCell(4).value = { formula: '$C$8', result: adAsParams.Yp };
        row.getCell(5).value = 0;
      } else if (i === 1) {
        row.getCell(4).value = { formula: '$C$8', result: adAsParams.Yp };
        row.getCell(5).value = 200;
      }
      row.getCell(2).numFmt = '0.00';
      row.getCell(3).numFmt = '0.00';
      applyRowBorders(row, 5);
    }

    const qSheet = `'${sheetName}'`;
    chartConfig = {
      title: isTr ? 'AD-AS Makroekonomik Denge (Canlı Grafik)' : 'AD-AS Equilibrium (Live Chart)',
      xAxisTitle: isTr ? 'Reel GSYH (Y)' : 'Real GDP (Y)',
      yAxisTitle: isTr ? 'Fiyatlar Genel Düzeyi (P)' : 'Price Level (P)',
      xMax: 200,
      yMax: 200,
      anchor: { fromCol: 6, fromRow: 3, toCol: 16, toRow: 28 },
      series: [
        { name: 'AD', nameFormula: `${qSheet}!$B$22`, xFormula: `${qSheet}!$A$23:$A$43`, yFormula: `${qSheet}!$B$23:$B$43`, xValues: yVals, yValues: adVals, colorHex: '1D4ED8' },
        { name: 'SRAS', nameFormula: `${qSheet}!$C$22`, xFormula: `${qSheet}!$A$23:$A$43`, yFormula: `${qSheet}!$C$23:$C$43`, xValues: yVals, yValues: srasVals, colorHex: 'DC2626' },
        { name: 'LRAS', xFormula: `${qSheet}!$D$23:$D$24`, yFormula: `${qSheet}!$E$23:$E$24`, xValues: [adAsParams.Yp, adAsParams.Yp], yValues: [0, 200], colorHex: '15803D' },
        { name: 'E*', xFormula: `${qSheet}!$C$17`, yFormula: `${qSheet}!$C$18`, xValues: [r.Y], yValues: [r.P], colorHex: '0F172A', lineStyle: 'none', marker: true },
      ],
    };
  } else if (model === 'ppf') {
    const sheetName = 'PPF';
    const ws = wb.addWorksheet(sheetName);
    ws.columns = [{ width: 30 }, { width: 13 }, { width: 15 }, { width: 24 }, { width: 4 }];
    const r = computePpf(ppfParams);

    styleTitleBanner(ws, isTr ? 'EconLab — Üretim İmkanları Eğrisi (PPF)' : 'EconLab — Production Possibilities Frontier', liveSubtitle, 'D');
    styleSectionRow(ws, 4, isTr ? '1. Model Parametreleri' : '1. Model Parameters', 'D');
    styleTableHeader(ws, 5, [isTr ? 'Parametre' : 'Parameter', isTr ? 'Sembol' : 'Symbol', isTr ? 'Değer' : 'Value', isTr ? 'Not' : 'Note']);

    const pRows: Array<[string, string, number, string]> = [
      [isTr ? 'Maksimum X Kapasitesi' : 'Max Good X', 'X_max', r.xMaxCap, 'X ekseni'],
      [isTr ? 'Maksimum Y Kapasitesi' : 'Max Good Y', 'Y_max', r.yMaxCap, 'Y ekseni'],
      [isTr ? 'Eğrilik (Fırsat Maliyeti)' : 'Concavity α', 'alpha', r.alpha, '1=Sabit, 2=Artan'],
      [isTr ? 'Test Noktası X' : 'Point X', 'Px', r.pointX, 'Seçili üretim'],
      [isTr ? 'Test Noktası Y' : 'Point Y', 'Py', r.pointY, 'Seçili üretim'],
    ];
    pRows.forEach(([name, sym, val, note], i) => {
      const row = ws.getRow(6 + i);
      row.values = [name, sym, val, note];
      row.getCell(2).alignment = { horizontal: 'center' };
      row.getCell(3).numFmt = '0.00';
      row.getCell(3).font = { bold: true, color: { argb: COLORS.inputText } };
      row.getCell(3).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.inputBg } };
      applyRowBorders(row, 4);
    });

    styleSectionRow(ws, 12, isTr ? '2. Etkinlik & Fırsat Maliyeti (Canlı Formüller)' : '2. Efficiency & Opportunity Cost', 'D');
    styleTableHeader(ws, 13, [isTr ? 'Gösterge' : 'Metric', isTr ? 'Sembol' : 'Symbol', isTr ? 'Değer' : 'Value', isTr ? 'Not' : 'Note']);

    const fRows: Array<[string, string, string, number, string]> = [
      [isTr ? 'Kapasite Kullanım Oranı' : 'Utilization Ratio', 'U', '((C9/C6)^C8+(C10/C7)^C8)^(1/C8)', r.utilizationRatio, '1=Etkin, <1 Atıl, >1 Ulaşılamaz'],
      [isTr ? 'Sınırdaki Y Değeri' : 'Frontier Y at Px', 'Y_ppf', 'IF(C9<=C6,C7*(1-(C9/C6)^C8)^(1/C8),0)', r.frontierYAtPointX, 'PPF(Px)'],
      [isTr ? 'Fırsat Maliyeti (MRT)' : 'Opportunity Cost (MRT)', 'MRT', '(C7/C6)*((MIN(C9,C6-1)/C6)^(C8-1))*((1-(MIN(C9,C6-1)/C6)^C8)^(1/C8-1))', r.mrt, '|dY/dX|'],
    ];
    fRows.forEach(([name, sym, formula, result, note], i) => {
      const row = ws.getRow(14 + i);
      row.getCell(1).value = name;
      row.getCell(2).value = sym;
      row.getCell(2).alignment = { horizontal: 'center' };
      row.getCell(3).value = { formula, result };
      row.getCell(3).numFmt = '0.00';
      row.getCell(4).value = note;
      applyRowBorders(row, 4);
    });

    // 25 rows dynamically scaled from 0 to X_max (Rows 20..44)
    styleSectionRow(ws, 18, isTr ? '3. PPF Koordinat Tablosu (25 Satır)' : '3. PPF Coordinate Table (25 Rows)', 'D');
    styleTableHeader(ws, 19, ['X', 'PPF (Y)', '', '']);

    const xVals: number[] = [];
    const yVals: number[] = [];
    for (let i = 0; i < 25; i++) {
      const rowIdx = 20 + i;
      const row = ws.getRow(rowIdx);
      const xV = (r.xMaxCap * i) / 24;
      const yV = ppfYAtX(xV, r.xMaxCap, r.yMaxCap, r.alpha);
      xVals.push(xV);
      yVals.push(yV);

      row.getCell(1).value = { formula: `$C$6*${i}/24`, result: xV };
      row.getCell(2).value = { formula: `$C$7*MAX(0,1-(A${rowIdx}/$C$6)^$C$8)^(1/$C$8)`, result: yV };
      row.getCell(1).numFmt = '0.00';
      row.getCell(2).numFmt = '0.00';
      applyRowBorders(row, 4);
    }

    const qSheet = `'${sheetName}'`;
    chartConfig = {
      title: isTr ? 'Üretim İmkanları Eğrisi (PPF — Canlı Grafik)' : 'Production Possibilities Frontier (Live Chart)',
      xAxisTitle: isTr ? 'Sanayi Malı (X)' : 'Good X',
      yAxisTitle: isTr ? 'Tarım Malı (Y)' : 'Good Y',
      xMax: 160,
      yMax: 160,
      anchor: { fromCol: 5, fromRow: 3, toCol: 15, toRow: 28 },
      series: [
        { name: 'PPF', nameFormula: `${qSheet}!$B$19`, xFormula: `${qSheet}!$A$20:$A$44`, yFormula: `${qSheet}!$B$20:$B$44`, xValues: xVals, yValues: yVals, colorHex: '1D4ED8', smooth: true },
        { name: isTr ? 'Üretim Noktası P' : 'Point P', xFormula: `${qSheet}!$C$9`, yFormula: `${qSheet}!$C$10`, xValues: [r.pointX], yValues: [r.pointY], colorHex: '15803D', lineStyle: 'none', marker: true },
      ],
    };
  } else if (model === 'consumer') {
    const sheetName = isTr ? 'Tuketici' : 'Consumer';
    const ws = wb.addWorksheet(sheetName);
    ws.columns = [{ width: 30 }, { width: 13 }, { width: 15 }, { width: 22 }, { width: 4 }];
    const r = computeConsumer(consumerParams);

    styleTitleBanner(ws, isTr ? 'EconLab — Tüketici Dengesi (Bütçe & Farksızlık)' : 'EconLab — Consumer Equilibrium', liveSubtitle, 'D');
    styleSectionRow(ws, 4, isTr ? '1. Model Parametreleri' : '1. Model Parameters', 'D');
    styleTableHeader(ws, 5, [isTr ? 'Parametre' : 'Parameter', isTr ? 'Sembol' : 'Symbol', isTr ? 'Değer' : 'Value', isTr ? 'Not' : 'Note']);

    const pRows: Array<[string, string, number, string]> = [
      [isTr ? 'Gelir' : 'Income', 'I', r.income, 'Px*X + Py*Y = I'],
      [isTr ? 'X Fiyatı' : 'Price of X', 'Px', r.px, 'Fiyat'],
      [isTr ? 'Y Fiyatı' : 'Price of Y', 'Py', r.py, 'Fiyat'],
      [isTr ? 'X Tercih Ağırlığı' : 'Preference α', 'alpha', r.alpha, 'U = X^α * Y^(1-α)'],
    ];
    pRows.forEach(([name, sym, val, note], i) => {
      const row = ws.getRow(6 + i);
      row.values = [name, sym, val, note];
      row.getCell(2).alignment = { horizontal: 'center' };
      row.getCell(3).numFmt = '0.00';
      row.getCell(3).font = { bold: true, color: { argb: COLORS.inputText } };
      row.getCell(3).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.inputBg } };
      applyRowBorders(row, 4);
    });

    styleSectionRow(ws, 11, isTr ? '2. Teğet Denge Sonuçları (Canlı Formüller)' : '2. Tangency Equilibrium (Live Formulas)', 'D');
    styleTableHeader(ws, 12, [isTr ? 'Gösterge' : 'Metric', isTr ? 'Sembol' : 'Symbol', isTr ? 'Değer' : 'Value', isTr ? 'Not' : 'Note']);

    const fRows: Array<[string, string, string, number, string]> = [
      [isTr ? 'Optimum X' : 'Optimal X', 'X*', 'C9*C6/C7', r.xOpt, 'α*I/Px'],
      [isTr ? 'Optimum Y' : 'Optimal Y', 'Y*', '(1-C9)*C6/C8', r.yOpt, '(1-α)*I/Py'],
      [isTr ? 'Toplam Fayda' : 'Total Utility', 'U*', '(C13^C9)*(C14^(1-C9))', r.utility, 'Cobb-Douglas'],
      [isTr ? 'Marjinal İkame Oranı' : 'MRS', 'MRS', 'C7/C8', r.mrs, 'Px / Py'],
    ];
    fRows.forEach(([name, sym, formula, result, note], i) => {
      const row = ws.getRow(13 + i);
      row.getCell(1).value = name;
      row.getCell(2).value = sym;
      row.getCell(2).alignment = { horizontal: 'center' };
      row.getCell(3).value = { formula, result };
      row.getCell(3).numFmt = '0.00';
      row.getCell(4).value = note;
      applyRowBorders(row, 4);
    });

    // 25 rows: X = 4..100 step 4 (Rows 20..44)
    styleSectionRow(ws, 18, isTr ? '3. Bütçe Doğrusu & Farksızlık Eğrisi (25 Satır)' : '3. Budget Line & Indifference Curve (25 Rows)', 'D');
    styleTableHeader(ws, 19, ['X', isTr ? 'Bütçe Doğrusu (Y)' : 'Budget Line (Y)', isTr ? 'Farksızlık (U*)' : 'Indifference (U*)', '']);

    const xVals: number[] = [];
    const blVals: Array<number | null> = [];
    const icVals: Array<number | null> = [];

    for (let i = 0; i < 25; i++) {
      const xV = 4 + i * 4;
      const rowIdx = 20 + i;
      const row = ws.getRow(rowIdx);
      const blV = (r.income - r.px * xV) / r.py;
      const icV = indifferenceY(xV, r.utility, r.alpha);
      xVals.push(xV);
      blVals.push(blV >= 0 && blV <= 100 ? blV : null);
      icVals.push(icV >= 0 && icV <= 100 ? icV : null);

      row.getCell(1).value = xV;
      row.getCell(2).value = { formula: `IF(OR(($C$6-$C$7*A${rowIdx})/$C$8<0,($C$6-$C$7*A${rowIdx})/$C$8>100),NA(),($C$6-$C$7*A${rowIdx})/$C$8)`, result: blVals[i] ?? undefined };
      row.getCell(3).value = { formula: `IF(($C$15/(A${rowIdx}^$C$9))^(1/(1-$C$9))>100,NA(),($C$15/(A${rowIdx}^$C$9))^(1/(1-$C$9)))`, result: icVals[i] ?? undefined };
      row.getCell(2).numFmt = '0.00';
      row.getCell(3).numFmt = '0.00';
      applyRowBorders(row, 4);
    }

    const qSheet = `'${sheetName}'`;
    chartConfig = {
      title: isTr ? 'Tüketici Dengesi (Canlı Grafik)' : 'Consumer Equilibrium (Live Chart)',
      xAxisTitle: isTr ? 'Mal X' : 'Good X',
      yAxisTitle: isTr ? 'Mal Y' : 'Good Y',
      xMax: 100,
      yMax: 100,
      anchor: { fromCol: 5, fromRow: 3, toCol: 15, toRow: 28 },
      series: [
        { name: isTr ? 'Bütçe Doğrusu' : 'Budget Line', nameFormula: `${qSheet}!$B$19`, xFormula: `${qSheet}!$A$20:$A$44`, yFormula: `${qSheet}!$B$20:$B$44`, xValues: xVals, yValues: blVals, colorHex: '1D4ED8' },
        { name: isTr ? 'Farksızlık (U*)' : 'Indifference (U*)', nameFormula: `${qSheet}!$C$19`, xFormula: `${qSheet}!$A$20:$A$44`, yFormula: `${qSheet}!$C$20:$C$44`, xValues: xVals, yValues: icVals, colorHex: '7C3AED', smooth: true },
        { name: 'E*', xFormula: `${qSheet}!$C$13`, yFormula: `${qSheet}!$C$14`, xValues: [r.xOpt], yValues: [r.yOpt], colorHex: '0F172A', lineStyle: 'none', marker: true },
      ],
    };
  } else if (model === 'short-run-costs') {
    const sheetName = isTr ? 'Maliyetler' : 'Costs';
    const ws = wb.addWorksheet(sheetName);
    ws.columns = [{ width: 28 }, { width: 12 }, { width: 13 }, { width: 13 }, { width: 13 }, { width: 13 }, { width: 4 }];
    const r = computeShortRunCosts(costParams);

    styleTitleBanner(ws, isTr ? 'EconLab — Kısa Dönem Maliyet Eğrileri' : 'EconLab — Short-Run Cost Curves', liveSubtitle, 'F');
    styleSectionRow(ws, 4, isTr ? '1. Maliyet Parametreleri' : '1. Cost Parameters', 'F');
    styleTableHeader(ws, 5, [isTr ? 'Parametre' : 'Parameter', isTr ? 'Sembol' : 'Symbol', isTr ? 'Değer' : 'Value', isTr ? 'Not' : 'Note', '', '']);

    const pRows: Array<[string, string, number, string]> = [
      [isTr ? 'Sabit Maliyet' : 'Fixed Cost', 'F', r.F, 'AFC = F/Q'],
      [isTr ? 'Değişken Maliyet Tabanı' : 'Base Variable Cost', 'ac', r.ac, 'AVC'],
      [isTr ? 'Ölçek Katsayısı' : 'Scale Coeff', 'bc', r.bc, 'U-şekli'],
      [isTr ? 'Piyasa Fiyatı' : 'Market Price', 'P', r.marketPrice, 'P = MR'],
      [isTr ? 'Kübik Katsayı' : 'Cubic Coeff', 'cc', COST_CC, 'Sabit'],
    ];
    pRows.forEach(([name, sym, val, note], i) => {
      const row = ws.getRow(6 + i);
      row.values = [name, sym, val, note, '', ''];
      row.getCell(2).alignment = { horizontal: 'center' };
      row.getCell(3).numFmt = '0.00';
      if (i < 4) {
        row.getCell(3).font = { bold: true, color: { argb: COLORS.inputText } };
        row.getCell(3).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.inputBg } };
      }
      applyRowBorders(row, 6);
    });

    styleSectionRow(ws, 12, isTr ? '2. Kapanma & Başabaş Analizi (Canlı Formüller)' : '2. Shutdown & Break-Even Analysis', 'F');
    styleTableHeader(ws, 13, [isTr ? 'Gösterge' : 'Metric', isTr ? 'Sembol' : 'Symbol', isTr ? 'Değer' : 'Value', isTr ? 'Not' : 'Note', '', '']);

    const fRows: Array<[string, string, string, number, string]> = [
      [isTr ? 'Kapanma Miktarı (min AVC)' : 'Shutdown Qty', 'Q_sd', 'C8/(2*C10)', r.qShutdown, 'bc/(2*cc)'],
      [isTr ? 'Kapanma Fiyatı (min AVC)' : 'Shutdown Price', 'P_sd', 'C7-C8*C14+C10*C14^2', r.pShutdown, 'AVC(Q_sd)'],
      [isTr ? 'Başabaş Fiyatı (min ATC)' : 'Break-Even Price', 'P_be', 'MIN(C22:C45)', r.pBreakEven, 'MIN(ATC)'],
      [isTr ? 'Optimum Üretim' : 'Optimal Output', 'Q*', 'IF(C9<C15,0,(2*C8+SQRT(MAX(0,4*C8^2-12*C10*(C7-C9))))/(6*C10))', r.qOpt, 'P=MC'],
    ];
    fRows.forEach(([name, sym, formula, result, note], i) => {
      const row = ws.getRow(14 + i);
      row.getCell(1).value = name;
      row.getCell(2).value = sym;
      row.getCell(2).alignment = { horizontal: 'center' };
      row.getCell(3).value = { formula, result };
      row.getCell(3).numFmt = '0.00';
      row.getCell(4).value = note;
      applyRowBorders(row, 6);
    });

    // 24 rows: Q = 3..37.5 step 1.5 (Rows 22..45)
    styleSectionRow(ws, 20, isTr ? '3. Maliyet Eğrileri Koordinat Tablosu (24 Satır)' : '3. Cost Curve Coordinates (24 Rows)', 'F');
    styleTableHeader(ws, 21, ['Q', 'MC', 'ATC', 'AVC', 'AFC', 'P']);

    const qVals: number[] = [];
    const mcVals: Array<number | null> = [];
    const atcVals: Array<number | null> = [];
    const avcVals: Array<number | null> = [];
    const afcVals: Array<number | null> = [];
    const pVals: number[] = [];

    for (let i = 0; i < 24; i++) {
      const q = 3 + i * 1.4;
      const rowIdx = 22 + i;
      const row = ws.getRow(rowIdx);
      const mcV = costMC(q, r.ac, r.bc, r.cc);
      const atcV = costATC(q, r.F, r.ac, r.bc, r.cc);
      const avcV = costAVC(q, r.ac, r.bc, r.cc);
      const afcV = costAFC(q, r.F);

      qVals.push(Number(q.toFixed(2)));
      mcVals.push(mcV <= 100 ? mcV : null);
      atcVals.push(atcV <= 100 ? atcV : null);
      avcVals.push(avcV <= 100 ? avcV : null);
      afcVals.push(afcV <= 100 ? afcV : null);
      pVals.push(r.marketPrice);

      row.getCell(1).value = Number(q.toFixed(2));
      row.getCell(2).value = { formula: `IF($C$7-2*$C$8*A${rowIdx}+3*$C$10*A${rowIdx}^2>100,NA(),$C$7-2*$C$8*A${rowIdx}+3*$C$10*A${rowIdx}^2)`, result: mcVals[i] ?? undefined };
      row.getCell(3).value = { formula: `IF($C$6/A${rowIdx}+$C$7-$C$8*A${rowIdx}+$C$10*A${rowIdx}^2>100,NA(),$C$6/A${rowIdx}+$C$7-$C$8*A${rowIdx}+$C$10*A${rowIdx}^2)`, result: atcVals[i] ?? undefined };
      row.getCell(4).value = { formula: `IF($C$7-$C$8*A${rowIdx}+$C$10*A${rowIdx}^2>100,NA(),$C$7-$C$8*A${rowIdx}+$C$10*A${rowIdx}^2)`, result: avcVals[i] ?? undefined };
      row.getCell(5).value = { formula: `IF($C$6/A${rowIdx}>100,NA(),$C$6/A${rowIdx})`, result: afcVals[i] ?? undefined };
      row.getCell(6).value = { formula: '$C$9', result: r.marketPrice };
      for (let c = 2; c <= 6; c++) row.getCell(c).numFmt = '0.00';
      applyRowBorders(row, 6);
    }

    const qSheet = `'${sheetName}'`;
    chartConfig = {
      title: isTr ? 'Kısa Dönem Maliyet Eğrileri (Canlı Grafik)' : 'Short-Run Cost Curves (Live Chart)',
      xAxisTitle: isTr ? 'Üretim Miktarı (Q)' : 'Output (Q)',
      yAxisTitle: isTr ? 'Maliyet / Fiyat (P, C)' : 'Cost / Price (P, C)',
      xMax: 36,
      yMax: 100,
      anchor: { fromCol: 7, fromRow: 3, toCol: 17, toRow: 28 },
      series: [
        { name: 'MC', nameFormula: `${qSheet}!$B$21`, xFormula: `${qSheet}!$A$22:$A$45`, yFormula: `${qSheet}!$B$22:$B$45`, xValues: qVals, yValues: mcVals, colorHex: 'DC2626', smooth: true },
        { name: 'ATC', nameFormula: `${qSheet}!$C$21`, xFormula: `${qSheet}!$A$22:$A$45`, yFormula: `${qSheet}!$C$22:$C$45`, xValues: qVals, yValues: atcVals, colorHex: '1D4ED8', smooth: true },
        { name: 'AVC', nameFormula: `${qSheet}!$D$21`, xFormula: `${qSheet}!$A$22:$A$45`, yFormula: `${qSheet}!$D$22:$D$45`, xValues: qVals, yValues: avcVals, colorHex: '0D9488', smooth: true },
        { name: 'AFC', nameFormula: `${qSheet}!$E$21`, xFormula: `${qSheet}!$A$22:$A$45`, yFormula: `${qSheet}!$E$22:$E$45`, xValues: qVals, yValues: afcVals, colorHex: '94A3B8', lineStyle: 'dash', smooth: true },
        { name: 'P = MR', nameFormula: `${qSheet}!$F$21`, xFormula: `${qSheet}!$A$22:$A$45`, yFormula: `${qSheet}!$F$22:$F$45`, xValues: qVals, yValues: pVals, colorHex: 'D97706', lineStyle: 'dash' },
      ],
    };
  } else if (model === 'phillips') {
    // Phillips Curve
    const sheetName = 'Phillips';
    const ws = wb.addWorksheet(sheetName);
    ws.columns = [{ width: 30 }, { width: 13 }, { width: 14 }, { width: 14 }, { width: 14 }, { width: 4 }];
    const r = computePhillips(phillipsParams);

    styleTitleBanner(ws, isTr ? 'EconLab — Phillips Eğrisi (SRPC & LRPC)' : 'EconLab — Phillips Curve (SRPC & LRPC)', liveSubtitle, 'E');
    styleSectionRow(ws, 4, isTr ? '1. Model Parametreleri' : '1. Model Parameters', 'E');
    styleTableHeader(ws, 5, [isTr ? 'Parametre' : 'Parameter', isTr ? 'Sembol' : 'Symbol', isTr ? 'Değer' : 'Value', isTr ? 'Not' : 'Note', '']);

    const pRows: Array<[string, string, number, string]> = [
      [isTr ? 'Doğal İşsizlik Oranı (%)' : 'Natural Unemployment (%)', 'un', r.un, 'LRPC'],
      [isTr ? 'Enflasyon Beklentisi (%)' : 'Expected Inflation (%)', 'piE', r.piE, 'SRPC kayması'],
      [isTr ? 'Fiili İşsizlik Oranı (%)' : 'Actual Unemployment (%)', 'u', r.u, 'E* noktası'],
      [isTr ? 'Ödünleşme Eğimi' : 'Trade-off Slope', 'beta', r.slope, 'SRPC eğimi'],
      [isTr ? 'Arz / Maliyet Şoku (%)' : 'Supply Shock (%)', 'eps', r.supplyShock, '+ Stagflasyon'],
    ];
    pRows.forEach(([name, sym, val, note], i) => {
      const row = ws.getRow(6 + i);
      row.values = [name, sym, val, note, ''];
      row.getCell(2).alignment = { horizontal: 'center' };
      row.getCell(3).numFmt = '0.00';
      row.getCell(3).font = { bold: true, color: { argb: COLORS.inputText } };
      row.getCell(3).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.inputBg } };
      applyRowBorders(row, 5);
    });

    styleSectionRow(ws, 12, isTr ? '2. Denge Sonuçları (Canlı Formüller)' : '2. Equilibrium Results', 'E');
    styleTableHeader(ws, 13, [isTr ? 'Gösterge' : 'Metric', isTr ? 'Sembol' : 'Symbol', isTr ? 'Değer' : 'Value', isTr ? 'Not' : 'Note', '']);

    const fRows: Array<[string, string, string, number, string]> = [
      [isTr ? 'Fiili Enflasyon (%)' : 'Actual Inflation (%)', 'π', 'MAX(0,MIN(14,C7-C9*(C8-C6)+C10))', r.piActual, 'πᵉ - β(u-uₙ) + ε'],
      [isTr ? 'İşsizlik Açığı (%)' : 'Unemployment Gap (%)', 'u-un', 'C8-C6', r.unemploymentGap, '<0 Aşırı ısınma'],
    ];
    fRows.forEach(([name, sym, formula, result, note], i) => {
      const row = ws.getRow(14 + i);
      row.getCell(1).value = name;
      row.getCell(2).value = sym;
      row.getCell(2).alignment = { horizontal: 'center' };
      row.getCell(3).value = { formula, result };
      row.getCell(3).numFmt = '0.00';
      row.getCell(4).value = note;
      applyRowBorders(row, 5);
    });

    // 22 rows: u = 1.0..11.5 step 0.5 (Rows 19..40)
    styleSectionRow(ws, 17, isTr ? '3. SRPC & LRPC Koordinat Tablosu (22 Satır)' : '3. SRPC & LRPC Coordinates (22 Rows)', 'E');
    styleTableHeader(ws, 18, ['u (%)', 'SRPC (π %)', 'LRPC_u', 'LRPC_π', '']);

    const uVals: number[] = [];
    const srpcVals: Array<number | null> = [];
    for (let i = 0; i < 22; i++) {
      const uV = 1.0 + i * 0.5;
      const rowIdx = 19 + i;
      const row = ws.getRow(rowIdx);
      const piV = r.piE - r.slope * (uV - r.un) + r.supplyShock;
      uVals.push(uV);
      srpcVals.push(piV >= 0 && piV <= 14 ? piV : null);

      row.getCell(1).value = uV;
      row.getCell(2).value = { formula: `IF(OR($C$7-$C$9*(A${rowIdx}-$C$6)+$C$10<0,$C$7-$C$9*(A${rowIdx}-$C$6)+$C$10>14),NA(),$C$7-$C$9*(A${rowIdx}-$C$6)+$C$10)`, result: srpcVals[i] ?? undefined };
      if (i === 0) {
        row.getCell(3).value = { formula: '$C$6', result: r.un };
        row.getCell(4).value = 0;
      } else if (i === 1) {
        row.getCell(3).value = { formula: '$C$6', result: r.un };
        row.getCell(4).value = 14;
      }
      row.getCell(2).numFmt = '0.00';
      applyRowBorders(row, 5);
    }

    const qSheet = `'${sheetName}'`;
    chartConfig = {
      title: isTr ? 'Phillips Eğrisi (SRPC & LRPC — Canlı Grafik)' : 'Phillips Curve (Live Chart)',
      xAxisTitle: isTr ? 'İşsizlik Oranı (u %)' : 'Unemployment Rate (u %)',
      yAxisTitle: isTr ? 'Enflasyon Oranı (π %)' : 'Inflation Rate (π %)',
      xMax: 12,
      yMax: 14,
      anchor: { fromCol: 6, fromRow: 3, toCol: 16, toRow: 28 },
      series: [
        { name: 'SRPC', nameFormula: `${qSheet}!$B$18`, xFormula: `${qSheet}!$A$19:$A$40`, yFormula: `${qSheet}!$B$19:$B$40`, xValues: uVals, yValues: srpcVals, colorHex: 'DC2626' },
        { name: 'LRPC', xFormula: `${qSheet}!$C$19:$C$20`, yFormula: `${qSheet}!$D$19:$D$20`, xValues: [r.un, r.un], yValues: [0, 14], colorHex: '15803D' },
        { name: 'E*', xFormula: `${qSheet}!$C$8`, yFormula: `${qSheet}!$C$14`, xValues: [r.u], yValues: [r.piActual], colorHex: '0F172A', lineStyle: 'none', marker: true },
      ],
    };
  } else if (model === 'forex') {
    const sheetName = 'Forex';
    const ws = wb.addWorksheet(sheetName);
    ws.columns = [{ width: 30 }, { width: 13 }, { width: 15 }, { width: 24 }, { width: 4 }];
    const r = computeForex(forexParams);
    const { a0, b0, c0, d0 } = FOREX_CONSTANTS;

    styleTitleBanner(ws, isTr ? 'EconLab — Döviz Kuru Piyasası (Forex)' : 'EconLab — Foreign Exchange Market (Forex)', liveSubtitle, 'D');
    styleSectionRow(ws, 4, isTr ? '1. Politika & Piyasa Parametreleri' : '1. Policy & Market Parameters', 'D');
    styleTableHeader(ws, 5, [isTr ? 'Parametre' : 'Parameter', isTr ? 'Sembol' : 'Symbol', isTr ? 'Değer' : 'Value', isTr ? 'Not' : 'Note']);

    const pRows: Array<[string, string, number, string]> = [
      [isTr ? 'Yerli Faiz Oranı (%)' : 'Domestic Rate (%)', 'i_TR', forexParams.domesticRate, 'Baz = 15%'],
      [isTr ? 'Yabancı Faiz Oranı (%)' : 'Foreign Rate (%)', 'i_USD', forexParams.foreignRate, 'Baz = 5%'],
      [isTr ? 'Enflasyon Farkı (%)' : 'Inflation Diff (%)', 'Δπ', forexParams.inflationDiff, 'π_TR - π_USD'],
      [isTr ? 'İhracat / Turizm Geliri' : 'Exports & Tourism', 'X', forexParams.exportTourism, 'Mlr $'],
      [isTr ? 'MB Rezerv Müdahalesi' : 'CB Intervention', 'CB', forexParams.cbIntervention, '+ Satış / - Alım'],
    ];
    pRows.forEach(([name, sym, val, note], i) => {
      const row = ws.getRow(6 + i);
      row.values = [name, sym, val, note];
      row.getCell(2).alignment = { horizontal: 'center' };
      row.getCell(3).numFmt = '0.00';
      row.getCell(3).font = { bold: true, color: { argb: COLORS.inputText } };
      row.getCell(3).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.inputBg } };
      applyRowBorders(row, 4);
    });

    styleSectionRow(ws, 12, isTr ? '2. Denge Kuru & Hacim (Canlı Formüller)' : '2. Equilibrium Rate & Volume', 'D');
    styleTableHeader(ws, 13, [isTr ? 'Gösterge' : 'Metric', isTr ? 'Sembol' : 'Symbol', isTr ? 'Değer' : 'Value', isTr ? 'Not' : 'Note']);

    const fRows: Array<[string, string, string, number, string]> = [
      [isTr ? 'Talep Keseni' : 'FX Demand Intercept', 'a_FX', `${a0}+${b0}*(1.4*(C7-5)+0.65*C8-0.35*(C6-15))`, r.aCurr, 'D_FX'],
      [isTr ? 'Arz Keseni' : 'FX Supply Intercept', 'c_FX', `${c0}-${d0}*(0.75*(C6-15)-0.35*C8+0.7*C9+C10)`, r.cCurr, 'S_FX'],
      [isTr ? 'Denge Döviz Hacmi (Mlr $)' : 'FX Volume (Bn $)', 'Q_FX', `MAX(2,MIN(118,(C14-C15)/(${b0}+${d0})))`, r.qEq, 'D=S'],
      [isTr ? 'Denge Döviz Kuru (TL/USD)' : 'Exchange Rate (TRY/USD)', 'E*', `MAX(2,MIN(58,C14-${b0}*C16))`, r.eEq, 'TL/USD'],
      [isTr ? 'Kur Değişimi (%)' : 'FX Change (%)', '%ΔE', '((C17-32)/32)*100', r.pctChange, '<0 Değerlenme'],
    ];
    fRows.forEach(([name, sym, formula, result, note], i) => {
      const row = ws.getRow(14 + i);
      row.getCell(1).value = name;
      row.getCell(2).value = sym;
      row.getCell(2).alignment = { horizontal: 'center' };
      row.getCell(3).value = { formula, result };
      row.getCell(3).numFmt = '0.00';
      row.getCell(4).value = note;
      applyRowBorders(row, 4);
    });

    // 25 rows: Q = 0..120 step 5 (Rows 22..46)
    styleSectionRow(ws, 20, isTr ? '3. Döviz Arz & Talep Koordinatları (25 Satır)' : '3. FX Supply & Demand Coordinates (25 Rows)', 'D');
    styleTableHeader(ws, 21, ['Q_FX (Mlr $)', 'D_FX (E)', 'S_FX (E)', '']);

    const qVals: number[] = [];
    const dVals: Array<number | null> = [];
    const sVals: Array<number | null> = [];
    for (let i = 0; i < 25; i++) {
      const q = i * 5;
      const rowIdx = 22 + i;
      const row = ws.getRow(rowIdx);
      const dV = r.aCurr - b0 * q;
      const sV = r.cCurr + d0 * q;
      qVals.push(q);
      dVals.push(dV >= 0 && dV <= 60 ? dV : null);
      sVals.push(sV >= 0 && sV <= 60 ? sV : null);

      row.getCell(1).value = q;
      row.getCell(2).value = { formula: `IF(OR($C$14-${b0}*A${rowIdx}<0,$C$14-${b0}*A${rowIdx}>60),NA(),$C$14-${b0}*A${rowIdx})`, result: dVals[i] ?? undefined };
      row.getCell(3).value = { formula: `IF(OR($C$15+${d0}*A${rowIdx}<0,$C$15+${d0}*A${rowIdx}>60),NA(),$C$15+${d0}*A${rowIdx})`, result: sVals[i] ?? undefined };
      row.getCell(2).numFmt = '0.00';
      row.getCell(3).numFmt = '0.00';
      applyRowBorders(row, 4);
    }

    const qSheet = `'${sheetName}'`;
    chartConfig = {
      chartKind: 'scatter',
      title: isTr ? 'Döviz Kuru Piyasası (TL / USD — Canlı Grafik)' : 'Forex Market (TRY / USD — Live Chart)',
      xAxisTitle: isTr ? 'Döviz Miktarı (Mlr $)' : 'FX Volume (Bn USD)',
      yAxisTitle: isTr ? 'Döviz Kuru (TL/USD)' : 'Exchange Rate (TRY/USD)',
      xMax: 120,
      yMax: 60,
      anchor: { fromCol: 5, fromRow: 3, toCol: 15, toRow: 28 },
      series: [
        { name: 'D_FX', nameFormula: `${qSheet}!$B$21`, xFormula: `${qSheet}!$A$22:$A$46`, yFormula: `${qSheet}!$B$22:$B$46`, xValues: qVals, yValues: dVals, colorHex: '1D4ED8' },
        { name: 'S_FX', nameFormula: `${qSheet}!$C$21`, xFormula: `${qSheet}!$A$22:$A$46`, yFormula: `${qSheet}!$C$22:$C$46`, xValues: qVals, yValues: sVals, colorHex: 'DC2626' },
        { name: 'E*', xFormula: `${qSheet}!$C$16`, yFormula: `${qSheet}!$C$17`, xValues: [r.qEq], yValues: [r.eEq], colorHex: '0F172A', lineStyle: 'none', marker: true },
      ],
    };
  } else {
    // Time-Series OR Custom Studio — matches user's selected ChartType (bar / line / area / scatter)!
    const src = model === 'time-series' ? timeSeriesState : customStudioState;
    const sheetName = model === 'time-series' ? 'MakroTrend' : 'CustomStudio';
    const ws = wb.addWorksheet(sheetName);
    const colLetters = ['A', 'B', 'C', 'D', 'E'];
    const lastColIdx = src.series.length + 1;
    const lastCol = colLetters[Math.min(4, Math.max(2, lastColIdx - 1))];

    ws.columns = [
      { width: 18 },
      ...src.series.map(() => ({ width: 18 })),
      { width: 4 },
    ];

    styleTitleBanner(ws, `EconLab — ${src.title}`, liveSubtitle, lastCol);
    styleSectionRow(
      ws,
      4,
      isTr ? '1. Düzenlenebilir Veri Tablosu (Mavi Hücreler)' : '1. Editable Data Table (Blue Cells)',
      lastCol
    );
    styleTableHeader(ws, 5, [src.xLabel, ...src.series.map((s) => s.name)]);

    const startRow = 6;
    const endRow = startRow + src.rows.length - 1;
    const xCats: string[] = [];
    const xNumeric: Array<number | null> = [];
    const seriesVals: Array<Array<number | null>> = src.series.map(() => []);

    src.rows.forEach((r, idx) => {
      const row = ws.getRow(startRow + idx);
      const parsedX = Number(r.xLabel.replace(',', '.'));
      const isNumX = src.chartType === 'scatter' && Number.isFinite(parsedX);
      row.getCell(1).value = isNumX ? parsedX : r.xLabel;
      xCats.push(r.xLabel);
      xNumeric.push(Number.isFinite(parsedX) ? parsedX : idx + 1);

      src.series.forEach((ser, sIdx) => {
        const val = r.values[ser.id] ?? 0;
        seriesVals[sIdx].push(val);
        const cell = row.getCell(2 + sIdx);
        cell.value = val;
        cell.numFmt = '#,##0.00';
        cell.font = { bold: true, color: { argb: COLORS.inputText } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.inputBg } };
      });
      applyRowBorders(row, src.series.length + 1);
    });

    // Live Summary Formulas Row Block (Average, Max, Min, Change)
    const sumHeaderRow = endRow + 2;
    styleSectionRow(
      ws,
      sumHeaderRow,
      isTr ? '2. Otomatik Özet İstatistikler (Excel Formülleri)' : '2. Live Summary Statistics (Excel Formulas)',
      lastCol
    );
    styleTableHeader(ws, sumHeaderRow + 1, [isTr ? 'İstatistik' : 'Statistic', ...src.series.map((s) => s.name)]);

    const statsSpecs: Array<[string, (col: string) => string, (vals: number[]) => number]> = [
      [isTr ? 'Ortalama' : 'Average', (col) => `AVERAGE(${col}${startRow}:${col}${endRow})`, (v) => v.reduce((a, b) => a + b, 0) / Math.max(1, v.length)],
      [isTr ? 'En Yüksek (Max)' : 'Maximum', (col) => `MAX(${col}${startRow}:${col}${endRow})`, (v) => Math.max(...v)],
      [isTr ? 'En Düşük (Min)' : 'Minimum', (col) => `MIN(${col}${startRow}:${col}${endRow})`, (v) => Math.min(...v)],
      [isTr ? 'Dönem Değişimi' : 'Net Change', (col) => `${col}${endRow}-${col}${startRow}`, (v) => (v[v.length - 1] ?? 0) - (v[0] ?? 0)],
    ];

    statsSpecs.forEach(([label, formulaFn, calcFn], idx) => {
      const row = ws.getRow(sumHeaderRow + 2 + idx);
      row.getCell(1).value = label;
      row.getCell(1).font = { bold: true };
      src.series.forEach((_, sIdx) => {
        const col = colLetters[1 + sIdx];
        const numericList = seriesVals[sIdx].map((v) => v ?? 0);
        const cell = row.getCell(2 + sIdx);
        cell.value = { formula: formulaFn(col), result: calcFn(numericList) };
        cell.numFmt = '#,##0.00';
      });
      applyRowBorders(row, src.series.length + 1);
    });

    const qSheet = `'${sheetName}'`;
    const isScatter = src.chartType === 'scatter';
    chartConfig = {
      chartKind: src.chartType,
      title: src.title,
      xAxisTitle: src.xLabel,
      yAxisTitle: src.yLabel,
      yRightAxisTitle: src.yRightLabel,
      anchor: { fromCol: src.series.length + 2, fromRow: 3, toCol: src.series.length + 13, toRow: 27 },
      series: src.series.map((ser, sIdx) => {
        const col = colLetters[1 + sIdx];
        const ax = ser.axis ?? 'left';
        const cType = ser.seriesType ?? (ax === 'right' ? 'line' : 'bar');
        return {
          name: ser.name,
          nameFormula: `${qSheet}!$${col}$5`,
          xFormula: `${qSheet}!$A$${startRow}:$A$${endRow}`,
          yFormula: `${qSheet}!$${col}$${startRow}:$${col}$${endRow}`,
          xCategories: xCats,
          xValues: xNumeric,
          yValues: seriesVals[sIdx],
          colorHex: ser.color.replace('#', ''),
          lineStyle: isScatter ? 'none' : 'solid',
          marker: isScatter || src.chartType === 'line' || (src.chartType === 'combo' && cType === 'line'),
          axis: ax,
          comboType: cType,
        };
      }),
    };
  }

  // Step 1: Generate clean ExcelJS .xlsx ArrayBuffer (with live formulas & coordinate tables)
  const rawBuffer = await wb.xlsx.writeBuffer();

  // Step 2: Inject strictly valid native OOXML XY Scatter Chart using JSZip
  return injectNativeScatterChart(rawBuffer as ArrayBuffer, chartConfig);
}

export async function exportModelToExcel(opts: ExportExcelOptions): Promise<void> {
  const finalBytes = await buildNativeExcelBuffer(opts);
  const blob = new Blob([finalBytes as unknown as BlobPart], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerBlobDownload(blob, `EconLab_${opts.model}_${opts.lang.toUpperCase()}.xlsx`);
}
