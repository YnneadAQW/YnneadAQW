// Draws a contribution heatmap from a Forgejo user's /heatmap API as two SVGs,
// one for GitHub's light theme and one for dark.
//   node heatmap.mjs            reads the API with FORGE_TOKEN (read:user scope)
//   node heatmap.mjs data.json  reads a saved API response instead
import { readFile, writeFile } from 'node:fs/promises';

const FORGE = process.env.FORGE_URL || 'https://code.openaqw.com';
const USER = process.env.FORGE_USER || 'Ynnead';
const ZONE = process.env.HEATMAP_TZ || 'America/New_York';
const HOST = new URL(FORGE).host;

// GitHub's own graph colours, so the card sits well on the profile in both themes.
const THEMES = {
  light: {
    levels: ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39'],
    text: '#1f2328',
    muted: '#59636e',
    border: '#d1d9e0',
  },
  dark: {
    levels: ['#151b23', '#033a16', '#196c2e', '#2ea043', '#56d364'],
    text: '#f0f6fc',
    muted: '#9198a1',
    border: '#3d444d',
  },
};

const CELL = 10;
const GAP = 3;
const PITCH = CELL + GAP;
const WEEKS = 53;
const LEFT = 44;
const TOP = 58;
const WIDTH = LEFT + WEEKS * PITCH - GAP + 20;
const HEIGHT = TOP + 7 * PITCH - GAP + 40;
const FONT = '-apple-system, BlinkMacSystemFont, &quot;Segoe UI&quot;, &quot;Noto Sans&quot;, Helvetica, Arial, sans-serif';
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

// Calendar days are handled as UTC midnights so stepping by 86400000 never
// crosses a DST change.
function utcDay(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}
const iso = (date) => date.toISOString().slice(0, 10);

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
  const level = (n) => (n === 0 ? 0 : n <= q[0] ? 1 : n <= q[1] ? 2 : n <= q[2] ? 3 : 4);

  return { days, total, longest, current, level, start };
}

const plural = (n, word) => `${n.toLocaleString('en-US')} ${word}${n === 1 ? '' : 's'}`;

function svg(data, theme) {
  const t = THEMES[theme];
  const { days, total, longest, current, level, start } = data;
  const out = [];
  const title = `${plural(total, 'contribution')} on ${HOST} in the last year`;
  out.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-label="${title}">`,
    `<title>${title}</title>`,
    `<rect x="0.5" y="0.5" width="${WIDTH - 1}" height="${HEIGHT - 1}" rx="6" fill="none" stroke="${t.border}"/>`,
    `<g font-family="${FONT}">`,
    `<text x="16" y="28" font-size="14" font-weight="600" fill="${t.text}">${title}</text>`,
    `<text x="${WIDTH - 16}" y="28" font-size="12" fill="${t.muted}" text-anchor="end">Longest streak ${plural(longest, 'day')}, current ${plural(current, 'day')}</text>`,
  );

  // Month names over the first column that starts in that month.
  let lastMonth = -1;
  let lastX = -100;
  for (let w = 0; w < WEEKS; w++) {
    const first = new Date(start);
    first.setUTCDate(first.getUTCDate() + w * 7);
    const m = first.getUTCMonth();
    const x = LEFT + w * PITCH;
    if (m !== lastMonth && first.getUTCDate() <= 7 && x - lastX > 24) {
      out.push(`<text x="${x}" y="${TOP - 8}" font-size="11" fill="${t.muted}">${MONTHS[m]}</text>`);
      lastX = x;
    }
    lastMonth = m;
  }
  for (const [row, name] of [[1, 'Mon'], [3, 'Wed'], [5, 'Fri']]) {
    out.push(`<text x="16" y="${TOP + row * PITCH + 9}" font-size="11" fill="${t.muted}">${name}</text>`);
  }

  days.forEach((d, i) => {
    const x = LEFT + Math.floor(i / 7) * PITCH;
    const y = TOP + (i % 7) * PITCH;
    const label = `${plural(d.count, 'contribution')} on ${iso(d.date)}`;
    out.push(`<rect x="${x}" y="${y}" width="${CELL}" height="${CELL}" rx="2" fill="${t.levels[level(d.count)]}"><title>${label}</title></rect>`);
  });

  const legendY = TOP + 7 * PITCH + 14;
  const legendX = WIDTH - 20 - 5 * PITCH - 30;
  out.push(`<text x="${legendX - 6}" y="${legendY + 9}" font-size="11" fill="${t.muted}" text-anchor="end">Less</text>`);
  t.levels.forEach((c, i) => {
    out.push(`<rect x="${legendX + i * PITCH}" y="${legendY}" width="${CELL}" height="${CELL}" rx="2" fill="${c}"/>`);
  });
  out.push(`<text x="${legendX + 5 * PITCH + 3}" y="${legendY + 9}" font-size="11" fill="${t.muted}">More</text>`);
  out.push(`<text x="16" y="${legendY + 9}" font-size="11" fill="${t.muted}">Pushes, pull requests, issues and releases, public and private repos</text>`);

  out.push('</g>', '</svg>', '');
  return out.join('\n');
}

const data = build(await load());
for (const theme of Object.keys(THEMES)) {
  await writeFile(`heatmap-${theme}.svg`, svg(data, theme));
}
console.log(`${data.total} contributions, longest streak ${data.longest}, current ${data.current}`);
