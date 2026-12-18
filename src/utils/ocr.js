/**
 * Client-side OCR using Tesseract.js (hin+eng) for scanned PDFs/images.
 */
export async function runClientOcr(file, onProgress) {
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker(['eng', 'hin'], 1, {
    logger: (m) => {
      if (onProgress && m.status === 'recognizing text') {
        onProgress(Math.round((m.progress || 0) * 100));
      }
    },
  });

  try {
    let imageSource = file;
    if (file.name?.toLowerCase().endsWith('.pdf')) {
      // Render first 3 pages of scanned PDF to canvas for OCR
      const pdfjsLib = await import('pdfjs-dist');
      const workerUrl = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
      pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl.default;
      const buf = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
      const maxPages = Math.min(pdf.numPages, 3);
      let combined = '';
      for (let i = 1; i <= maxPages; i++) {
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 1.5 });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext('2d');
        await page.render({ canvasContext: ctx, viewport }).promise;
        const { data: { text } } = await worker.recognize(canvas);
        if (text?.trim()) combined += text.trim() + '\n\n';
      }
      return combined.trim();
    }

    const { data: { text } } = await worker.recognize(imageSource);
    return (text || '').trim();
  } finally {
    await worker.terminate();
  }
}

