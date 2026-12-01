import { useEffect, useMemo, useState } from 'react';

interface ExamWatermarkProps {
  studentName: string;
  referenceNumber?: string;
  attemptNumber: number;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// Subtle, shifting diagonal forensic watermark identifying the active student on any
// hardware screenshot or external-camera photo without interfering with reading or clicking.
export function ExamWatermark({
  studentName,
  referenceNumber,
  attemptNumber,
}: ExamWatermarkProps) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setTick((prev) => prev + 1);
    }, 25_000);
    return () => window.clearInterval(id);
  }, []);

  const { backgroundImage, offsetX, offsetY } = useMemo(() => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const cleanName = studentName.trim().slice(0, 28).toUpperCase();
    const idPart = referenceNumber?.trim()
      ? referenceNumber.trim().toUpperCase()
      : `ATTEMPT ${attemptNumber}`;
    const line1 = escapeXml(`${cleanName} · ${idPart}`);
    const line2 = escapeXml(`KSBSA EXAM · ${hh}:${mm}`);

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200" viewBox="0 0 320 200">
      <g transform="translate(160 100) rotate(-24)" font-family="Nunito, system-ui, sans-serif" font-weight="800" text-anchor="middle" fill="rgba(0, 74, 173, 0.055)">
        <text x="0" y="-4" font-size="12" letter-spacing="1.2">${line1}</text>
        <text x="0" y="14" font-size="10" letter-spacing="1.4">${line2}</text>
      </g>
    </svg>`;

    // Gently shift tile origin every 25s so watermarks cannot be cleanly masked or cropped.
    const shiftX = (tick * 47) % 160;
    const shiftY = (tick * 31) % 100;

    return {
      backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`,
      offsetX: `${shiftX}px`,
      offsetY: `${shiftY}px`,
    };
  }, [studentName, referenceNumber, attemptNumber, tick]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20 select-none overflow-hidden"
      style={{
        backgroundImage,
        backgroundRepeat: 'repeat',
        backgroundPosition: `${offsetX} ${offsetY}`,
      }}
    />
  );
}
