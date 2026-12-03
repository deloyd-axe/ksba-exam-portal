import { jsPDF } from 'jspdf';
import { CONTACT_INFO } from '../data/courses';

export interface ResultReceiptInput {
  submissionRef: string;
  courseTitle: string;
  studentName: string;
  indexNumber: string;
  attemptNumber: number;
  maxAttempts?: number;
  answeredCount: number;
  totalQuestions: number;
  durationUsedLabel: string;
  submittedAt: number;
  scoreVisible: boolean;
  score: number;
  percentage: number;
}

interface LoadedRaster {
  dataUrl: string;
  width: number;
  height: number;
}

function loadCompressedImage(
  src: string,
  maxWidth: number,
  quality = 0.85,
  alpha = 1,
): Promise<LoadedRaster | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const scale = Math.min(1, maxWidth / img.naturalWidth);
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(null);
        return;
      }
      // Composite onto white so JPEG compression keeps the PDF compact (~35-55 KB).
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = alpha;
      ctx.drawImage(img, 0, 0, w, h);
      resolve({
        dataUrl: canvas.toDataURL('image/jpeg', quality),
        width: w,
        height: h,
      });
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function downloadResultReceiptPdf(input: ResultReceiptInput): Promise<void> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageW = 210;
  const pageH = 297;
  const marginX = 22;
  const contentW = pageW - marginX * 2;

  const [horizontalLogo, watermarkEmblem, footerEmblem] = await Promise.all([
    loadCompressedImage('/images/ksb-logo-horizontal.png', 520, 0.85, 1),
    loadCompressedImage('/images/ksb-logo-emblem.png', 420, 0.72, 0.06),
    loadCompressedImage('/images/ksb-logo-emblem.png', 180, 0.84, 1),
  ]);

  // Subtle centered KSB emblem watermark behind content
  if (watermarkEmblem) {
    const wmW = 96;
    const wmH = (watermarkEmblem.height / watermarkEmblem.width) * wmW;
    doc.addImage(
      watermarkEmblem.dataUrl,
      'JPEG',
      (pageW - wmW) / 2,
      (pageH - wmH) / 2 + 6,
      wmW,
      wmH,
      'ksb-wm',
      'FAST',
    );
  }

  // Top solid KSB Royal Blue accent stripe
  doc.setFillColor(0, 74, 173);
  doc.rect(0, 0, pageW, 5, 'F');

  // Header: KSB Horizontal Logo left + Receipt Label & Reference right
  let y = 18;
  if (horizontalLogo) {
    const logoH = 11.5;
    const logoW = (horizontalLogo.width / horizontalLogo.height) * logoH;
    doc.addImage(horizontalLogo.dataUrl, 'JPEG', marginX, y, logoW, logoH, 'ksb-logo', 'MEDIUM');
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(0, 74, 173);
    doc.text('KNUST SCHOOL OF BUSINESS', marginX, y + 7);
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(0, 74, 173);
  doc.text('RESULT RECEIPT', pageW - marginX, y + 4.5, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(110, 108, 100);
  doc.text(input.submissionRef, pageW - marginX, y + 10, { align: 'right' });

  y += 20;
  doc.setDrawColor(230, 232, 236);
  doc.setLineWidth(0.3);
  doc.line(marginX, y, pageW - marginX, y);

  // Course Title & Attempt Label
  y += 13;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(0, 74, 173);
  const attemptHeader = input.maxAttempts
    ? `ATTEMPT ${input.attemptNumber} OF ${input.maxAttempts}`
    : `ATTEMPT ${input.attemptNumber}`;
  doc.text(attemptHeader, marginX, y);

  y += 7;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(26, 25, 23);
  const titleLines = doc.splitTextToSize(input.courseTitle, contentW) as string[];
  doc.text(titleLines, marginX, y);
  y += titleLines.length * 7 + 8;

  // Score Readout
  if (input.scoreVisible) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(34);
    doc.setTextColor(26, 25, 23);
    const scoreStr = String(input.score);
    doc.text(scoreStr, marginX, y + 4);

    const scoreWidth = doc.getTextWidth(scoreStr);
    doc.setFontSize(18);
    doc.setTextColor(110, 108, 100);
    const totalStr = ` / ${input.totalQuestions}`;
    doc.text(totalStr, marginX + scoreWidth, y + 4);

    const totalWidth = doc.getTextWidth(totalStr);
    doc.setFontSize(18);
    doc.setTextColor(0, 74, 173);
    doc.text(`${input.percentage}%`, marginX + scoreWidth + totalWidth + 6, y + 4);
    y += 16;
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(78, 76, 71);
    doc.text('Submission Recorded — Pending Score Release', marginX, y + 2);
    y += 12;
  }

  // Details Table (mirrors screen rows cleanly with crisp hairlines)
  const submittedLabel = new Date(input.submittedAt).toLocaleString([], {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const rows: Array<[string, string, boolean?]> = [
    ['Name', input.studentName],
    ['Reference Number', input.indexNumber || '—'],
    ['Receipt ID', input.submissionRef, true],
    ['Attempt', `Attempt ${input.attemptNumber}`],
    ['Questions Answered', `${input.answeredCount} / ${input.totalQuestions}`],
    ['Time Taken', input.durationUsedLabel],
    ['Submitted', submittedLabel],
  ];

  doc.setDrawColor(230, 232, 236);
  doc.setLineWidth(0.3);
  doc.line(marginX, y, pageW - marginX, y);

  for (const [label, value, highlight] of rows) {
    y += 10.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(110, 108, 100);
    doc.text(label, marginX, y);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    if (highlight) {
      doc.setTextColor(0, 74, 173);
    } else {
      doc.setTextColor(26, 25, 23);
    }
    doc.text(value, pageW - marginX, y, { align: 'right' });

    y += 4.5;
    doc.setDrawColor(238, 239, 242);
    doc.setLineWidth(0.25);
    doc.line(marginX, y, pageW - marginX, y);
  }

  // Footer band with KSB emblem & Office of the 6th KSBSA Vice President
  const footerY = pageH - 28;
  doc.setDrawColor(230, 232, 236);
  doc.setLineWidth(0.3);
  doc.line(marginX, footerY, pageW - marginX, footerY);

  let textOffsetX = marginX;
  if (footerEmblem) {
    const embH = 11;
    const embW = (footerEmblem.width / footerEmblem.height) * embH;
    doc.addImage(footerEmblem.dataUrl, 'JPEG', marginX, footerY + 5, embW, embH, 'ksb-emb', 'MEDIUM');
    textOffsetX = marginX + embW + 4;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(26, 25, 23);
  doc.text("KNUST School of Business Students' Association (KSBSA)", textOffsetX, footerY + 9.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(110, 108, 100);
  doc.text('Office of the 6th KSBSA Vice President · Mr. Collins Amoah', textOffsetX, footerY + 14.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(110, 108, 100);
  doc.text(CONTACT_INFO.whatsappDisplay, pageW - marginX, footerY + 9.5, { align: 'right' });
  doc.text(CONTACT_INFO.email, pageW - marginX, footerY + 14.5, { align: 'right' });

  // Quiet clickable developer imprint tucked above the bottom edge bar
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(156, 160, 168);
  const creditLabel = 'Ewoke Lenny Bryan · Gar AI Labs';
  const creditPrefix = 'Developed & maintained by ';
  const creditW = doc.getTextWidth(creditLabel);
  const prefixW = doc.getTextWidth(creditPrefix);
  const creditX = pageW - marginX - creditW;
  doc.text(creditPrefix, creditX - prefixW, footerY + 21);
  doc.textWithLink(creditLabel, creditX, footerY + 21, {
    url: 'https://www.garailabs.tech/projects/ksbsa',
  });

  // Bottom solid KSB blue edge stripe
  doc.setFillColor(0, 74, 173);
  doc.rect(0, pageH - 3, pageW, 3, 'F');

  const safeRef = input.submissionRef.replace(/[^A-Za-z0-9-_]/g, '');
  doc.save(`${safeRef || 'ksbsa-result'}-receipt.pdf`);
}
