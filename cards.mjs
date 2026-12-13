// Writes the project cards and the Ko-fi button in assets/, light and dark, and
// the README block that links them. Run `node cards.mjs` after editing the list.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { THEMES, esc, open, close } from './theme.mjs';

// Colours from GitHub's language list, so the dots match the rest of the site.
const LANGUAGES = {
  JavaScript: '#f1e05a',
  Python: '#3572A5',
  Rust: '#dea584',
  Markdown: '#083fa1',
};

const FORGE = 'https://code.openaqw.com/OpenAQW';

const PROJECTS = [
  { slug: 'aq-closet', href: `${FORGE}/aq-closet`,
    name: 'AQ Closet', lang: 'JavaScript', site: 'aqcloset.com',
    text: "Outfit builder for AdventureQuest Worlds, drawn with the game's own art." },
  { slug: 'aq-designer', href: 'https://aqdesigner.com',
    name: 'AQ Designer', lang: 'JavaScript', site: 'aqdesigner.com',
    text: 'House builder for AdventureQuest Worlds. Plan a house before buying the items.' },
  { slug: 'aqw-ruffle-linux', href: `${FORGE}/aqw-ruffle-linux`,
    name: 'AQW for Linux and Steam Deck', lang: 'Rust',
    text: 'AdventureQuest Worlds as a desktop app for Linux and the Steam Deck, on my patched Ruffle.' },
  { slug: 'aqw-ruffle-patches', href: `${FORGE}/aqw-ruffle-patches`,
    name: 'aqw-ruffle-patches', lang: 'Rust',
    text: 'The Ruffle patches that make AQW run well in the browser, with notes and test SWFs.' },
  { slug: 'ruffle-upstream', href: `${FORGE}/ruffle-upstream`,
    name: 'ruffle-upstream', lang: 'Markdown',
    text: "What AQW still needs from official Ruffle, and the fixes I've sent there." },
  { slug: 'visual-search', href: `${FORGE}/visual-search`,
    name: 'visual-search', lang: 'Python',
    text: 'Finds AQW items by how they look, using CLIP image embeddings.' },
  { slug: 'charbot-core', href: `${FORGE}/charbot-core`,
    name: 'charbot-core', lang: 'Python',
    text: "Frame pipeline and encoders behind the Closet's animated character renders." },
  { slug: 'ravens', href: `${FORGE}/ravens-website`,
    name: 'Ravens', lang: 'JavaScript', site: 'ravensaqw.com',
    text: "My guild's website and the command wiki for its Discord bot." },
];

const W = 420;
const H = 128;
const M = 6;

// SVG text doesn't wrap; about 56 characters fit a line at 12px in this width.
function wrap(text, max = 56) {
  const lines = [''];
  for (const word of text.split(' ')) {
    const line = lines[lines.length - 1];
    if (line && line.length + word.length + 1 > max) lines.push(word);
    else lines[lines.length - 1] = line ? `${line} ${word}` : word;
  }
  return lines.slice(0, 2);
}

function card(p, theme) {
  const t = THEMES[theme];
  const out = open(W, H, `${p.name}: ${p.text}`);
  out.push(
    `<rect x="${M + 0.5}" y="${M + 0.5}" width="${W - 2 * M - 1}" height="${H - 2 * M - 1}" rx="8" fill="none" stroke="${t.border}"/>`,
    // A notebook for a repo, a globe for a site that has no public source.
    p.slug === 'aq-designer'
      ? `<g fill="none" stroke="${t.muted}" stroke-width="1.3"><circle cx="30" cy="31" r="6.5"/><ellipse cx="30" cy="31" rx="2.7" ry="6.5"/><path d="M23.5 31h13"/></g>`
      : `<g fill="none" stroke="${t.muted}" stroke-width="1.3" stroke-linejoin="round"><rect x="24" y="24.5" width="12" height="14" rx="1.5"/><path d="M27 24.5v14"/></g>`,
    `<text x="44" y="36" font-size="14" font-weight="600" fill="${t.link}">${esc(p.name)}</text>`,
  );
  wrap(p.text).forEach((line, i) => {
    out.push(`<text x="24" y="${62 + i * 18}" font-size="12" fill="${t.muted}">${esc(line)}</text>`);
  });
  const foot = H - M - 18;
  out.push(
    `<circle cx="30" cy="${foot - 4}" r="6" fill="${LANGUAGES[p.lang]}"/>`,
    `<text x="42" y="${foot}" font-size="12" fill="${t.muted}">${p.lang}</text>`,
  );
  if (p.site) {
    const x = 42 + p.lang.length * 7 + 18;
    out.push(
      `<g fill="none" stroke="${t.muted}" stroke-width="1.2" stroke-linecap="round"><path d="M${x + 5} ${foot - 2}l3-3m-1.5 0h1.5v1.5"/><path d="M${x + 6} ${foot - 7}h-4a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-4"/></g>`,
      `<text x="${x + 14}" y="${foot}" font-size="12" fill="${t.muted}">${esc(p.site)}</text>`,
    );
  }
  out.push(...close());
  return out.join('\n');
}

// The cup and heart are the ones on the Closet, Designer and Ravens footers.
function kofi(theme) {
  const t = THEMES[theme];
  const w = 200;
  const h = 40;
  const out = open(w, h, 'Support me on Ko-fi');
  out.push(
    `<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="${h / 2}" ${t.panel} stroke="${t.border}"/>`,
    `<g transform="translate(16 9) scale(1.25) translate(-2.5 -5)">`,
    `<path d="M4 8h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z M16 10h1.5a2.5 2.5 0 0 1 0 5H16" fill="none" stroke="${t.text}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,
    `<path d="M10 16.4l-2.8-2.7a1.7 1.7 0 0 1 2.4-2.4l.4.4.4-.4a1.7 1.7 0 0 1 2.4 2.4z" fill="#ff5e5b"/>`,
    `</g>`,
    `<text x="48" y="25" font-size="14" font-weight="600" fill="${t.text}">Support me on Ko-fi</text>`,
  );
  out.push(...close());
  return out.join('\n');
}

const picture = (base, alt, width) => `<picture><source media="(prefers-color-scheme: dark)" srcset="assets/${base}-dark.svg"><img alt="${esc(alt)}" src="assets/${base}-light.svg" width="${width}"></picture>`;

// Two cards to a line with nothing between them, so a pair fits the README width.
function readmeBlock() {
  const links = PROJECTS.map((p) => `<a href="${p.href}">${picture(`card-${p.slug}`, p.name, '49%')}</a>`);
  const rows = [];
  for (let i = 0; i < links.length; i += 2) rows.push(links.slice(i, i + 2).join(''));
  return rows.join('\n');
}

await mkdir('assets', { recursive: true });
for (const theme of Object.keys(THEMES)) {
  for (const p of PROJECTS) await writeFile(`assets/card-${p.slug}-${theme}.svg`, card(p, theme));
  await writeFile(`assets/kofi-${theme}.svg`, kofi(theme));
}
const readme = await readFile('README.md', 'utf8');
const start = '<!-- cards: written by cards.mjs -->';
const end = '<!-- /cards -->';
const from = readme.indexOf(start);
const to = readme.indexOf(end);
if (from < 0 || to < from) throw new Error('README.md has no cards block');
await writeFile('README.md', `${readme.slice(0, from + start.length)}\n${readmeBlock()}\n${readme.slice(to)}`);
