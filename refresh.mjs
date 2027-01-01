import {createHash} from 'node:crypto';
const hash = text => createHash('sha256').update(text).digest('hex').slice(0,12);
import {readFile,writeFile} from 'node:fs/promises';

const user='EzRudeus';
const headers={'User-Agent':'EzRudeus-profile'};
const token=process.env.GITHUB_TOKEN;
async function api(path,body){
  const r=await fetch('https://api.github.com/'+path,{
    headers:token?{...headers,Authorization:'Bearer '+token}:headers,
    ...(body?{method:'POST',body:JSON.stringify(body)}:{})
  });
  if(!r.ok) throw Error(path+' returned '+r.status);
  return r.json();
}

async function calendar(){
  if(token){
    const result=await api('graphql',{query:'{ user(login:"EzRudeus"){ contributionsCollection { contributionCalendar { weeks { contributionDays { date contributionCount } } } } } }'});
    const weeks=result.data?.user?.contributionsCollection?.contributionCalendar?.weeks;
    if(weeks)return weeks.flatMap(w=>w.contributionDays);
  }
  // Public calendar for running locally without a token.
  const html=await (await fetch('https://github.com/users/'+user+'/contributions',{headers})).text();
  const counts=new Map([...html.matchAll(/for="(contribution-day-component-[^"]+)"[^>]*>(No|[\d,]+) contributions? on /g)].map(m=>[m[1],Number(m[2].replaceAll(',',''))||0]));
  return Array.from(html.matchAll(/data-date="([\d-]+)"[^>]*id="(contribution-day-component-[^"]+)"/g),m=>({date:m[1],contributionCount:counts.get(m[2])})).sort((a,b)=>a.date.localeCompare(b.date));
}
const [pulls,repos,days,profile,results]=await Promise.all([
  api('search/issues?q=author:'+user+'+is:pr+is:public&sort=created&order=desc&per_page=3'),
  api('users/'+user+'/repos?type=owner&sort=pushed&direction=desc&per_page=100'),
  calendar(),api('users/'+user),
  api('search/commits?q='+encodeURIComponent('author:'+user+' is:public -repo:'+user+'/'+user)+'&sort=committer-date&order=desc&per_page=25'),
]);
if(pulls.incomplete_results||days.length<360||days.some(d=>!Number.isInteger(d.contributionCount))||results.incomplete_results||!results.items.length)throw Error('Incomplete GitHub response');
const total=days.reduce((sum,d)=>sum+d.contributionCount,0);
const active=days.filter(d=>d.contributionCount).length;
const dateFormat=(day,opts)=>new Date(day).toLocaleDateString('en-US',{timeZone:'UTC',...opts});
const first=new Date(days[0].date).getUTCDay();
const colors=['#223e60','#285890','#387ccc','#65adfa','#b4deff'];
const labels=[['Contributions',total],['Active days',active],['Public repos',profile.public_repos],['Public commits',results.total_count]];
let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 268" width="100%" xmlns:xlink="http://www.w3.org/1999/xlink" role="group" aria-label="GitHub activity"><rect width="840" height="268" rx="16" fill="#10243e"/><g font-family="monospace" fill="#bbd3ed" font-size="14">\n';
// Keep the route inside the seven calendar rows, even across leap years.
const lastColumn = Math.floor((days.length + first - 1) / 7);
const route = [[0,3],[9,3],[9,1],[19,1],[19,5],[32,5],[32,2],[43,2],[43,4],[lastColumn,4]];
const points = route.map(([col,row]) => [32 + 15*col,126 + 15*row]);
const frames = points.map(([x,y], i) =>
  `${i*10}% {transform:translate(${x}px,${y}px)}`).join('\n');
svg += `<style>
.runner,.spark { display:none; pointer-events:none }
.day { cursor:crosshair; outline:none }
.detail { display:none; pointer-events:none }
.day:is(:hover,:focus-visible) .detail { display:inline }
.day:is(:hover,:focus-visible) .tile { stroke:#fff; stroke-width:2; fill:#268779 }
svg:has(.day:is(:hover,:focus-visible)) :is(.runner,.spark,.hint) { visibility:hidden }
@media (hover:none) {
  .day:focus .detail { display:inline }
  svg:has(.day:focus) :is(.runner,.spark,.hint) { visibility:hidden }
}
@media (prefers-reduced-motion:no-preference) {
  .week { animation: wave 7s ease-in-out infinite }
  svg:has(.day:is(:hover,:focus-visible)) .week { animation-play-state:paused }
  @media (hover:none) { svg:has(.day:focus) .week { animation-play-state:paused } }
  @keyframes wave {
    0%,16%,100% { transform:translateY(0) }
    8% { transform:translateY(-4px); filter:brightness(1.55) }
  }
  .fly { animation: bob 1.8s ease-in-out infinite alternate }
  .eyes { animation: blink 4s infinite }
  .jet { animation: thrust .45s ease-in-out infinite alternate }
  @keyframes bob { to { transform:translateY(-2px) } }
  @keyframes blink { 0%,45%,51%,100% {transform:scaleY(1)} 48% {transform:scaleY(.12)} }
  @keyframes thrust { to { opacity:.45; transform:translateX(-3px) } }
}
@media (prefers-reduced-motion:no-preference) {
  .runner { display:inline; animation: run 14s linear infinite, fade 14s linear infinite }
  .spark { display:inline; opacity:0; animation: pop 14s ease-out infinite }
  .number { animation: arrive .8s ease-out both }
  .pulse { animation: pulse 5s ease-in-out infinite }
  @keyframes run { ${frames} 100% {transform:translate(${points.at(-1)[0]}px,186px)} }
  @keyframes fade { 0%,98%,100% {opacity:0} 3%,91% {opacity:1} }
  @keyframes pop { 0% {opacity:1;transform:scale(.2)} 6%,100% {opacity:0;transform:scale(1.6)} }
  @keyframes arrive { from {opacity:.25;transform:translateY(6px)} }
  @keyframes pulse { 0%,100% {opacity:.4} 50% {opacity:1} }
}
</style>`;
function text(x,y,t,style=''){svg+='<text x="'+x+'" y="'+y+'" '+style+'>'+t+'</text>\n'}
labels.forEach(([title,value],i)=>{
  const ink = ['#91ccff','#7ce1cf','#cbb1ff','#ffcf91'][i];
  svg += `<rect class="pulse" style="animation-delay:-${i}s" x="${26+205*i}" y="82" width="58" height="3" rx="1.5" fill="${ink}"/>`;
  text(26+205*i,36,title);
  text(26+205*i,71,value,'class="number" style="animation-delay:'+i*100+'ms" fill="'+ink+'" font-size="28" font-weight="bold"');
});
svg += `<defs>
<g id="bot" class="fly">
  <circle r="16" fill="#6eeed5" opacity=".13"/>
  <path class="jet" d="M-12-2h-6m7 4h-4" stroke="#82fff1" stroke-width="2" stroke-linecap="round"/>
  <path d="M0-6v-5" stroke="#b0f8ff" stroke-width="2"/>
  <circle cy="-11" r="2.2" fill="#ffcc6e"/>
  <rect x="-10" y="-7" width="20" height="15" rx="5" fill="#80ffdf" stroke="#06192e" stroke-width="2"/>
  <rect x="-6" y="-4" width="14" height="9" rx="3" fill="#0a2442"/>
  <path class="eyes" d="M-1-1v3m5-3v3" stroke="white" stroke-width="2" stroke-linecap="round"/>
  <path d="M-6 9h3m5 0h3" stroke="#7cebd3" stroke-width="2" stroke-linecap="round"/>
</g></defs>`;
let last=-90, cells='';
days.forEach(({date,contributionCount:n},i)=>{
  const x=26+Math.floor((i+first)/7)*15;
  const y=120+((i+first)%7)*15;
  if(date.endsWith('-01')&&x-last>=49&&x<797){text(x,108,dateFormat(date,{month:'short'}));last=x}
  const label = dateFormat(date,{month:'short',day:'numeric',year:'numeric'})+
    ' · '+n+' contribution'+(n===1?'':'s');
  const color = colors[n===0?0:n<=2?1:n<=5?2:n<=10?3:4];
  if (i === 0 || (i + first) % 7 === 0) {
    if (i) cells += '</g>';
    cells += `<g class="week" style="animation-delay:${Math.floor((i + first) / 7) * 85}ms">`;
  }
  cells += `<g class="day" tabindex="0" aria-label="${label}">
<rect x="${x-1}" y="${y-1}" width="15" height="15" fill="transparent"/>
<rect class="tile" x="${x}" y="${y}" width="12" height="12" rx="3" fill="${color}"/>
<g class="detail"><text x="26" y="249" fill="#80ffdf">${label}</text>
<use xlink:href="#bot" x="${x+5}" y="${y-13}"/></g></g>
`;
});
svg += cells + '</g>';
for (const i of [1,3,5,7,9]) {
  const [x,y] = points[i];
  svg += `<g transform="translate(${x} ${y})"><path class="spark" style="animation-delay:${i*1.4}s" stroke="#ffda88" stroke-width="3" d="M0-8v-9M0 8v9M8 0h9M-8 0h-9M6 6l5 5M-6-6l-5-5M6-6l5-5M-6 6l-5 5"/></g>`;
}
svg += `<g class="runner"><use xlink:href="#bot"/></g>`;
text(26,249,'Last 12 months','class="hint"');
text(290,249,'Explore daily activity ↗','class="hint" fill="#7cebd3"');
text(638,249,'Less');
colors.forEach((color,i)=>{svg+='<rect x="'+(681+i*15)+'" y="238" width="12" height="12" rx="3" fill="'+color+'"/>'});
text(764,249,'More');
svg+='</g></svg>\n';
const summaries = {
  'xvo-cam': 'Pair a phone camera with your desktop over WebRTC.',
  'xvo-kit': 'Edit photos, PDFs and spreadsheets in your browser.',
  how: 'Reusable prompts and checklists for code review.',
};
const projects = repos.filter(r => !r.fork && !r.private && r.name !== user)
  .slice(0,3).map(r => [r.name, summaries[r.name] || r.description || r.full_name,
    'Pushed', r.pushed_at, r.html_url]);
const requests = pulls.items.map(p => [p.repository_url.split('/').slice(-2).join('/')+' #'+p.number,
  p.title, p.pull_request.merged_at ? 'Merged' : p.draft ? 'Draft' : p.state === 'open' ? 'Open' : 'Closed',
  p.created_at, p.html_url]);
const commits = results.items.slice(0,3).map(c => [c.repository.name, c.commit.message.split('\n')[0],
  c.sha.slice(0,7), c.commit.committer.date, c.html_url]);

const icons = {
  project: 'M4 3h16v18H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm-2 16q0-2 2-2h16M7 7v6',
  pr: 'M6 8v8M4 6a2 2 0 1 0 4 0a2 2 0 1 0-4 0M4 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0M16 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0M18 16V9q0-3-3-3h-3m3-3-3 3 3 3',
  commit: 'M2 12h5m10 0h5M7 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0',
};
const esc = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function wrap(value, limit, rows) {
  let rest = value.replace(/\s+/g,' ').trim();
  const lines = [];
  while (rest.length > limit && lines.length < rows - 1) {
    const space = rest.lastIndexOf(' ', limit);
    const end = space > limit / 2 ? space : limit;
    lines.push(rest.slice(0,end));
    rest = rest.slice(end).trim();
  }
  lines.push(rest.length > limit ? rest.slice(0,limit-1)+'…' : rest);
  return lines;
}
async function group(kind, heading, entries, color) {
  if (entries.length !== 3) throw Error('Incomplete '+kind+' feed');
  const cards = await Promise.all(entries.map(async ([repo,title,state,date,url],i) => {
    const when = dateFormat(date,{month:'short',day:'numeric',year:'numeric'});
    const accent = state === 'Merged' ? '#cbb1ff' : state === 'Open' ? '#79e3bf' : color;
    const alt = esc([repo,title,state,when].join(' · '));
    const image = `<svg xmlns="http://www.w3.org/2000/svg" width="270" height="164" viewBox="0 0 270 164">
<title>${alt}</title>
<style>
@media (prefers-reduced-motion:no-preference) {
  .track { animation: sweep 7s ease-in-out ${i*1.2}s infinite; }
  .symbol { animation: lift 7s ease-in-out ${i*1.2}s infinite; }
  @keyframes sweep { 0% {transform:translateX(0);opacity:0} 6% {opacity:1} 32%,100% {transform:translateX(203px);opacity:0} }
  @keyframes lift { 0%,18%,100% {transform:translateY(0)} 9% {transform:translateY(-3px)} }
}
</style>
<rect width="270" height="164" rx="14" fill="#10243e"/>
<g class="symbol"><path transform="translate(13 12) scale(.84)" d="${icons[kind]}" stroke="${accent}" fill="none" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></g>
<g font-family="monospace" font-size="12" fill="#bbd3ed">
<text x="40" y="26" fill="${accent}" font-weight="bold">${esc(wrap(repo,29,1)[0])}</text>
${wrap(title,28,3).map((line,j)=>`<text x="15" y="${57+21*j}" fill="#f2f7ff" font-size="14">${esc(line)}</text>`).join('\n')}
<path d="M15 118h240" stroke="#2c4665"/>
<path class="track" d="M15 118h37" stroke="${accent}" stroke-width="2" stroke-linecap="round"/>
<text x="15" y="145" fill="${accent}">${state}</text>
<text x="255" y="145" text-anchor="end">${when}</text>
</g></svg>\n`;
    const file = 'cards/'+kind+'-'+i+'.svg';
    await writeFile(file,image);
    return `<a href="${esc(url)}"><img width="32%" src="./${file}?v=${hash(image)}" alt="${alt}"></a>`;
  }));
  return '\n### '+heading+'\n\n<p align="center">\n'+cards.join('\n')+'\n</p>\n';
}
const readme = await readFile('README.md', 'utf8');
const markers = /<!-- activity -->[\s\S]*?<!-- \/activity -->/;
if (!markers.test(readme)) throw Error('Missing activity markers');
const block = [
  '<!-- activity -->',
  `[![${total} contributions across ${active} active days in the past year](./activity.svg?v=${hash(svg)})](https://raw.githubusercontent.com/EzRudeus/EzRudeus/main/activity.svg "Open the graph to explore daily contributions")`,
  await group('project','Latest projects',projects,'#7ce1cf'),
  await group('pr','Latest pull requests',requests,'#91ccff'),
  await group('commit','Latest commits',commits,'#ffcf91'),
  '<!-- /activity -->',
].join('\n');
await writeFile('activity.svg',svg);
await writeFile('README.md',readme.replace(markers, () => block));
