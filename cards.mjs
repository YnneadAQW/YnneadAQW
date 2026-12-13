// Writes the README's project table and the images it uses (repo icon, Ko-fi
// button). Run `node cards.mjs` after editing the list.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { T as t, esc, open, close } from './theme.mjs';

const FORGE = 'https://code.openaqw.com/OpenAQW';

const PROJECTS = [
  { href: `${FORGE}/aq-closet`,
    name: 'AQ Closet', lang: 'JavaScript', site: 'aqcloset.com',
    text: "Outfit builder for AdventureQuest Worlds, drawn with the game's own art." },
  { href: `${FORGE}/aq-designer`,
    name: 'AQ Designer', lang: 'JavaScript', site: 'aqdesigner.com',
    text: 'House builder for AdventureQuest Worlds. Plan a house before buying the items.' },
  { href: `${FORGE}/aqw-ruffle-linux`,
    name: 'AQW for Linux and Steam Deck', lang: 'Rust',
    text: 'AdventureQuest Worlds as a desktop app for Linux and the Steam Deck, on my patched Ruffle.' },
  { href: `${FORGE}/aqw-ruffle-patches`,
    name: 'aqw-ruffle-patches', lang: 'Rust',
    text: 'The Ruffle patches that make AQW run well in the browser, with notes and test SWFs.' },
  { href: `${FORGE}/ruffle-upstream`,
    name: 'ruffle-upstream', lang: 'Markdown',
    text: "What AQW still needs from official Ruffle, and the fixes I've sent there." },
  { href: `${FORGE}/visual-search`,
    name: 'visual-search', lang: 'Python',
    text: 'Finds AQW items by how they look, using CLIP image embeddings.' },
  { href: `${FORGE}/charbot-core`,
    name: 'charbot-core', lang: 'Python',
    text: "Frame pipeline and encoders behind the Closet's animated character renders." },
  { href: `${FORGE}/ravens-website`,
    name: 'Ravens', lang: 'JavaScript', site: 'ravensaqw.com',
    text: "My guild's website and the command wiki for its Discord bot." },
];

// Matches the notebook GitHub draws beside a repo name; the grey reads on light and dark pages.
const REPO_ICON = [
  '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16">',
  '<g fill="none" stroke="#8b949e" stroke-width="1.3" stroke-linejoin="round"><rect x="2.5" y="1.5" width="11" height="13" rx="1.5"/><path d="M5.5 1.5v13"/></g>',
  '</svg>',
  '',
].join('\n');

// The cup and heart are the ones on the Closet, Designer and Ravens footers.
function kofi() {
  const w = 200;
  const h = 40;
  const out = open(w, h, 'Support me on Ko-fi');
  out.push(
    `<rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="${h / 2}" fill="${t.bg}" stroke="${t.border}"/>`,
    `<g transform="translate(16 9) scale(1.25) translate(-2.5 -5)">`,
    `<path d="M4 8h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z M16 10h1.5a2.5 2.5 0 0 1 0 5H16" fill="none" stroke="${t.text}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,
    `<path d="M10 16.4l-2.8-2.7a1.7 1.7 0 0 1 2.4-2.4l.4.4.4-.4a1.7 1.7 0 0 1 2.4 2.4z" fill="#ff5e5b"/>`,
    `</g>`,
    `<text x="48" y="25" font-size="14" font-weight="600" fill="${t.text}">Support me on Ko-fi</text>`,
  );
  out.push(...close());
  return out.join('\n');
}

// Real text and links in a two-column table, so the names and sites are the
// only links and the descriptions can be selected. GitHub ignores CSS here, and
// a blank line would end the HTML block.
function cell(p) {
  const foot = p.site ? `${p.lang} · <a href="https://${p.site}">${esc(p.site)}</a>` : p.lang;
  return [
    '<td width="50%" valign="top">',
    `<a href="${p.href}"><img src="assets/repo.svg" width="16" height="16" alt=""> <b>${esc(p.name)}</b></a>`,
    `<p>${esc(p.text)}</p>`,
    `<sub>${foot}</sub>`,
    '</td>',
  ];
}

function readmeBlock() {
  const out = ['<table>'];
  for (let i = 0; i < PROJECTS.length; i += 2) {
    out.push('<tr>', ...PROJECTS.slice(i, i + 2).flatMap(cell), '</tr>');
  }
  out.push('</table>');
  return out.join('\n');
}

await mkdir('assets', { recursive: true });
await writeFile('assets/repo.svg', REPO_ICON);
await writeFile('assets/kofi.svg', kofi());
const readme = await readFile('README.md', 'utf8');
const start = '<!-- cards: written by cards.mjs -->';
const end = '<!-- /cards -->';
const from = readme.indexOf(start);
const to = readme.indexOf(end);
if (from < 0 || to < from) throw new Error('README.md has no cards block');
await writeFile('README.md', `${readme.slice(0, from + start.length)}\n${readmeBlock()}\n${readme.slice(to)}`);
