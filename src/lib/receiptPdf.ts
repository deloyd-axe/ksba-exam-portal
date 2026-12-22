import { jsPDF } from 'jspdf';
import { CONTACT_INFO } from '../data/courses';

export interface ResultReceiptInput {
  submissionRef: string;
  courseTitle: string;
  studentName: string;
  indexNumber: string;
  attemptNumber: number;
  maxAttempts?: number;
  totalAttempts?: number;
  bestPercentage?: number;
  isBestAttempt?: boolean;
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
  const marginX = 20;
  const contentW = pageW - marginX * 2;

  const [horizontalLogo, watermarkEmblem, footerEmblem] = await Promise.all([
    loadCompressedImage('/images/ksb-logo-horizontal.png', 520, 0.85, 1),
    loadCompressedImage('/images/ksb-logo-emblem.png', 420, 0.72, 0.05),
    loadCompressedImage('/images/ksb-logo-emblem.png', 180, 0.84, 1),
  ]);

  // Subtle centered KSB emblem watermark behind content
  if (watermarkEmblem) {
    const wmW = 92;
    const wmH = (watermarkEmblem.height / watermarkEmblem.width) * wmW;
    doc.addImage(
      watermarkEmblem.dataUrl,
      'JPEG',
      (pageW - wmW) / 2,
      (pageH - wmH) / 2 + 8,
      wmW,
      wmH,
      'ksb-wm',
      'FAST',
    );
  }

  // Top solid KSB Royal Blue accent stripe
  doc.setFillColor(0, 74, 173);
  doc.rect(0, 0, pageW, 5, 'F');

  // Masthead: Horizontal Logo left + Rounded Receipt Pill right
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

