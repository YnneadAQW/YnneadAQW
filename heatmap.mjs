// Draws a contribution heatmap from a Forgejo user's /heatmap API into
// assets/heatmap-light.svg and assets/heatmap-dark.svg.
//   node heatmap.mjs            reads the API with FORGE_TOKEN (read:user scope)
//   node heatmap.mjs data.json  reads a saved API response instead
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { THEMES, esc, open, close } from './theme.mjs';

const FORGE = process.env.FORGE_URL || 'https://code.openaqw.com';
const USER = process.env.FORGE_USER || 'Ynnead';
const ZONE = process.env.HEATMAP_TZ || 'America/New_York';
const HOST = new URL(FORGE).host;

const CELL = 12;
const GAP = 3;
const PITCH = CELL + GAP;
const WEEKS = 53;
const PAD = 24;
const LEFT = PAD + 28;
const TOP = 104;
const WIDTH = LEFT + WEEKS * PITCH - GAP + PAD;
const LEGEND_Y = TOP + 7 * PITCH + 14;
const HEIGHT = LEGEND_Y + CELL + PAD;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

async function load() {
  if (process.argv[2]) return JSON.parse(await readFile(process.argv[2], 'utf8'));
  // Without a token the forge only reports public repos, and Anubis challenges
  // the request anyway.
  if (!process.env.FORGE_TOKEN) throw new Error('FORGE_TOKEN is not set');
  const headers = { Accept: 'application/json', Authorization: `token ${process.env.FORGE_TOKEN}` };
  const res = await fetch(`${FORGE}/api/v1/users/${USER}/heatmap`, { headers });
  if (!res.ok) throw new Error(`heatmap: ${res.status} ${await res.text()}`);
  return res.json();
}

const dayKey = new Intl.DateTimeFormat('en-CA', { timeZone: ZONE, year: 'numeric', month: '2-digit', day: '2-digit' });

// Calendar days are handled as UTC midnights so stepping a day never crosses
// a DST change.
function utcDay(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}
const iso = (date) => date.toISOString().slice(0, 10);
const num = (n) => n.toLocaleString('en-US');
const plural = (n, word) => `${num(n)} ${word}${n === 1 ? '' : 's'}`;

