import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  FF_BUCKET_META,
  formatDateID,
  formatIDR,
  resolveFFMethodMeta,
  resolveFFSplit,
} from '../data/financeConfig';
import { buildCategoryBreakdown } from '../components/Charts';
import type {
  AiSummaryRecord,
  FFBucketSplit,
  TransactionRecord,
  UserProfile,
} from '../types/finance';

export interface MonthlyExportInput {
  monthKey: string; // YYYY-MM
  monthLabel: string;
  profile: UserProfile;
  transactions: TransactionRecord[];
}

export { formatMonthLabelID } from '../data/financeConfig';

export function downloadMonthlySpreadsheet({
  monthKey,
  monthLabel,
  profile,
  transactions,
}: MonthlyExportInput) {
  const incomeList = transactions.filter((t) => t.type === 'income');
  const expenseList = transactions.filter((t) => t.type === 'expense');
  const totalIncome = incomeList.reduce((acc, t) => acc + t.amount, 0);
  const totalExpense = expenseList.reduce((acc, t) => acc + t.amount, 0);
  const balance = totalIncome - totalExpense;
  const methodMeta = resolveFFMethodMeta(profile.ffMethodId);
  const incomeBreakdown = buildCategoryBreakdown(transactions, 'income');
  const expenseBreakdown = buildCategoryBreakdown(transactions, 'expense');

  const wb = XLSX.utils.book_new();

  // Sheet 1: Ringkasan
  const summaryRows: Array<Array<string | number>> = [
    ['diglet.id — Laporan Keuangan Bulanan'],
    ['Periode', monthLabel],
    ['Pemilik Akun', profile.username],
    ['Skema Financial Freedom', methodMeta.name],
    [],
    ['Ringkasan Arus Kas', 'Nominal (IDR)'],
    ['Total Pemasukan', totalIncome],
    ['Total Pengeluaran', totalExpense],
    ['Saldo Bersih Bulan Ini', balance],
    [],
    ['Sumber Pemasukan Terbesar', 'Nominal (IDR)', 'Persentase (%)'],
    ...incomeBreakdown.items.map((item) => [
      item.category,
      item.amount,
      Number(item.percent.toFixed(1)),
    ]),
    [],
    ['Pos Pengeluaran Terbesar', 'Nominal (IDR)', 'Persentase (%)'],
    ...expenseBreakdown.items.map((item) => [
      item.category,
      item.amount,
      Number(item.percent.toFixed(1)),
    ]),
  ];
  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  wsSummary['!cols'] = [{ wch: 34 }, { wch: 20 }, { wch: 16 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Ringkasan');

  // Sheet 2: Pemasukan
  const incomeRows: Array<Array<string | number>> = [
    ['Tanggal', 'Sumber Pemasukan', 'Keterangan Detail', 'Nominal (IDR)'],
    ...incomeList.map((t) => [t.date, t.category, t.note, t.amount]),
    [],
    ['Total Pemasukan', '', '', totalIncome],
  ];
  const wsIncome = XLSX.utils.aoa_to_sheet(incomeRows);
  wsIncome['!cols'] = [{ wch: 14 }, { wch: 24 }, { wch: 40 }, { wch: 18 }];
  XLSX.utils.book_append_sheet(wb, wsIncome, 'Pemasukan');

  // Sheet 3: Pengeluaran
  const expenseRows: Array<Array<string | number>> = [
    ['Tanggal', 'Jenis Pengeluaran', 'Keterangan Detail', 'Pos Financial Freedom', 'Nominal (IDR)'],
    ...expenseList.map((t) => [
      t.date,
      t.category,
      t.note,
      t.ffBucket !== 'income' ? FF_BUCKET_META[t.ffBucket]?.label || t.ffBucket : 'Pengeluaran',
      t.amount,
    ]),
    [],
    ['Total Pengeluaran', '', '', '', totalExpense],
  ];
  const wsExpense = XLSX.utils.aoa_to_sheet(expenseRows);
  wsExpense['!cols'] = [{ wch: 14 }, { wch: 24 }, { wch: 38 }, { wch: 24 }, { wch: 18 }];
  XLSX.utils.book_append_sheet(wb, wsExpense, 'Pengeluaran');

  // Sheet 4: Semua Transaksi
  const allRows: Array<Array<string | number>> = [
    ['Tanggal', 'Tipe', 'Kategori / Sumber', 'Keterangan Detail', 'Pos Financial Freedom', 'Nominal (IDR)'],
    ...transactions.map((t) => [
      t.date,
      t.type === 'income' ? 'Pemasukan' : 'Pengeluaran',
      t.category,
      t.note,
      t.type === 'income'
        ? 'Dana Masuk'
        : t.ffBucket !== 'income'
        ? FF_BUCKET_META[t.ffBucket]?.label || t.ffBucket
        : 'Pengeluaran',
      t.type === 'income' ? t.amount : -t.amount,
    ]),
  ];
  const wsAll = XLSX.utils.aoa_to_sheet(allRows);
  wsAll['!cols'] = [{ wch: 14 }, { wch: 14 }, { wch: 24 }, { wch: 38 }, { wch: 24 }, { wch: 18 }];
  XLSX.utils.book_append_sheet(wb, wsAll, 'Semua Transaksi');

  XLSX.writeFile(wb, `diglet-id-keuangan-${monthKey}.xlsx`);
}

export function downloadMonthlyCSV({
  monthKey,
  transactions,
}: Pick<MonthlyExportInput, 'monthKey' | 'transactions'>) {
  const headers = ['Tanggal', 'Tipe', 'Kategori', 'Keterangan Detail', 'Pos Financial Freedom', 'Nominal'];
  const escapeCsv = (val: string | number) => {
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };
  const lines = [
    headers.map(escapeCsv).join(','),
    ...transactions.map((t) =>
      [
        t.date,
        t.type === 'income' ? 'Pemasukan' : 'Pengeluaran',
        t.category,
        t.note,
        t.type === 'income'
          ? 'Dana Masuk'
          : t.ffBucket !== 'income'
          ? FF_BUCKET_META[t.ffBucket]?.label || t.ffBucket
          : 'Pengeluaran',
        t.amount,
      ]
        .map(escapeCsv)
        .join(',')
    ),
  ];

  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `diglet-id-keuangan-${monthKey}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export interface PdfExportInput extends MonthlyExportInput {
  aiAnalysis: Pick<
    AiSummaryRecord,
    'headline' | 'summaryText' | 'topInsight' | 'ffAdvice' | 'savingTip' | 'futureRoadmap'
  >;
}

export function downloadAiFinancialFreedomPdf({
  monthKey,
  monthLabel,
  profile,
  transactions,
  aiAnalysis,
}: PdfExportInput) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 16;
  const contentWidth = pageWidth - marginX * 2;

  const incomeList = transactions.filter((t) => t.type === 'income');
  const expenseList = transactions.filter((t) => t.type === 'expense');
  const totalIncome = incomeList.reduce((acc, t) => acc + t.amount, 0);
  const totalExpense = expenseList.reduce((acc, t) => acc + t.amount, 0);
  const balance = totalIncome - totalExpense;
  const methodMeta = resolveFFMethodMeta(profile.ffMethodId);
  const split = resolveFFSplit(profile);

  // Header Banner (Sky Blue)
  doc.setFillColor(2, 132, 199); // sky-600
  doc.rect(0, 0, pageWidth, 34, 'F');
  doc.setFillColor(56, 189, 248); // sky-400 subtle strip
  doc.rect(0, 32, pageWidth, 2.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text('diglet.id — Analisis AI & Rencana Financial Freedom', marginX, 15);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(
    `Periode: ${monthLabel}   |   Akun: ${profile.username}   |   Skema: ${methodMeta.shortRatio}`,
    marginX,
    24
  );

  let cursorY = 44;

  // Cashflow Summary Table
  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX },
    head: [['Ringkasan Arus Kas', 'Jumlah Catatan', 'Total Nominal']],
    body: [
      ['Total Pemasukan', `${incomeList.length} transaksi`, formatIDR(totalIncome)],
      ['Total Pengeluaran', `${expenseList.length} transaksi`, formatIDR(totalExpense)],
      ['Saldo Bersih Bulan Ini', `${transactions.length} transaksi`, formatIDR(balance)],
    ],
    theme: 'grid',
    headStyles: { fillColor: [14, 165, 233], textColor: 255, fontStyle: 'bold', fontSize: 9.5 },
    bodyStyles: { fontSize: 9.5, textColor: [30, 41, 59] },
    columnStyles: {
      2: { halign: 'right', fontStyle: 'bold' },
    },
  });

  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 9;

  // Helper to render narrative AI blocks cleanly with page-break safety
  const ensureSpace = (neededMm: number) => {
    const pageHeight = doc.internal.pageSize.getHeight();
    if (cursorY + neededMm > pageHeight - 18) {
      doc.addPage();
      cursorY = 18;
    }
  };

  const writeSection = (title: string, body: string, accentRgb: [number, number, number]) => {
    const lines = doc.splitTextToSize(body.trim() || '-', contentWidth - 8);
    const blockHeight = 12 + lines.length * 4.8;
    ensureSpace(blockHeight);

    doc.setFillColor(240, 249, 255);
    doc.roundedRect(marginX, cursorY, contentWidth, blockHeight, 2.5, 2.5, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(accentRgb[0], accentRgb[1], accentRgb[2]);
    doc.text(title, marginX + 4, cursorY + 6.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    doc.text(lines, marginX + 4, cursorY + 12);

    cursorY += blockHeight + 5;
  };

  // AI Headline
  ensureSpace(16);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(15, 23, 42);
  const headlineLines = doc.splitTextToSize(aiAnalysis.headline, contentWidth);
  doc.text(headlineLines, marginX, cursorY);
  cursorY += headlineLines.length * 5.8 + 4;

  writeSection('1. Ringkasan Kondisi Keuangan Bulan Ini', aiAnalysis.summaryText, [3, 105, 161]);
  writeSection(
    '2. Analisis Sumber Pemasukan & Pos Pengeluaran Terbesar',
    aiAnalysis.topInsight,
    [14, 116, 144]
  );
  writeSection(
    `3. Evaluasi Target Financial Freedom (${methodMeta.name})`,
    aiAnalysis.ffAdvice,
    [5, 150, 105]
  );
  writeSection(
    '4. Strategi Mencapai Financial Freedom & Saran Ke Depannya',
    `${aiAnalysis.futureRoadmap || ''}\n\nTips Praktis: ${aiAnalysis.savingTip}`.trim(),
    [2, 132, 199]
  );

  // Financial Freedom Target vs Actual Table
  ensureSpace(45);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('Perbandingan Target Alokasi vs Realisasi Aktual', marginX, cursorY + 2);
  cursorY += 5;

  const ffRows = (Object.keys(FF_BUCKET_META) as Array<keyof FFBucketSplit>)
    .map((bucket) => {
      const pct = split[bucket];
      const actual = expenseList
        .filter((t) => t.ffBucket === bucket)
        .reduce((acc, t) => acc + t.amount, 0);
      if (pct === 0 && actual === 0) return null;
      const target = Math.round((totalIncome * pct) / 100);
      const diff = target - actual;
      return [
        FF_BUCKET_META[bucket].label,
        `${pct}%`,
        formatIDR(target),
        formatIDR(actual),
        diff >= 0 ? `Sisa ${formatIDR(diff)}` : `Lebih ${formatIDR(Math.abs(diff))}`,
      ];
    })
    .filter((row): row is string[] => row !== null);

  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX },
    head: [['Pos Dana', 'Porsi', 'Target Ideal', 'Tercatat', 'Selisih']],
    body: ffRows,
    theme: 'striped',
    headStyles: { fillColor: [2, 132, 199], textColor: 255, fontSize: 9 },
    bodyStyles: { fontSize: 8.8, textColor: [30, 41, 59] },
    columnStyles: {
      1: { halign: 'center' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
    },
  });

  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  // Top Categories Breakdown Table
  const expBreakdown = buildCategoryBreakdown(transactions, 'expense');
  if (expBreakdown.items.length > 0) {
    ensureSpace(40);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('Rincian Kategori Pengeluaran Terbesar', marginX, cursorY);
    cursorY += 4;

    autoTable(doc, {
      startY: cursorY,
      margin: { left: marginX, right: marginX },
      head: [['Kategori Pengeluaran', 'Jumlah Transaksi', 'Persentase', 'Total Nominal']],
      body: expBreakdown.items.map((i) => [
        i.category,
        `${i.count}x`,
        `${i.percent.toFixed(1)}%`,
        formatIDR(i.amount),
      ]),
      theme: 'grid',
      headStyles: { fillColor: [56, 189, 248], textColor: [15, 23, 42], fontSize: 9 },
      bodyStyles: { fontSize: 8.8, textColor: [30, 41, 59] },
      columnStyles: {
        1: { halign: 'center' },
        2: { halign: 'right' },
        3: { halign: 'right' },
      },
    });
  }

  // Footer with page numbers & date
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `diglet.id Digital Wallet · Dibuat pada ${formatDateID(new Date().toISOString().slice(0, 10))}`,
      marginX,
      doc.internal.pageSize.getHeight() - 8
    );
    doc.text(
      `Halaman ${p} dari ${totalPages}`,
      pageWidth - marginX,
      doc.internal.pageSize.getHeight() - 8,
      { align: 'right' }
    );
  }

  doc.save(`diglet-id-analisis-ai-${monthKey}.pdf`);
}
