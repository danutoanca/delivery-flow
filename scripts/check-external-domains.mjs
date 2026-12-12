// Every external domain loaded as a script or stylesheet, set as a src or href, or called with
// fetch() must be listed in security/approved-domains.json together with the reason it is there.
// A new third party therefore shows up in the pull request as a one line diff someone has to read.
import { readFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';

const OWN_DOMAINS = (process.env.OWN_DOMAINS || 'example.com').split(',').map(host => host.trim()).filter(Boolean);
const SOURCES = ['site/*.html', 'site/**/*.html', 'site/**/*.js', 'functions/*.js', 'functions/**/*.js'];

const approved = new Set(Object.keys(JSON.parse(readFileSync(new URL('../security/approved-domains.json', import.meta.url), 'utf8'))));
const found = new Map();
const add = (host, where) => { if (!found.has(host)) found.set(host, where); };

if (existsSync('site/_headers')) {
  for (const match of readFileSync('site/_headers', 'utf8').matchAll(/https:\/\/([a-z0-9.-]+)/gi)) add(match[1].toLowerCase(), 'site/_headers (CSP)');
}
const files = execSync(`git ls-files ${SOURCES.map(pattern => `'${pattern}'`).join(' ')}`, { encoding: 'utf8' }).split('\n').filter(Boolean);
const pattern = /(?:<script[^>]+src|<link[^>]+href|\.src\s*=|\.href\s*=|fetch\()\s*=?\s*["'`(]*\s*["'`]?https:\/\/([a-z0-9.-]+)/gi;
for (const file of files) {
  for (const match of readFileSync(file, 'utf8').matchAll(pattern)) add(match[1].toLowerCase(), file);
}

const own = host => OWN_DOMAINS.some(domain => host === domain || host.endsWith('.' + domain));
const external = [...found].filter(([host]) => !own(host));
const missing = external.filter(([host]) => !approved.has(host));
if (missing.length) {
  console.error('External domains that are not approved:\n' + missing.map(([host, where]) => `  ${host}  (${where})`).join('\n') + '\nAdd them to security/approved-domains.json, with the reason, in the same pull request.');
  process.exit(1);
}
console.log(`External domains: ${external.length} found, all approved.`);
