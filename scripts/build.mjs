// Copies only files tracked by git from site/ into dist/. Anything untracked on the machine that
// runs the build (notes, exports, .env files) can never end up published.
import { execFileSync } from 'node:child_process';
import { mkdir, copyFile, rm } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const tracked = execFileSync('git', ['ls-files', '-z', 'site'], { encoding: 'utf8' }).split('\0').filter(Boolean);
await rm('dist', { recursive: true, force: true });
for (const file of tracked) {
  const target = resolve('dist', file.slice('site/'.length));
  await mkdir(dirname(target), { recursive: true });
  await copyFile(file, target);
}
console.log(`Built ${tracked.length} tracked files into dist/.`);
