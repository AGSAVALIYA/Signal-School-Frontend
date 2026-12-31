import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join, relative, resolve, sep } from 'node:path';

// Fonts are left to their first use (a phone needs only the letters of its language), big icons to the installation.
const WANTED = /\.(js|css|html|png|svg|webp|ico|webmanifest)$/;
const NOT = ['/sw.js', '/icon-512.png', '/icon-maskable.png'];
// Needed only to add a book from a PDF, with internet, by few people: 2 MB that no phone has to load.
const PDF = /^\/assets\/pdf(Engine|Worker)/;
// The pages of the printed report cards, 1.6 MB: only for those who look at a card.
const CARDS = /^\/assets\/card-(kg|high)-/;

// Vite plugin: after a build it writes dist/sw.js, the worker with the list of this build's files.
export default function offline() {
  let out;
  return {
    name: 'signal-offline',
    apply: 'build',
    configResolved: (config) => void (out = resolve(config.root, config.build.outDir)),
    async closeBundle() {
      const all = await readdir(out, { recursive: true, withFileTypes: true });
      const paths = all.filter((f) => f.isFile()).map((f) => `/${relative(out, join(f.parentPath, f.name)).split(sep).join('/')}`);
      const files = {};
      for (const path of paths.sort())
        if (WANTED.test(path) && !NOT.includes(path) && !PDF.test(path) && !CARDS.test(path))
          files[path] = createHash('sha256')
            .update(await readFile(join(out, path)))
            .digest('hex')
            .slice(0, 12);
      const worker = await readFile(fileURLToPath(new URL('./sw.js', import.meta.url)), 'utf8');
      await writeFile(join(out, 'sw.js'), worker.replace('{}; /* FILES */', `${JSON.stringify(files)};`));
    },
  };
}
