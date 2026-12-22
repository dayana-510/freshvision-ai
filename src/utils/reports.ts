import { jsPDF } from 'jspdf';
import type { InspectionRecord } from '../types/inspection';
import { renderCompositeDataUrl } from './gradcam';

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvContent(records: InspectionRecord[]): string {
  const headers = [
    'Batch Code',
    'Timestamp',
    'File Name',
    'Produce Type',
    'Predicted Class',
    'Freshness',
    'Confidence (%)',
    'Quality Grade',
    'Shelf Life Estimate',
    'Resolution',
    'Visual Defects',
    'Storage Recommendation',
    'Inference Time (ms)',
    'Grad-CAM Colormap',
  ];

  const rows = records.map((r) => [
    r.batchCode,
    new Date(r.inspectedAt).toISOString(),
    r.fileName,
    r.produceType,
    r.predictedClass,
    r.freshness,
    r.confidence.toFixed(1),
    r.qualityGrade,
    r.shelfLifeEstimate,
    `${r.imageWidth}x${r.imageHeight}`,
    r.visualDefects.map((d) => `${d.category} (${d.severity}): ${d.observation}`).join(' | '),
    r.storageRecommendation,
    r.inferenceTimeMs,
    r.colormapUsed.toUpperCase(),
  ]);

  return [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
}

export function downloadCsvReport(records: InspectionRecord[], fileName?: string): void {
  if (!records.length) return;
  const csv = buildCsvContent(records);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName ?? `freshvision-inspection-report-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function downloadSinglePdfReport(record: InspectionRecord): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 16;
  const contentW = pageWidth - margin * 2;

  // Header band
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text('FreshVision AI', margin, 13);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  doc.text('Produce Freshness & Grad-CAM Quality Inspection Report', margin, 20);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(226, 232, 240);
  doc.text(`Batch ${record.batchCode}`, pageWidth - margin, 13, { align: 'right' });
  doc.text(new Date(record.inspectedAt).toLocaleString(), pageWidth - margin, 20, { align: 'right' });

  let y = 38;

  // Verdict summary banner
  const isFresh = record.freshness === 'Fresh';
  doc.setFillColor(isFresh ? 240 : 254, isFresh ? 253 : 242, isFresh ? 244 : 242);
  doc.setDrawColor(isFresh ? 187 : 254, isFresh ? 247 : 202, isFresh ? 208 : 202);
  doc.roundedRect(margin, y, contentW, 24, 2, 2, 'FD');

  doc.setTextColor(isFresh ? 21 : 185, isFresh ? 128 : 28, isFresh ? 61 : 28);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(`${record.predictedClass}  —  ${record.qualityGrade}`, margin + 6, y + 10);

  doc.setTextColor(51, 65, 85);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `Confidence: ${record.confidence.toFixed(1)}%   ·   Shelf life: ${record.shelfLifeEstimate}   ·   Resolution: ${record.imageWidth}×${record.imageHeight}px`,
    margin + 6,
    y + 18
  );

  y += 32;

  // Dual image showcase: Original + Grad-CAM Overlay
  const imgBoxW = (contentW - 6) / 2;
  const imgBoxH = imgBoxW * 0.72;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text('Original Input Specimen', margin, y);
  doc.text(`Grad-CAM Attention Overlay (${record.colormapUsed.toUpperCase()})`, margin + imgBoxW + 6, y);
  y += 3;

  try {
    doc.addImage(record.imageDataUrl, 'JPEG', margin, y, imgBoxW, imgBoxH);
  } catch {
    doc.setDrawColor(203, 213, 225);
    doc.rect(margin, y, imgBoxW, imgBoxH);
  }

  try {
    const compositeUrl = await renderCompositeDataUrl(
      record.imageDataUrl,
      record.gradCamRegions,
      record.colormapUsed,
      0.58
    );
    doc.addImage(compositeUrl, 'JPEG', margin + imgBoxW + 6, y, imgBoxW, imgBoxH);
  } catch {
    doc.setDrawColor(203, 213, 225);
    doc.rect(margin + imgBoxW + 6, y, imgBoxW, imgBoxH);
  }

  y += imgBoxH + 10;

  // Explainable AI summary
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text('Visual Explanation', margin, y);
  y += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  const expLines = doc.splitTextToSize(record.explanation, contentW);
  doc.text(expLines, margin, y);
  y += expLines.length * 4.8 + 6;

  // Top class probabilities horizontal bar chart
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text('Top Class Probability Distribution', margin, y);
  y += 6;

  const barMaxW = contentW - 76;
  for (const item of record.classProbabilities.slice(0, 5)) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);
    doc.text(item.className, margin, y + 3.2);

    doc.setFillColor(241, 245, 249);
    doc.rect(margin + 56, y, barMaxW, 4, 'F');
    const fillW = Math.max(1, (Math.min(100, item.probability) / 100) * barMaxW);
    doc.setFillColor(isFresh ? 4 : 185, isFresh ? 120 : 28, isFresh ? 87 : 28);
    doc.rect(margin + 56, y, fillW, 4, 'F');

    doc.setFont('helvetica', 'bold');
    doc.text(`${item.probability.toFixed(1)}%`, pageWidth - margin, y + 3.2, { align: 'right' });
    y += 7;
  }

  y += 4;

  // Visual defect findings
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text('Surface & Defect Observations', margin, y);
  y += 6;

  for (const defect of record.visualDefects) {
    if (y > 260) {
      doc.addPage();
      y = 20;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(30, 41, 59);
    doc.text(`${defect.category} · ${defect.severity}`, margin, y);
    y += 4.2;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    const obsLines = doc.splitTextToSize(defect.observation, contentW);
    doc.text(obsLines, margin, y);
    y += obsLines.length * 4.4 + 3;
  }

  y += 3;

  // Handling & Storage recommendation
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  const recLines = doc.splitTextToSize(record.storageRecommendation, contentW - 10);
  const boxH = recLines.length * 4.6 + 13;
  if (y + boxH > 280) {
    doc.addPage();
    y = 20;
  }
  doc.roundedRect(margin, y, contentW, boxH, 1.5, 1.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text('Recommended Action & Storage', margin + 5, y + 6);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(51, 65, 85);
  doc.text(recLines, margin + 5, y + 11.5);

  // Footer
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text(
    'FreshVision AI · Automated Produce Quality Inspection Log · Retain for traceability & inventory review.',
    margin,
    doc.internal.pageSize.getHeight() - 10
  );

  doc.save(`freshvision-${record.batchCode.toLowerCase()}.pdf`);
}

export function downloadBatchPdfReport(records: InspectionRecord[]): void {
  if (!records.length) return;
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 14;

  const freshCount = records.filter((r) => r.freshness === 'Fresh').length;
  const rottenCount = records.length - freshCount;
  const avgConf = records.reduce((s, r) => s + r.confidence, 0) / records.length;

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageW, 24, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('FreshVision AI — Batch Quality Inspection Ledger', margin, 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `Generated ${new Date().toLocaleString()}  ·  Total: ${records.length}  ·  Fresh: ${freshCount}  ·  Rotten: ${rottenCount}  ·  Avg Confidence: ${avgConf.toFixed(1)}%`,
    margin,
    18.5
  );

  let y = 33;
  const cols = [
    { label: 'Batch', x: margin, w: 26 },
    { label: 'Timestamp', x: margin + 26, w: 38 },
    { label: 'Specimen', x: margin + 64, w: 40 },
    { label: 'Freshness', x: margin + 104, w: 22 },
    { label: 'Conf.', x: margin + 126, w: 18 },
    { label: 'Grade', x: margin + 144, w: 20 },
    { label: 'Shelf Life', x: margin + 164, w: 36 },
    { label: 'Primary Recommendation', x: margin + 200, w: pageW - margin - 200 },
  ];

  const drawHeader = () => {
    doc.setFillColor(241, 245, 249);
    doc.rect(margin, y - 5, pageW - margin * 2, 7.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(51, 65, 85);
    for (const c of cols) {
      doc.text(c.label, c.x + 1.5, y);
    }
    y += 6.5;
  };

  drawHeader();

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);

  for (let i = 0; i < records.length; i++) {
    const r = records[i];
    if (y > pageH - 18) {
      doc.addPage();
      y = 20;
      drawHeader();
    }

    if (i % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(margin, y - 4, pageW - margin * 2, 7, 'F');
    }

    doc.setTextColor(15, 23, 42);
    doc.text(r.batchCode, cols[0].x + 1.5, y);
    doc.setTextColor(71, 85, 105);
    doc.text(new Date(r.inspectedAt).toLocaleString().slice(0, 20), cols[1].x + 1.5, y);
    doc.setTextColor(15, 23, 42);
    doc.text(r.predictedClass.slice(0, 22), cols[2].x + 1.5, y);

    if (r.freshness === 'Fresh') {
      doc.setTextColor(21, 128, 61);
    } else {
      doc.setTextColor(185, 28, 28);
    }
    doc.text(r.freshness, cols[3].x + 1.5, y);

    doc.setTextColor(15, 23, 42);
    doc.text(`${r.confidence.toFixed(1)}%`, cols[4].x + 1.5, y);
    doc.text(r.qualityGrade, cols[5].x + 1.5, y);
    doc.setTextColor(71, 85, 105);
    doc.text(r.shelfLifeEstimate.slice(0, 22), cols[6].x + 1.5, y);
    doc.text(r.storageRecommendation.slice(0, 48), cols[7].x + 1.5, y);

    y += 7;
  }

  doc.save(`freshvision-batch-report-${new Date().toISOString().slice(0, 10)}.pdf`);
}
