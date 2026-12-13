// Colours and type shared by every image on the profile. Each image carries its
// own dark background: <picture> follows the browser's colour scheme rather than
// the GitHub theme, and privacy browsers always report light, so one design has
// to read on GitHub's light, dark and dimmed pages alike.
export const T = {
  bg: '#151b23',
  text: '#f0f6fc',
  muted: '#9198a1',
  link: '#4493f8',
  border: '#3d444d',
  panel: 'fill="#ffffff" fill-opacity="0.04"',
  empty: 'fill="#ffffff" fill-opacity="0.07"',
  levels: ['#0e4429', '#006d32', '#26a641', '#39d353'],
};

export const FONT = '-apple-system, BlinkMacSystemFont, &quot;Segoe UI&quot;, &quot;Noto Sans&quot;, Helvetica, Arial, sans-serif';

export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function open(width, height, label) {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(label)}">`,
    `<title>${esc(label)}</title>`,
    `<g font-family="${FONT}">`,
  ];
}

export const close = () => ['</g>', '</svg>', ''];