function build(rows) {
  const counts = new Map();
  for (const { timestamp, contributions } of rows) {
    const key = dayKey.format(new Date(timestamp * 1000));
    counts.set(key, (counts.get(key) || 0) + contributions);
  }

  const today = utcDay(dayKey.format(new Date()));
  const start = new Date(today);
  start.setUTCDate(start.getUTCDate() - today.getUTCDay() - (WEEKS - 1) * 7);

  const days = [];
  for (let d = new Date(start); d <= today; d.setUTCDate(d.getUTCDate() + 1)) {
    days.push({ date: new Date(d), count: counts.get(iso(d)) || 0 });
  }

  // The year before today, as GitHub counts it, rather than the whole grid.
  const yearAgo = new Date(today);
  yearAgo.setUTCFullYear(yearAgo.getUTCFullYear() - 1);
  const inYear = days.filter((d) => d.date > yearAgo);
  const total = inYear.reduce((n, d) => n + d.count, 0);
  const best = Math.max(0, ...inYear.map((d) => d.count));

  let longest = 0;
  let run = 0;
  for (const d of inYear) {
    run = d.count ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  // A day with nothing yet doesn't break the current streak until it's over.
  let current = 0;
  for (let i = inYear.length - 1; i >= 0; i--) {
    if (inYear[i].count) current++;
    else if (i < inYear.length - 1) break;
  }

  // Quartiles of the active days, the way GitHub picks its four greens.
  const active = days.map((d) => d.count).filter(Boolean).sort((a, b) => a - b);
  const q = [0.25, 0.5, 0.75].map((p) => active[Math.floor(p * (active.length - 1))] || 1);
  const level = (n) => (n <= q[0] ? 0 : n <= q[1] ? 1 : n <= q[2] ? 2 : 3);

  return { days, start, total, best, longest, current, level };
}

function svg(data, theme) {
  const t = THEMES[theme];
  const { days, start, total, best, longest, current, level } = data;
  const label = `${plural(total, 'contribution')} on ${HOST} in the last year`;
  const out = open(WIDTH, HEIGHT, label);

  out.push(
    `<rect x="0.5" y="0.5" width="${WIDTH - 1}" height="${HEIGHT - 1}" rx="10" fill="none" stroke="${t.border}"/>`,
    `<text x="${PAD}" y="${PAD + 28}" fill="${t.text}"><tspan font-size="28" font-weight="700">${num(total)}</tspan><tspan dx="8" font-size="13" fill="${t.muted}">contributions on ${HOST} in the last year</tspan></text>`,
  );

  const tiles = [
    ['Current streak', plural(current, 'day')],
    ['Longest streak', plural(longest, 'day')],
    ['Best day', num(best)],
  ];
  const tileW = 116;
  const tileGap = 8;
  tiles.forEach(([name, value], i) => {
    const x = WIDTH - PAD - (tiles.length - i) * tileW - (tiles.length - 1 - i) * tileGap;
    out.push(
      `<rect x="${x}" y="${PAD}" width="${tileW}" height="46" rx="8" ${t.panel} stroke="${t.border}"/>`,
      `<text x="${x + 12}" y="${PAD + 18}" font-size="11" fill="${t.muted}">${name}</text>`,
      `<text x="${x + 12}" y="${PAD + 37}" font-size="15" font-weight="600" fill="${t.text}">${value}</text>`,
    );
  });

  // Month names over the first column that starts in that month.
  let lastMonth = -1;
  let lastX = -100;
  for (let w = 0; w < WEEKS; w++) {
    const first = new Date(start);
    first.setUTCDate(first.getUTCDate() + w * 7);
    const m = first.getUTCMonth();
    const x = LEFT + w * PITCH;
    if (m !== lastMonth && first.getUTCDate() <= 7 && x - lastX > 28) {
      out.push(`<text x="${x}" y="${TOP - 9}" font-size="11" fill="${t.muted}">${MONTHS[m]}</text>`);
      lastX = x;
    }
    lastMonth = m;
  }
  for (const [row, name] of [[1, 'Mon'], [3, 'Wed'], [5, 'Fri']]) {
    out.push(`<text x="${PAD}" y="${TOP + row * PITCH + 10}" font-size="11" fill="${t.muted}">${name}</text>`);
  }

  const fill = (n) => (n ? `fill="${t.levels[level(n)]}"` : t.empty);
  days.forEach((d, i) => {
    const x = LEFT + Math.floor(i / 7) * PITCH;
    const y = TOP + (i % 7) * PITCH;
    out.push(`<rect x="${x}" y="${y}" width="${CELL}" height="${CELL}" rx="2.5" ${fill(d.count)}><title>${esc(`${plural(d.count, 'contribution')} on ${iso(d.date)}`)}</title></rect>`);
  });

  out.push(`<text x="${PAD}" y="${LEGEND_Y + 10}" font-size="11" fill="${t.muted}">Pushes, pull requests, issues and releases, including private repos</text>`);
  const swatches = [t.empty, ...t.levels.map((c) => `fill="${c}"`)];
  const legendX = WIDTH - PAD - 30 - swatches.length * PITCH;
  out.push(`<text x="${legendX - 6}" y="${LEGEND_Y + 10}" font-size="11" fill="${t.muted}" text-anchor="end">Less</text>`);
  swatches.forEach((fill, i) => {
    out.push(`<rect x="${legendX + i * PITCH}" y="${LEGEND_Y}" width="${CELL}" height="${CELL}" rx="2.5" ${fill}/>`);
  });
  out.push(`<text x="${legendX + swatches.length * PITCH + 3}" y="${LEGEND_Y + 10}" font-size="11" fill="${t.muted}">More</text>`);

  out.push(...close());
  return out.join('\n');
}

const data = build(await load());
await mkdir('assets', { recursive: true });
for (const theme of Object.keys(THEMES)) {
  await writeFile(`assets/heatmap-${theme}.svg`, svg(data, theme));
}
console.log(`${data.total} contributions, longest streak ${data.longest}, current ${data.current}, best day ${data.best}`);
