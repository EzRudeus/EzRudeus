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
let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 268" width="840" role="img" aria-label="GitHub activity"><rect width="840" height="268" rx="16" fill="#10243e"/><g font-family="monospace" fill="#bbd3ed" font-size="14">\n';
svg += `<style>
@media (prefers-reduced-motion: no-preference) {
  .week { animation: wave 7s ease-in-out infinite; }
  .number { animation: arrive .7s ease-out; }
  @keyframes wave { 0%, 16%, 100% { transform: translateY(0); } 8% { transform: translateY(-4px); filter: brightness(1.55); } }
  @keyframes arrive { from { opacity: .25; transform: translateY(6px); } }
}
</style>`;
function text(x,y,t,style=''){svg+='<text x="'+x+'" y="'+y+'" '+style+'>'+t+'</text>\n'}
labels.forEach(([title,value],i)=>{
  const ink = '#91ccff';
  text(26+205*i,36,title);
  text(26+205*i,71,value,'class="number" fill="'+ink+'" font-size="28" font-weight="bold"');
});
let last=-90, cells='';
days.forEach(({date,contributionCount:n},i)=>{
  const x=26+Math.floor((i+first)/7)*15;
  const y=120+((i+first)%7)*15;
  if(date.endsWith('-01')&&x-last>=49&&x<797){text(x,108,dateFormat(date,{month:'short'}));last=x}
  if (!i || (i+first)%7 === 0) {
    if (i) cells += '</g>';
    cells += `<g class="week" style="animation-delay:${Math.floor((i+first)/7)*85}ms">`;
  }
  cells+='<rect x="'+x+'" y="'+y+'" width="12" height="12" rx="3" fill="'+colors[n===0?0:n<=2?1:n<=5?2:n<=10?3:4]+'"/>\n';
});
svg += cells+'</g>';
text(26,249,'Last 12 months');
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
<rect width="270" height="164" rx="14" fill="#10243e"/>
<path transform="translate(13 12) scale(.84)" d="${icons[kind]}" stroke="${accent}" fill="none" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
<g font-family="monospace" font-size="12" fill="#bbd3ed">
<text x="40" y="26" fill="${accent}" font-weight="bold">${esc(wrap(repo,29,1)[0])}</text>
${wrap(title,28,3).map((line,j)=>`<text x="15" y="${57+21*j}" fill="#f2f7ff" font-size="14">${esc(line)}</text>`).join('\n')}
<path d="M15 118h240" stroke="#2c4665"/>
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
  `![${total} contributions across ${active} active days in the past year](./activity.svg?v=${hash(svg)})`,
  await group('project','Latest projects',projects,'#7ce1cf'),
  await group('pr','Latest pull requests',requests,'#91ccff'),
  await group('commit','Latest commits',commits,'#ffcf91'),
  '<!-- /activity -->',
].join('\n');
await writeFile('activity.svg',svg);
await writeFile('README.md',readme.replace(markers, () => block));
