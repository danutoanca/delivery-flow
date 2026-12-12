// Stage 1 checks that need no browser: every page has a title, a description and exactly one h1.
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const pages = execSync("git ls-files 'site/*.html' 'site/**/*.html'", { encoding: 'utf8' }).split('\n').filter(Boolean);
const problems = [];
for (const page of pages) {
  const html = readFileSync(page, 'utf8');
  if (!/<title>[^<]+<\/title>/i.test(html)) problems.push(`${page}: missing title`);
  if (!/<meta\s+name="description"\s+content="[^"]+"/i.test(html)) problems.push(`${page}: missing meta description`);
  const headings = (html.match(/<h1[\s>]/gi) || []).length;
  if (headings !== 1) problems.push(`${page}: expected one h1, found ${headings}`);
}
if (!pages.length) problems.push('no pages found in site/');
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log(`${pages.length} pages checked.`);
