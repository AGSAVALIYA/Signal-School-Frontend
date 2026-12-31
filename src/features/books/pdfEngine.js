// Everything heavy about PDFs (2 MB). Loaded only when somebody chooses one, and left out of the offline copy of the app
// (src/worker/offlinePlugin.js knows the names pdfEngine and pdfWorker).
import { getDocument, PDFDataRangeTransport, PDFWorker } from 'pdfjs-dist/legacy/build/pdf.min.mjs';
import jbig2 from 'pdfjs-dist/wasm/jbig2.wasm?url&no-inline';
import openjpeg from 'pdfjs-dist/wasm/openjpeg.wasm?url&no-inline';

// Scanned books hold pictures in these two formats; letters that a PDF does not bring along come from the fonts.
const FILES = { 'jbig2.wasm': jbig2, 'openjpeg.wasm': openjpeg };
const fonts = import.meta.glob('/node_modules/pdfjs-dist/standard_fonts/*.{pfb,ttf}', { query: '?url&no-inline', import: 'default', eager: true });
for (const [path, url] of Object.entries(fonts)) FILES[path.split('/').at(-1)] = url;

class OurFiles {
  async fetch({ filename }) {
    const res = FILES[filename] && (await fetch(FILES[filename]));
    if (!res?.ok) throw new Error(`Unable to load ${filename}`);
    return new Uint8Array(await res.arrayBuffer());
  }
}

const PIECE = 256 * 1024;

// Hands pdf.js the pieces of the file it asks for, so that a book of 400 MB is never in memory as a whole.
class FromFile extends PDFDataRangeTransport {
  constructor(file, onError) {
    super(file.size, null);
    this.file = file;
    this.onError = onError;
    this.read = 0;
  }
  requestDataRange(begin, end) {
    this.read += end - begin;
    this.file
      .slice(begin, end)
      .arrayBuffer()
      .then((bytes) => !this.stopped && this.onDataRange(begin, new Uint8Array(bytes)), this.onError);
  }
  abort() {
    this.stopped = true;
  }
}

// `failed` settles when the file itself can no longer be read (moved, or the stick was pulled out): pdf.js would wait forever.
export async function open(file) {
  let source;
  const failed = new Promise((_, reject) => (source = new FromFile(file, reject)));
  failed.catch(() => {});
  const port = new Worker(new URL('./pdfWorker.js', import.meta.url), { type: 'module' });
  const broken = new Promise((_, reject) => (port.onerror = reject));
  broken.catch(() => {});
  const worker = PDFWorker.create({ port });
  const task = getDocument({
    range: source,
    rangeChunkSize: PIECE,
    disableAutoFetch: true,
    disableStream: true,
    worker,
    BinaryDataFactory: OurFiles,
    useWorkerFetch: false,
    verbosity: 0,
  });
  const close = async () => {
    await task.destroy().catch(() => {});
    worker.destroy();
    port.terminate();
  };
  try {
    const doc = await Promise.race([task.promise, failed, broken]);
    return { doc, failed, read: () => source.read, close };
  } catch (err) {
    await close();
    throw err;
  }
}
