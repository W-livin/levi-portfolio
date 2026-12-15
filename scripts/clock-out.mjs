import { createHash } from 'node:crypto';
import sharp from 'sharp';

// Split the pinned offline package into a small entry page and same-origin assets.
export async function clockOutFiles(html) {
  const files = new Map();
  let source = '';
  let offset = 0;
  for (const match of html.matchAll(/data:(image\/webp|image\/png|font\/woff2);base64,([A-Za-z0-9+/=]+)/g)) {
    const [, type, encoded] = match;
    let bytes = Buffer.from(encoded, 'base64');
    // The office backdrop is the only PNG and accounts for most first-screen bytes.
    if (type === 'image/png') bytes = await sharp(bytes).webp({ quality: 90 }).toBuffer();
    const name = createHash('sha256').update(bytes).digest('hex').slice(0, 20);
    const path = 'assets/' + name + (type === 'font/woff2' ? '.woff2' : '.webp');
    files.set(path, bytes);
    source += html.slice(offset, match.index) + path;
    offset = match.index + match[0].length;
  }
  source += html.slice(offset);

  // Replace only the offline Blob decoder. The game looks up art by the same keys.
  const start = source.indexOf('window.inlineArt=Object.create(null);');
  const pack = source.indexOf('})({', start);
  const end = source.indexOf('});', pack);
  if (start < 0 || pack < 0 || end < 0) throw new Error('Unexpected Clock Out offline loader');
  const art = JSON.parse(source.slice(pack + 3, end + 1));
  if (!art.cat || !art.printer || Object.values(art).some((path) => !files.has(path))) {
    throw new Error('Incomplete Clock Out artwork');
  }
  const entry = source.slice(0, start) + 'window.inlineArt=' + JSON.stringify(art) + ';' + source.slice(end + 3);
  files.set('index.html', Buffer.from(entry));
  return files;
}
