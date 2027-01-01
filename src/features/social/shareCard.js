/** Draws the share card (1200 × 628, the size LinkedIn shows) and returns it as a PNG blob. */
export async function drawShareCard({ name, detail, stats }) {
  await document.fonts?.ready;
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 628;
  const c = canvas.getContext('2d');
  const font = (weight, size) => { c.font = `${weight} ${size}px Inter, system-ui, sans-serif`; };
  const fit = (text, max) => {
    let t = text;
    while (t.length > 1 && c.measureText(t).width > max) t = `${t.slice(0, -2).trimEnd()}…`;
    return t;
  };
  c.fillStyle = '#0a0a0a';
  c.fillRect(0, 0, 1200, 628);
  c.fillStyle = '#fafafa';
  font(700, 36);
  c.fillText('Calibr8', 72, 104);
  font(700, 68);
  c.fillText(fit(name, 1056), 72, 300);
  c.fillStyle = '#a3a3a3';
  font(400, 28);
  if (detail) c.fillText(fit(detail, 1056), 72, 348);
  c.fillStyle = '#333333';
  c.fillRect(72, 420, 1056, 1);
  stats.forEach(([value, label], i) => {
    const x = 72 + i * 270;
    c.fillStyle = '#fafafa';
    font(700, 48);
    c.fillText(fit(String(value), 250), x, 498);
    c.fillStyle = '#a3a3a3';
    font(400, 24);
    c.fillText(label, x, 538);
  });
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not create the image'))), 'image/png'));
}
