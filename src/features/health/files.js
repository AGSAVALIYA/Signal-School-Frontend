import imageCompression from 'browser-image-compression';

export const MOST = 6; // files of one check-up, as in the API
const MAX = 8 * 1024 * 1024;
export const isPdf = (file) => file.type === 'application/pdf' || /\.pdf$/i.test(file.name);

// Photos of papers stay larger than those of faces, so that small print can be read, and are still sent in seconds. A PDF goes as it is.
export async function prepare(file) {
  const ready = isPdf(file)
    ? file
    : await imageCompression(file, { maxSizeMB: 0.8, maxWidthOrHeight: 1900, useWebWorker: true, fileType: 'image/jpeg' }).catch(() => file);
  return ready.size > MAX ? { problem: 'FILE_TOO_LARGE' } : { file: ready };
}

// Sent one after the other; says which did not arrive, so that only these are tried again.
export async function sendAll(files, send) {
  const failed = [];
  let error = null;
  for (const file of files) {
    try {
      await send(file);
    } catch (err) {
      failed.push(file);
      error = err;
    }
  }
  return { failed, error };
}
