import { colors as accents, dither, featured, writeCard } from './cards.mjs';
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
const [days,profile,results,pulls]=await Promise.all([
  calendar(),api('users/'+user),
  api('search/commits?q='+encodeURIComponent('author:'+user+' is:public -repo:'+user+'/'+user)+'&sort=committer-date&order=desc&per_page=25'),
  api('search/issues?q=author:'+user+'+is:pr+is:public&sort=updated&order=desc&per_page=3')
]);
if(days.length<360||days.some(d=>!Number.isInteger(d.contributionCount))||pulls.incomplete_results||results.incomplete_results||!results.items.length)throw Error('Incomplete GitHub response');
const total=days.reduce((sum,d)=>sum+d.contributionCount,0);
const active=days.filter(d=>d.contributionCount).length;
const dateFormat=(day,opts)=>new Date(day).toLocaleDateString('en-US',{timeZone:'UTC',...opts});
const first=new Date(days[0].date).getUTCDay();
const colors=['#20312f','#286b57','#37a37a','#65d9a5','#a8ffda'];
const labels=[['Contributions',total],['Active days',active],['Public repos',profile.public_repos],['Project commits',results.total_count]];
let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 268" width="840" role="img" aria-label="GitHub activity"><rect width="840" height="268" rx="16" fill="#0c1515"/><g font-family="monospace" fill="#b8cbc8" font-size="14">\n';
function text(x,y,t,style=''){svg+='<text x="'+x+'" y="'+y+'" '+style+'>'+t+'</text>\n'}
labels.forEach(([title,value],i)=>{
  const ink = [accents.mint, accents.gold, accents.lilac, accents.sky][i];
  svg += '<path transform="translate('+(149+205*i)+' 45) scale(.43) translate(-730 0)" fill="'+ink+'" opacity=".45" d="'+dither(65)+'"/>';
  text(26+205*i,36,title);
  text(26+205*i,71,value,'fill="'+ink+'" font-size="28" font-weight="bold"');
});
let last=-90;
days.forEach(({date,contributionCount:n},i)=>{
  const x=26+Math.floor((i+first)/7)*15;
  const y=120+((i+first)%7)*15;
  if(date.endsWith('-01')&&x-last>=49&&x<797){text(x,108,dateFormat(date,{month:'short'}));last=x}
  svg+='<rect x="'+x+'" y="'+y+'" width="12" height="12" rx="3" fill="'+colors[n===0?0:n<=2?1:n<=5?2:n<=10?3:4]+'"/>\n';
});
text(26,249,'Last 12 months');
text(638,249,'Less');
colors.forEach((color,i)=>{svg+='<rect x="'+(681+i*15)+'" y="238" width="12" height="12" rx="3" fill="'+color+'"/>'});
text(764,249,'More');
svg+='</g></svg>\n';
const intro = await writeCard({
  id:'intro', kind:'intro', color:'mint', heading:'Hi, I’m Rudy.', badge:'Open to work',
  detail:'Recent graduate building tools with TypeScript and React.',
  url:'https://ezrudys.vercel.app/',
});
const projects = await Promise.all(featured.map(writeCard));
const reviews = await Promise.all(pulls.items.map((pr,i)=>{
  const project=pr.repository_url.split('/').slice(-2).join('/');
  const badge=pr.pull_request.merged_at?'Merged':pr.state==='open'?'Open':'Closed';
  const color={Merged:'lilac',Open:'mint',Closed:'rose'}[badge];
  return writeCard({id:'pr-'+i,kind:'pull',color,heading:project+' #'+pr.number,
    detail:pr.title,badge,url:pr.html_url});
}));
const commits = await Promise.all(results.items.slice(0,5).map((item,i)=>{
  const when=dateFormat(item.commit.committer.date,{month:'short',day:'numeric'});
  return writeCard({id:'commit-'+i,kind:'commit',color:'sky',heading:item.repository.name,
    badge:when+' · '+item.sha.slice(0,7),detail:item.commit.message.split(/\r?\n/)[0],url:item.html_url});
}));
const contact = await writeCard({
  id:'contact',kind:'mail',color:'gold',heading:'Get in touch',badge:'avixwz@gmail.com',
  detail:'Available for full-time roles and freelance projects.',url:'mailto:avixwz@gmail.com',
});
const readme=await readFile('README.md','utf8');
const block=[
  '<!-- activity -->',intro,'## Featured projects',...projects,'## GitHub activity',
  '![GitHub activity: '+total+' contributions on '+active+' days over the last year](./activity.svg)',
  '### Recent pull requests',...reviews,'### Recent commits',...commits,contact,'<!-- /activity -->'
].join('\n\n');
if(!/<!-- activity -->[\s\S]*?<!-- \/activity -->/.test(readme))throw Error('Missing activity markers');
await writeFile('activity.svg',svg);
await writeFile('README.md',readme.replace(/<!-- activity -->[\s\S]*?<!-- \/activity -->/,()=>block));
