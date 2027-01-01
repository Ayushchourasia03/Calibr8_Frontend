/** The text of a resume file, read in the browser. Nothing is uploaded; the PDF reader loads only when a PDF is chosen. */
export async function readResume(file) {
  if (file.size > 8 * 1024 * 1024) throw new Error('That file is over 8 MB. A resume should be far smaller; try exporting it again.');
  const pdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
  if (!pdf) {
    if (/\.docx?$/i.test(file.name)) throw new Error('Word files are not supported yet. Save it as a PDF and load that.');
    return file.text();
  }
  const [pdfjs, worker] = await Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  try {
    const doc = await task.promise;
    const pages = [];
    for (let n = 1; n <= Math.min(doc.numPages, 10); n++) {
      const { items } = await (await doc.getPage(n)).getTextContent();
      pages.push(items.map((x) => x.str + (x.hasEOL ? '\n' : '')).join(''));
    }
    const text = pages.join('\n').trim();
    if (!text) throw new Error('This PDF has no readable text, so an ATS cannot read it either. Export it from your editor instead of scanning it.');
    return text;
  } catch (e) {
    if (e.name === 'PasswordException') throw new Error('This PDF is locked with a password. Save a copy without one.');
    if (e.name === 'InvalidPDFException') throw new Error('We could not open that PDF. Export it again, or paste the text.');
    throw e;
  } finally {
    await task.destroy();
  }
}
