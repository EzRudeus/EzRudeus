const moods = {
  sleep: ['Sleeping', 'No recent public project commits', '#a2b2ec'],
  fix: ['Bug hunting', 'Working through a fix', '#ffd592'],
  build: ['Building', 'A new feature is taking shape', '#9affd4'],
  ship: ['Celebrating', 'A change just landed', '#a1f4ff'],
  happy: ['In the zone', 'Fresh work on a project', '#9affd4'],
};

export function mood(items, now = Date.now()) {
  const latest = items.find(({commit, repository}) => {
    const age = now - Date.parse(commit.committer.date);
    return repository.full_name.toLowerCase() !== 'ezrudeus/ezrudeus' &&
      age >= 0 && age < 3600000;
  });
  if (!latest) return 'sleep';
  const title = latest.commit.message.split(/\r?\n/)[0];
  if (/\b(merge[ds]?|release[ds]?|deploy(ed)?|ship(ped)?)\b/i.test(title)) return 'ship';
  if (/\b(fix(es|ed)?|bug|repair|patch|resolve[ds]?|hotfix)\b/i.test(title)) return 'fix';
  if (/\b(feat|add(ed|s)?|implement(ed)?|build|create[ds]?)\b/i.test(title)) return 'build';
  return 'happy';
}

export function render(key) {
  const [label, detail, color] = moods[key];
  const sleep = key === 'sleep', ship = key === 'ship', fix = key === 'fix';
  const hand = {happy:'wave',ship:'cheer',build:'tap',fix:'scan',sleep:'rest'}[key];
  const eye = x => ship
    ? `<path d="M${x} 49v14m-7-7h14" stroke="${color}" stroke-width="5" stroke-linecap="round"/>`
    : sleep || fix
      ? `<path d="M${x-6} 57q6 ${sleep?5:0} 12 0" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round"/>`
      : `<rect x="${x-4}" y="48" width="8" height="15" rx="4"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="156" viewBox="0 0 520 156" role="img" aria-label="Dot — ${label}. ${detail}">
<style>
.bot{animation:${ship?'bounce':sleep?'breathe':'hover'} ${ship?1.4:sleep?3.6:2.6}s ease-in-out infinite}
.head{transform-origin:84px 82px;animation:tilt ${sleep?4:3}s ease-in-out infinite}
.eyes{transform-origin:84px 56px;animation:blink 3.4s infinite}
.right{transform-origin:107px 99px;animation:${hand} ${key==='happy'?3:1.8}s ease-in-out infinite}
.left{transform-origin:61px 99px;animation:${ship?'yay':'swing'} 1.8s ease-in-out infinite}
.light{animation:pulse 1.5s ease-in-out infinite}
.shadow{transform-origin:84px 139px;animation:pulse 2.6s ease-in-out infinite}
.zz{animation:drift 2.4s infinite}
@keyframes hover{50%{transform:translateY(-8px)}}
@keyframes breathe{50%{transform:translateY(4px)}}
@keyframes bounce{40%{transform:translateY(-12px)}65%{transform:translateY(3px)}}
@keyframes tilt{35%,60%{transform:rotate(${sleep?9:fix?-8:6}deg)}}
@keyframes blink{0%,42%,49%,100%{transform:scaleY(1)}45%,46%{transform:scaleY(.09)}}
@keyframes wave{0%,80%,100%{transform:rotate(0)}20%,42%,64%{transform:rotate(-107deg)}31%,53%{transform:rotate(-66deg)}}
@keyframes cheer{50%{transform:rotate(-110deg)}}
@keyframes yay{50%{transform:rotate(110deg)}}
@keyframes swing{50%{transform:rotate(18deg)}}
@keyframes tap{25%,75%{transform:rotate(-52deg)}0%,50%,100%{transform:rotate(-12deg)}}
@keyframes scan{50%{transform:rotate(-48deg)}}
@keyframes rest{50%{transform:rotate(9deg)}}
@keyframes pulse{50%{opacity:.35}}
@keyframes drift{0%{opacity:0}35%{opacity:1}100%{opacity:0;transform:translate(13px,-21px)}}
@media(prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<defs>
<linearGradient id="shell" x2="0" y2="1"><stop stop-color="#f4fffc"/><stop offset="1" stop-color="#96b6bb"/></linearGradient>
<radialGradient id="halo"><stop stop-color="${color}" stop-opacity=".17"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>
</defs>
<rect x=".5" y=".5" width="519" height="155" rx="19" fill="#0c1515" stroke="#243736"/>
<circle cx="84" cy="78" r="78" fill="url(#halo)"/>
<g fill="${color}">
<ellipse class="shadow" cx="84" cy="139" rx="31" ry="4" opacity=".2"/>
<g class="bot">
<g class="left"><path d="M61 99l-14 9" stroke="#68828b" stroke-width="9"/><rect x="36" y="99" width="17" height="24" rx="8" fill="url(#shell)" transform="rotate(28 44 111)"/></g>
<g class="right"><path d="M107 99l16 9" stroke="#68828b" stroke-width="9"/><rect x="116" y="98" width="18" height="26" rx="9" fill="url(#shell)" transform="rotate(-28 125 111)"/><circle cx="125" cy="111" r="4" fill="#28454b"/></g>
<rect x="61" y="113" width="17" height="15" rx="7" fill="#728e98"/><rect x="90" y="113" width="17" height="15" rx="7" fill="#728e98"/>
<rect x="58" y="81" width="52" height="40" rx="18" fill="url(#shell)"/>
<rect x="70" y="94" width="28" height="14" rx="7" fill="#17282e"/>
<path class="light" d="M84 105l-5-5q0-5 5-2 5-3 5 2z"/>
<g class="head">
<path d="M84 38V21" stroke="#99bdc0" stroke-width="4"/>
<circle class="light" cx="84" cy="21" r="6"/>
<rect x="34" y="46" width="100" height="23" rx="8"/>
<rect x="41" y="29" width="86" height="57" rx="23" fill="url(#shell)"/>
<rect x="48" y="36" width="72" height="43" rx="17" fill="#0b1a24"/>
<g class="eyes">${eye(67)}${eye(101)}</g>
${sleep?'<circle cx="84" cy="68" r="3"/>':`<path d="M78 65q6 ${fix?0:8} 12 0" fill="none" stroke="${color}" stroke-width="3.5" stroke-linecap="round"/>`}
<path d="M59 66h6m38 0h6" stroke="#ff969a" stroke-width="3" stroke-linecap="round"/>
</g></g>
${sleep?'<text x="123" y="42" class="zz" font-family="monospace" font-size="16">Z z</text>':'<path d="M140 29v14m-7-7h14M28 78v8m-4-4h8" class="light" stroke="'+color+'" stroke-width="2"/>'}
</g>
<g font-family="system-ui,sans-serif">
<text x="178" y="39" font-size="13" font-weight="600" letter-spacing="2" fill="${color}">DOT / COMMIT MOOD</text>
<text x="177" y="78" font-size="28" font-weight="700" fill="#eef9f4">${label}</text>
<text x="178" y="106" font-size="16" fill="#b8cbc8">${detail}</text>
<text x="178" y="130" font-size="13" fill="#95aaa6">Based on the last hour of public commits</text>
</g></svg>\n`;
}
