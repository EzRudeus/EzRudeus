import { mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

export const colors = {
  mint: '#a8ffda', sky: '#91d8ff', lilac: '#cfb6ff', gold: '#ffd48a', rose: '#ffb0b7',
};
const icons = {
  intro: 'M1 3h3v2H1zm3 2h2v2H4zm2 2h2v2H6zM4 9h2v2H4zm-3 2h3v2H1zm7 0h7v2H8z',
  project: 'M1 1h6v6H1zm8 0h6v6H9zM1 9h6v6H1zm10 0h2v2h2v2h-2v2h-2v-2H9v-2h2z',
  pull: 'M1 1h5v5H4v5h2v4H1v-4h1V6H1zm7 3 4-4v3h2v2h1v10h-5v-4h3V6h-1v2z',
  commit: 'M0 7h4V4h8v3h4v2h-4v3H4V9H0zm6-1v4h4V6z',
  mail: 'M1 3h14v10H1zm2 2 5 4 5-4H3zm0 2v4h10V7l-5 4z',
};
const escape = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;');
const trim = (text, max) => {
  const chars = Array.from(text.trim());
  return chars.length > max ? chars.slice(0, max - 1).join('') + '…' : text;
};

// A small ordered pattern keeps the texture sharp without embedding raster files.
export function dither(height) {
  const bayer = [[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]];
  let path = '';
  for (let x=0; x<22; x++) {
    for (let y=0; y<height/5; y++) {
      if (bayer[y%4][x%4] < (x/22)**2 * 14) path += 'M'+(730+x*5)+' '+y*5+'h4v4h-4z';
    }
  }
  return path;
}

export async function writeCard({ id, kind, color, heading, detail, badge, url }) {
  const ink = colors[color];
  const label = [heading, badge, detail].filter(Boolean).join(' · ');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="90" viewBox="0 0 840 90" role="img" aria-label="${escape(label)}">
  <defs><clipPath id="card"><rect width="840" height="90" rx="14"/></clipPath></defs>
  <g clip-path="url(#card)" fill="${ink}">
    <rect width="840" height="90" fill="#0c1515"/>
    <rect width="840" height="90" opacity=".035"/>
    <path opacity=".22" d="${dither(90)}"/>
    <rect x="19" y="21" width="48" height="48" rx="10" opacity=".11"/>
    <path transform="translate(31 33) scale(1.5)" fill-rule="evenodd" d="${icons[kind]}"/>
    <g font-family="ui-monospace,monospace">
      <text x="87" y="36" font-size="20" font-weight="bold">${escape(trim(heading,39))}</text>
      <text x="87" y="64" font-size="16" fill="#d3e2df">${escape(trim(detail,64))}</text>
      <text x="723" y="35" font-size="15" text-anchor="end">${escape(badge)}</text>
    </g>
    <path d="M781 54l18-18m-15 0h15v15" stroke="${ink}" fill="none" stroke-width="3"/>
  </g>
</svg>\n`;
  await mkdir('cards', {recursive:true});
  const file = 'cards/'+id+'.svg';
  await writeFile(file, svg);
  const version = createHash('sha256').update(svg).digest('hex').slice(0,10);
  return `<a href="${escape(url)}"><img src="./${file}?v=${version}" alt="${escape(label)}" width="100%"></a>`;
}

export const featured = [
  ['kit','XVO Kit','Edit photos, video and PDFs without uploading your files.','Browser tools','sky','https://xvo-kit.vercel.app/'],
  ['cam','XVO Cam','Use a phone as a live camera in your desktop browser.','WebRTC','lilac','https://github.com/EzRudeus/xvo-cam'],
  ['how','How','Prompts and checklists for reading code and finding bugs.','Markdown','gold','https://github.com/EzRudeus/how'],
  ['portfolio','Portfolio','Explore a pixel valley and play music with a live waveform.','Next.js','mint','https://ezrudys.vercel.app/'],
].map(([id,heading,detail,badge,color,url])=>({id,heading,detail,badge,color,url,kind:'project'}));
