import { jsPDF } from 'jspdf';

function sanitizeForHelvetica(text) {
  return String(text || '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/^-{3,}$/gm, '----------------------------------------')
    .replace(/[—–]/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/•/g, '*');
}

function addWrappedText(doc, text, x, y, maxWidth, lineHeight = 5.5) {
  const clean = sanitizeForHelvetica(text);
  const paragraphs = clean.split('\n');
  for (const para of paragraphs) {
    if (!para.trim()) {
      y += lineHeight * 0.6;
      continue;
    }
    const lines = doc.splitTextToSize(para, maxWidth);
    for (const line of lines) {
      if (y > 274) {
        doc.addPage();
        y = 20;
      }
      doc.text(line, x, y);
      y += lineHeight;
    }
  }
  return y;
}

function ensureSpace(doc, y, needed = 24) {
  if (y + needed > 274) {
    doc.addPage();
    return 20;
  }
  return y;
}

/**
 * Render non-Latin scripts (Hindi, Telugu, Tamil, Kannada, etc.) cleanly via
 * offscreen HTML5 Canvas so jsPDF never produces WinAnsi mojibake.
 */
function addUnicodeTextViaCanvas(doc, title, text) {
  const hasNonAscii = /[^\x00-\x7F]/.test(text);
  if (!hasNonAscii) {
    doc.addPage();
    let y = 20;
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(title, 14, y);
    y += 7;
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'normal');
    addWrappedText(doc, text, 14, y, 182, 5.2);
    return;
  }

  const canvasWidth = 1240; // 2x DPI for A4 content width
  const marginX = 60;
  const maxTextWidth = canvasWidth - marginX * 2;
  const lineHeight = 32;
  const pageCanvasHeight = 1660;

  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d');
  mctx.font = '22px "Noto Sans Devanagari", "Noto Sans", "Segoe UI", Arial, sans-serif';

  const wrappedLines = [];
  const cleanText = String(text || '').replace(/\*\*(.*?)\*\*/g, '$1').replace(/^#{1,6}\s*/gm, '');
  for (const para of cleanText.split('\n')) {
    if (!para.trim()) {
      wrappedLines.push('');
      continue;
    }
    const words = para.split(/\s+/);
    let current = '';
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (mctx.measureText(test).width > maxTextWidth && current) {
        wrappedLines.push(current);
        current = word;
      } else {
        current = test;
      }
    }
    if (current) wrappedLines.push(current);
  }

  let lineIdx = 0;
  let isFirstPage = true;
  while (lineIdx < wrappedLines.length || isFirstPage) {
    const canvas = document.createElement('canvas');
    canvas.width = canvasWidth;
    canvas.height = pageCanvasHeight;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvasWidth, pageCanvasHeight);

    let cy = 60;
    if (isFirstPage) {
      ctx.fillStyle = '#111827';
      ctx.font = 'bold 28px "Segoe UI", Arial, sans-serif';
      ctx.fillText(title, marginX, cy);
      cy += 44;
      isFirstPage = false;
    }

    ctx.fillStyle = '#1f2937';
    ctx.font = '22px "Noto Sans Devanagari", "Noto Sans", "Segoe UI", Arial, sans-serif';
    while (lineIdx < wrappedLines.length && cy + lineHeight < pageCanvasHeight - 40) {
      const line = wrappedLines[lineIdx++];
      if (line) ctx.fillText(line, marginX, cy);
      cy += lineHeight;
    }

    doc.addPage();
    const imgData = canvas.toDataURL('image/png');
    doc.addImage(imgData, 'PNG', 10, 10, 190, 255);
  }
}

function addPageFooters(doc) {
  const total = doc.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(120, 120, 120);
    doc.text(
      `NyayaSahaya | Page ${i} of ${total} | Emergency: 112 / 181 | Free Legal Aid: NALSA 15100`,
      14,
      288
    );
    doc.setTextColor(0, 0, 0);
  }
}

export function exportChronologyPdf(chronology, caseSummary = '') {
  const doc = new jsPDF();
  let y = 20;

  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('NyayaSaathi — Court-Ready Incident Chronology', 14, y);
  y += 8;

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`Generated: ${new Date().toLocaleDateString()} | Free Legal Aid: NALSA 15100`, 14, y);
  y += 10;

  if (caseSummary) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Case Summary', 14, y);
    y += 6;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    y = addWrappedText(doc, caseSummary.slice(0, 800), 14, y, 180, 5);
    y += 6;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Chronological Table of Incidents', 14, y);
  y += 7;

  const incidents = chronology?.incidents || [];
  incidents.forEach((inc, idx) => {
    if (y > 255) { doc.addPage(); y = 20; }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(`${idx + 1}. [${inc.date || 'Date Unknown'}] — ${inc.relevant_section || 'Section TBD'}`, 14, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    y = addWrappedText(doc, `Incident: ${inc.incident || ''}`, 18, y, 175, 5);
    y = addWrappedText(doc, `Evidence: ${inc.evidence_available || 'None mentioned'}`, 18, y, 175, 5);
    if (inc.gap_warning) {
      doc.setTextColor(180, 83, 9);
      y = addWrappedText(doc, `Gap Flag: ${inc.gap_warning}`, 18, y, 175, 5);
      doc.setTextColor(0, 0, 0);
    }
    y += 4;
  });

  if (chronology?.missing_evidence_summary?.length) {
    if (y > 250) { doc.addPage(); y = 20; }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Suggested Evidence to Collect', 14, y);
    y += 6;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    chronology.missing_evidence_summary.forEach((s) => {
      y = addWrappedText(doc, `• ${s}`, 16, y, 175, 5);
    });
  }

  doc.setFontSize(8);
  doc.setTextColor(100);
  addWrappedText(doc, 'Disclaimer: Legal information only, not formal legal advice. Call NALSA 15100 for free legal aid.', 14, Math.min(y + 8, 282), 180, 4);

  doc.save('nyayasaathi-chronology.pdf');
}

