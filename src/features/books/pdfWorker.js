// The part of pdf.js that reads the file, beside the screen's own work. A file of ours, so that it is built into /assets as
// plain .js (servers do not know .mjs) and comes from the same address as the app.
import 'pdfjs-dist/legacy/build/pdf.worker.min.mjs';