  const badgeLabel = 'OFFICIAL RESULT SLIP';
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  const badgeW = doc.getTextWidth(badgeLabel) + 9;
  doc.setFillColor(231, 239, 250);
  doc.roundedRect(pageW - marginX - badgeW, y + 0.5, badgeW, 6.2, 3.1, 3.1, 'F');
  doc.setTextColor(0, 74, 173);
  doc.text(badgeLabel, pageW - marginX - badgeW / 2, y + 4.8, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(92, 88, 79);
  doc.text(input.submissionRef, pageW - marginX, y + 11.5, { align: 'right' });

  // Course Headline
  y += 25;
  const attemptEyebrow = input.maxAttempts
    ? `ATTEMPT ${input.attemptNumber} OF ${input.maxAttempts}`
    : input.isBestAttempt && (input.totalAttempts ?? 0) > 1
      ? `ATTEMPT ${input.attemptNumber}  ·  PERSONAL BEST`
      : `ATTEMPT ${input.attemptNumber}`;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(0, 74, 173);
  doc.text(attemptEyebrow, marginX, y);

  y += 7;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(19);
  doc.setTextColor(21, 23, 28);
  const titleLines = doc.splitTextToSize(input.courseTitle, contentW) as string[];
  doc.text(titleLines, marginX, y);
  y += titleLines.length * 8 + 3;

  const submittedLabel = new Date(input.submittedAt).toLocaleString([], {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(92, 88, 79);
  doc.text(`Recorded ${submittedLabel}`, marginX, y);
  y += 9;

  // Focal Score Panel (rounded soft card with visual gauge bar)
  if (input.scoreVisible) {
    const pct = Math.max(0, Math.min(100, input.percentage));
    const accentRgb: [number, number, number] =
      pct >= 70 ? [31, 122, 77] : pct >= 50 ? [0, 74, 173] : [179, 38, 30];
    const softRgb: [number, number, number] =
      pct >= 70 ? [237, 249, 240] : pct >= 50 ? [236, 242, 252] : [253, 240, 239];
    const cardH = 38;

    doc.setFillColor(...softRgb);
    doc.roundedRect(marginX, y, contentW, cardH, 5, 5, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.8);
    doc.setTextColor(92, 88, 79);
    doc.text('FINAL SCORE', marginX + 8, y + 9);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(34);
    doc.setTextColor(21, 23, 28);
    const scoreStr = String(input.score);
    doc.text(scoreStr, marginX + 8, y + 23.5);

    const scoreW = doc.getTextWidth(scoreStr);
    doc.setFontSize(15);
    doc.setTextColor(92, 88, 79);
    doc.text(`/ ${input.totalQuestions}`, marginX + 10 + scoreW, y + 23.5);

    // Percentage pill on the right
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(...accentRgb);
    doc.text(`${pct}%`, pageW - marginX - 8, y + 20.5, { align: 'right' });

    const tierLabel = pct >= 70 ? 'Distinction band' : pct >= 50 ? 'Pass band' : 'Review advised';
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text(tierLabel.toUpperCase(), pageW - marginX - 8, y + 25.5, { align: 'right' });

    // Visual score gauge bar
    const barX = marginX + 8;
    const barY = y + 30.5;
    const barW = contentW - 16;
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(barX, barY, barW, 2.8, 1.4, 1.4, 'F');
    doc.setFillColor(...accentRgb);
    doc.roundedRect(barX, barY, Math.max(2.8, (barW * pct) / 100), 2.8, 1.4, 1.4, 'F');

    y += cardH + 8;
  } else {
    const cardH = 24;
    doc.setFillColor(246, 247, 249);
    doc.roundedRect(marginX, y, contentW, cardH, 5, 5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(21, 23, 28);
    doc.text('Submission Recorded — Pending Score Release', marginX + 8, y + 11);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(92, 88, 79);
    doc.text(
      'Your answers are saved securely. Grades will appear in Results Lookup once released.',
      marginX + 8,
      y + 17.5,
    );
    y += cardH + 8;
  }

  // Two-column Student & Session Record Grid (rounded neutral tiles)
  const cells: Array<[string, string, boolean?]> = [
    ['STUDENT NAME', input.studentName],
    ['REFERENCE NUMBER', input.indexNumber || '—'],
    ['ATTEMPT', `Attempt ${input.attemptNumber}${input.maxAttempts ? ` of ${input.maxAttempts}` : ''}`],
    ['TIME TAKEN', input.durationUsedLabel],
    ['QUESTIONS ANSWERED', `${input.answeredCount} of ${input.totalQuestions}`],
    ['RECEIPT ID', input.submissionRef, true],
  ];

  const colGap = 5;
  const rowGap = 5;
  const tileW = (contentW - colGap) / 2;
  const tileH = 19;

  for (let i = 0; i < cells.length; i += 1) {
    const [label, value, highlight] = cells[i];
    const col = i % 2;
    const row = Math.floor(i / 2);
    const tx = marginX + col * (tileW + colGap);
    const ty = y + row * (tileH + rowGap);

    doc.setFillColor(246, 247, 249);
    doc.roundedRect(tx, ty, tileW, tileH, 3.5, 3.5, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(92, 88, 79);
    doc.text(label, tx + 5.5, ty + 6.8);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    if (highlight) doc.setTextColor(0, 74, 173);
    else doc.setTextColor(21, 23, 28);
    const fitted = doc.splitTextToSize(value, tileW - 11) as string[];
    doc.text(fitted[0] ?? value, tx + 5.5, ty + 13.5);
  }

  y += Math.ceil(cells.length / 2) * (tileH + rowGap) + 4;

  // Optional Personal Best / Attempts Highlight Strip
  if (input.scoreVisible && typeof input.bestPercentage === 'number' && (input.totalAttempts ?? 0) > 1) {
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(225, 230, 238);
    doc.setLineWidth(0.3);
    doc.roundedRect(marginX, y, contentW, 13, 3.5, 3.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(63, 61, 56);
    doc.text(
      `Practice record on this course: ${input.totalAttempts} attempts taken`,
      marginX + 5.5,
      y + 8,
    );
    doc.setTextColor(0, 74, 173);
    doc.text(`Personal best: ${input.bestPercentage}%`, pageW - marginX - 5.5, y + 8, {
      align: 'right',
    });
  }

  // Footer band with KSB emblem & Office of the 6th KSBSA Vice President (unchanged)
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
