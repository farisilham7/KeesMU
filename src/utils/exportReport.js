import ExcelJS from 'exceljs';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatRupiah } from './formatRupiah';

const getTypeLabel = (type) => {
  if (type === 'income') return 'Pemasukan';
  if (type === 'expense') return 'Pengeluaran';
  return 'Transfer';
};

/**
 * Export laporan keuangan ke file Excel (.xlsx) dengan styling profesional siap cetak
 */
export const exportToExcel = async ({
  transactions,
  getWalletName,
  periodLabel,
  walletLabel,
  totalIncome,
  totalExpense,
  displayedBalance,
  userName,
}) => {
  if (!transactions || transactions.length === 0) {
    alert('Tidak ada data transaksi untuk diekspor.');
    return;
  }

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'KeesMU';
  workbook.created = new Date();

  const sheetName = `${walletLabel} ${periodLabel}`.slice(0, 31);
  const sheet = workbook.addWorksheet(sheetName, {
    pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1 },
  });

  // Atur lebar kolom agar tidak ada teks terpotong
  sheet.columns = [
    { key: 'tanggal', width: 14 },
    { key: 'tipe', width: 14 },
    { key: 'kategori', width: 20 },
    { key: 'dompet', width: 22 },
    { key: 'catatan', width: 32 },
    { key: 'nominal', width: 20 },
  ];

  // === 1. HEADER BRAND KEESMU (Baris 1-2) ===
  sheet.mergeCells('A1:D1');
  sheet.getCell('A1').value = 'KeesMU';
  sheet.getCell('A1').font = { name: 'Calibri', size: 18, bold: true, color: { argb: 'FFE8DCC8' } };
  sheet.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F2A44' } };
  sheet.getCell('A1').alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

  sheet.mergeCells('E1:F2');
  sheet.getCell('E1').value = userName || '';
  sheet.getCell('E1').font = { name: 'Calibri', size: 11, color: { argb: 'FFE8DCC8' } };
  sheet.getCell('E1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F2A44' } };
  sheet.getCell('E1').alignment = { vertical: 'middle', horizontal: 'right', indent: 1 };

  sheet.mergeCells('A2:D2');
  sheet.getCell('A2').value = `Laporan Keuangan — ${periodLabel} (${walletLabel})`;
  sheet.getCell('A2').font = { name: 'Calibri', size: 11, color: { argb: 'FFE8DCC8' } };
  sheet.getCell('A2').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F2A44' } };
  sheet.getCell('A2').alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

  sheet.getRow(1).height = 28;
  sheet.getRow(2).height = 20;

  // === 2. RINGKASAN PERIODE INI (Baris 4-6) ===
  sheet.getRow(3).height = 10;
  sheet.mergeCells('A4:F4');
  const summaryTitle = sheet.getCell('A4');
  summaryTitle.value = 'Ringkasan Periode Ini';
  summaryTitle.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FF1F2A44' } };
  summaryTitle.alignment = { vertical: 'middle', horizontal: 'left' };
  sheet.getRow(4).height = 22;

  const summaryHeaders = [
    { range: 'A5:B5', label: 'Saldo' },
    { range: 'C5:C5', label: 'Total Pemasukan' },
    { range: 'D5:D5', label: 'Total Pengeluaran' },
    { range: 'E5:F5', label: 'Jumlah Transaksi' },
  ];

  const thinBorder = {
    top: { style: 'thin', color: { argb: 'FFD6C7B2' } },
    left: { style: 'thin', color: { argb: 'FFD6C7B2' } },
    bottom: { style: 'thin', color: { argb: 'FFD6C7B2' } },
    right: { style: 'thin', color: { argb: 'FFD6C7B2' } },
  };

  summaryHeaders.forEach(({ range, label }) => {
    const [start, end] = range.split(':');
    if (start !== end) sheet.mergeCells(range);
    const cell = sheet.getCell(start);
    cell.value = label;
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF1F2A44' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFC6A75E' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
    cell.border = thinBorder;
  });
  sheet.getRow(5).height = 22;

  const summaryValues = [
    { range: 'A6:B6', val: formatRupiah(displayedBalance), color: 'FF1F2A44' },
    { range: 'C6:C6', val: `+${formatRupiah(totalIncome)}`, color: 'FF059669' },
    { range: 'D6:D6', val: `-${formatRupiah(totalExpense)}`, color: 'FFE11D48' },
    { range: 'E6:F6', val: `${transactions.length} transaksi`, color: 'FF1F2A44' },
  ];

  summaryValues.forEach(({ range, val, color }) => {
    const [start, end] = range.split(':');
    if (start !== end) sheet.mergeCells(range);
    const cell = sheet.getCell(start);
    cell.value = val;
    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: color } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFBF9F5' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
    cell.border = thinBorder;
  });
  sheet.getRow(6).height = 24;

  // === 3. DETAIL RIWAYAT TRANSAKSI (Baris 8+) ===
  sheet.getRow(7).height = 12;
  sheet.mergeCells('A8:F8');
  const detailTitle = sheet.getCell('A8');
  detailTitle.value = 'Detail Riwayat Transaksi';
  detailTitle.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FF1F2A44' } };
  detailTitle.alignment = { vertical: 'middle', horizontal: 'left' };
  sheet.getRow(8).height = 22;

  const headerRow = sheet.getRow(9);
  headerRow.values = ['Tanggal', 'Tipe', 'Kategori', 'Dompet', 'Catatan', 'Nominal'];
  headerRow.height = 22;
  headerRow.eachCell((cell, colNumber) => {
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFE8DCC8' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F2A44' } };
    cell.alignment = {
      vertical: 'middle',
      horizontal: colNumber === 6 ? 'right' : 'left',
      indent: 1,
    };
    cell.border = thinBorder;
  });

  transactions.forEach((t, idx) => {
    const row = sheet.addRow([
      t.transaction_date,
      getTypeLabel(t.type),
      t.type === 'transfer' ? 'Transfer Dompet' : t.categories?.name || 'Kategori',
      t.type === 'transfer'
        ? `${getWalletName(t.wallet_id)} → ${getWalletName(t.transfer_to_wallet_id)}`
        : getWalletName(t.wallet_id),
      t.note || '-',
      `${t.type === 'income' ? '+' : t.type === 'expense' ? '-' : ''}${formatRupiah(t.amount)}`,
    ]);

    const isEven = idx % 2 === 1;
    const bgColor = isEven ? 'FFF3EFE8' : 'FFFFFFFF';
    const amountColor =
      t.type === 'income'
        ? 'FF059669'
        : t.type === 'expense'
        ? 'FFE11D48'
        : 'FF4F46E5';

    row.height = 20;
    row.eachCell((cell, colNumber) => {
      cell.font = {
        name: 'Calibri',
        size: 10,
        bold: colNumber === 6,
        color: { argb: colNumber === 6 ? amountColor : 'FF1F2A44' },
      };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgColor } };
      cell.alignment = {
        vertical: 'middle',
        horizontal: colNumber === 6 ? 'right' : 'left',
        indent: 1,
      };
      cell.border = thinBorder;
    });
  });

  // Footer kecil di bawah tabel
  sheet.addRow([]);
  const footerRow = sheet.addRow([
    `Dicetak dari KeesMU (kees-mu.vercel.app) — ${new Date().toLocaleDateString('id-ID')}`,
  ]);
  sheet.mergeCells(`A${footerRow.number}:F${footerRow.number}`);
  footerRow.getCell(1).font = { name: 'Calibri', size: 9, italic: true, color: { argb: 'FF6B7280' } };
  footerRow.getCell(1).alignment = { horizontal: 'center' };

  // Generate & Download .xlsx
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeName = `KeesMU_${walletLabel}_${periodLabel}`
    .replace(/\s+/g, '_')
    .toLowerCase();

  link.href = url;
  link.setAttribute('download', `${safeName}.xlsx`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

/**
 * Export laporan ringkasan & tabel transaksi ke file PDF
 */
export const exportToPDF = ({
  transactions,
  getWalletName,
  periodLabel,
  walletLabel,
  totalIncome,
  totalExpense,
  displayedBalance,
  userName,
}) => {
  if (!transactions || transactions.length === 0) {
    alert('Tidak ada data transaksi untuk diekspor.');
    return;
  }

  const doc = new jsPDF();

  // Header Brand KeesMU
  doc.setFillColor(31, 42, 68);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(232, 220, 200);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('KeesMU', 14, 14);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Laporan Keuangan — ${periodLabel} (${walletLabel})`, 14, 21);

  if (userName) {
    doc.text(String(userName), 196, 17, { align: 'right' });
  }

  // Ringkasan Keuangan
  doc.setTextColor(31, 42, 68);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('Ringkasan Periode Ini', 14, 38);

  autoTable(doc, {
    startY: 42,
    head: [['Saldo', 'Total Pemasukan', 'Total Pengeluaran', 'Jumlah Transaksi']],
    body: [
      [
        formatRupiah(displayedBalance),
        `+${formatRupiah(totalIncome)}`,
        `-${formatRupiah(totalExpense)}`,
        `${transactions.length} transaksi`,
      ],
    ],
    theme: 'grid',
    headStyles: {
      fillColor: [198, 167, 94],
      textColor: [31, 42, 68],
      fontStyle: 'bold',
    },
    styles: {
      fontSize: 9.5,
      halign: 'center',
    },
  });

  // Tabel Detail Transaksi
  const tableStartY = doc.lastAutoTable.finalY + 10;
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('Detail Riwayat Transaksi', 14, tableStartY - 3);

  const tableRows = transactions.map((t) => [
    t.transaction_date,
    getTypeLabel(t.type),
    t.type === 'transfer' ? 'Transfer Dompet' : t.categories?.name || 'Kategori',
    t.type === 'transfer'
      ? `${getWalletName(t.wallet_id)} -> ${getWalletName(t.transfer_to_wallet_id)}`
      : getWalletName(t.wallet_id),
    t.note || '-',
    `${t.type === 'income' ? '+' : t.type === 'expense' ? '-' : ''}${formatRupiah(t.amount)}`,
  ]);

  autoTable(doc, {
    startY: tableStartY,
    head: [['Tanggal', 'Tipe', 'Kategori', 'Dompet', 'Catatan', 'Nominal']],
    body: tableRows,
    theme: 'striped',
    headStyles: {
      fillColor: [31, 42, 68],
      textColor: [232, 220, 200],
      fontSize: 8.5,
    },
    styles: {
      fontSize: 8,
      cellPadding: 2.5,
    },
    columnStyles: {
      5: { halign: 'right', fontStyle: 'bold' },
    },
  });

  // Footer
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);
    doc.text(
      `Dicetak dari KeesMU (kees-mu.vercel.app) — Halaman ${i} dari ${pageCount}`,
      105,
      290,
      { align: 'center' }
    );
  }

  const safeName = `KeesMU_${walletLabel}_${periodLabel}`
    .replace(/\s+/g, '_')
    .toLowerCase();
  doc.save(`${safeName}.pdf`);
};