export function exportActionPacketPdf({ safetyPlan, chronology, draft, translatedDraft, targetLang, nearestCenter }) {
  const doc = new jsPDF();
  let y = 20;

  doc.setFontSize(17);
  doc.setFont('helvetica', 'bold');
  doc.text('NyayaSahaya - Personal Action Packet', 14, y);
  y += 7;
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`Generated: ${new Date().toLocaleDateString()} | Emergency: 112 / 181 | Free Legal Aid: NALSA 15100`, 14, y);
  y += 4;
  doc.setLineWidth(0.4);
  doc.line(14, y, 196, y);
  y += 8;

  // 1. Safety Plan
  y = ensureSpace(doc, y, 24);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('1. Personalised Safety Plan', 14, y);
  y += 6;
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  y = addWrappedText(doc, safetyPlan || 'Prioritize immediate physical safety. Keep important documents (Aadhaar, bank passbook, medical records) accessible. Call 112 or 181 in immediate danger.', 14, y, 182, 5.2);
  y += 6;

  // 2. Nearest DLSA / Sakhi Centre
  y = ensureSpace(doc, y, 24);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('2. Nearest Legal Aid / Sakhi One Stop Centre', 14, y);
  y += 6;
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  y = addWrappedText(doc, nearestCenter || 'NALSA Free Legal Aid: 15100 | Sakhi One Stop Centre via Women Helpline 181', 14, y, 182, 5.2);
  y += 6;

  // 3. Chronology
  if (chronology?.incidents?.length) {
    y = ensureSpace(doc, y, 26);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('3. Court-Ready Chronology', 14, y);
    y += 6;
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'normal');
    chronology.incidents.forEach((inc, i) => {
      y = ensureSpace(doc, y, 14);
      y = addWrappedText(doc, `${i + 1}. [${inc.date || 'Date Unknown'}] ${inc.incident || ''} (Evidence: ${inc.evidence_available || 'None'} | Section: ${inc.relevant_section || 'TBD'})`, 14, y, 182, 5.2);
      y += 2;
    });
    y += 4;
  }

  // 4. Recommended Draft
  if (draft) {
    doc.addPage();
    y = 20;
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('4. Recommended Legal Draft (English)', 14, y);
    y += 7;
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'normal');
    y = addWrappedText(doc, draft, 14, y, 182, 5.2);
  }

  // 5. Translated Draft (renders Indic/Unicode scripts cleanly via Canvas)
  if (translatedDraft) {
    addUnicodeTextViaCanvas(doc, `5. Translated Draft (${targetLang || 'Regional'})`, translatedDraft);
  }

  addPageFooters(doc);
  doc.save('nyayasahaya-action-packet.pdf');
}

export function exportEvidenceReceiptPdf({ filename, size, sha256, uploadedAt }) {
  const doc = new jsPDF();
  let y = 24;

  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('NyayaSahaya - Tamper-Evident Evidence Receipt', 14, y);
  y += 8;

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`Receipt Generated: ${new Date().toISOString()}`, 14, y);
  y += 6;
  doc.setLineWidth(0.4);
  doc.line(14, y, 196, y);
  y += 10;

  const rows = [
    ['File Name', String(filename || 'Unknown')],
    ['File Size', `${Number(size || 0)} bytes (${(Number(size || 0) / 1024).toFixed(2)} KB)`],
    ['Upload Timestamp (UTC)', String(uploadedAt || new Date().toISOString())],
    ['SHA-256 Fingerprint', String(sha256 || '')],
  ];

  for (const [label, val] of rows) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(`${label}:`, 14, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    y = addWrappedText(doc, val, 14, y, 182, 5.2);
    y += 4;
  }

  y += 4;
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(9);
  y = addWrappedText(
    doc,
    'Verification Note: This SHA-256 hash was computed in the browser at upload time from the original file bytes. Neither the file nor the hash was stored on the server.',
    14,
    y,
    182,
    5
  );

  const safeName = String(filename || 'evidence').replace(/[^a-zA-Z0-9._-]/g, '_');
  doc.save(`receipt-${safeName}.pdf`);
}

