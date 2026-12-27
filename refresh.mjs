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
  text(26+205*i,36,title);
  text(26+205*i,71,value,'fill="#a8ffda" font-size="28" font-weight="bold"');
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
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replace(/[\\|\x60*_[\]~]/g,'\\$&');
const rows=results.items.slice(0,5).map(item=>{
  const repo=item.repository;
  const msg=item.commit.message.split(/\r?\n/)[0].trim();
  const title=escape(msg.length>65?msg.slice(0,62)+'…':msg);
  const when=dateFormat(item.commit.committer.date,{month:'short',day:'numeric'});
  return '| '+when+' | ['+escape(repo.name)+']('+repo.html_url+') | ['+title+']('+item.html_url+') |';
});
const readme=await readFile('README.md','utf8');
const reviews=pulls.items.map(pr=>{
  const project=pr.repository_url.split('/').slice(-2).join('/');
  const state=pr.pull_request.merged_at?'Merged':pr.state==='open'?'Open':'Closed';
  const title=pr.title.length>64?pr.title.slice(0,61)+'…':pr.title;
  return '| '+state+' | '+escape(project)+' | ['+escape(title)+']('+pr.html_url+') |';
});
const block=[
  '<!-- activity -->','',
  '![GitHub activity: '+total+' contributions on '+active+' days over the last year](./activity.svg)',
  '', '<br>', '', '### Recent pull requests', '',
  '| Status | Repository | Pull request |','| --- | --- | --- |',...reviews,
  '', '<br>', '', '### Recent commits', '',
  '| Date | Project | Change |','| --- | --- | --- |',...rows,
  '', '<sub>Updated automatically from public GitHub activity. Project commits exclude profile updates.</sub>',
  '', '<!-- /activity -->'
].join('\n');
if(!/<!-- activity -->[\s\S]*?<!-- \/activity -->/.test(readme))throw Error('Missing activity markers');
await writeFile('activity.svg',svg);
await writeFile('README.md',readme.replace(/<!-- activity -->[\s\S]*?<!-- \/activity -->/,()=>block));
