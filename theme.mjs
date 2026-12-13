// Colours and type shared by every image on the profile. GitHub picks the light
// or dark file through <picture>, so each image is written once per theme.
// Fills that sit on the page use opacity so they also suit GitHub's dimmed theme.
export const THEMES = {
  light: {
    text: '#1f2328',
    muted: '#59636e',
    link: '#0969da',
    border: '#d1d9e0',
    panel: 'fill="#f6f8fa"',
    empty: 'fill="#ebedf0"',
    levels: ['#9be9a8', '#40c463', '#30a14e', '#216e39'],
  },
  dark: {
    text: '#f0f6fc',
    muted: '#9198a1',
    link: '#4493f8',
    border: '#3d444d',
    panel: 'fill="#ffffff" fill-opacity="0.04"',
    empty: 'fill="#ffffff" fill-opacity="0.07"',
    levels: ['#0e4429', '#006d32', '#26a641', '#39d353'],
  },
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
