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
  const asleep = key === 'sleep';
  const eyes = asleep ? ['0000000','0000000','1110111'] :
    key === 'fix' ? ['1000001','0100010','0010100'] :
    key === 'ship' ? ['0100010','1110111','0100010'] :
    ['0100010','1010101','0000000'];
  const mouth = asleep ? ['0001000','0010100','0001000'] :
    key === 'fix' ? ['0000000','0011100','0000000'] :
    ['0100010','0011100','0000000'];
  const pixels = [...eyes,'0000000',...mouth].map((row,y) =>
    [...row].map((v,x) => v === '1' ?
      '<circle cx="'+(64+8*x)+'" cy="'+(60+7*y)+'" r="3.2"/>' : '').join('')
  ).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="156" viewBox="0 0 520 156" role="img" aria-label="Dot — ${label}. ${detail}">
<style>
.bot{animation:float ${asleep?'4s':'2s'} ease-in-out infinite}
.beacon{animation:pulse 2s ease-in-out infinite}
.z{animation:drift 3s ease-out infinite}
@keyframes float{50%{transform:translateY(${asleep?'3':'-6'}px)}}
@keyframes pulse{50%{opacity:.35}}
@keyframes drift{0%{opacity:0}35%{opacity:1}100%{opacity:0;transform:translate(10px,-18px)}}
@media(prefers-reduced-motion:reduce){.bot,.beacon,.z{animation:none}}
</style>
<rect x=".5" y=".5" width="519" height="155" rx="19" fill="#0c1515" stroke="#243736"/>
<defs><pattern id="grid" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="1" fill="#324444"/></pattern></defs>
<rect x="12" y="12" width="152" height="132" rx="14" fill="url(#grid)"/>
<ellipse cx="88" cy="127" rx="32" ry="4" fill="${color}" opacity=".10"/>
<g fill="${color}" class="bot">
<path d="M88 48V34" stroke="${color}" stroke-width="3"/>
<circle class="beacon" cx="88" cy="30" r="5"/>
<rect x="34" y="70" width="108" height="22" rx="7" opacity=".75"/>
<rect x="43" y="45" width="90" height="72" rx="20" fill="#102320" stroke="${color}" stroke-width="3"/>
${pixels}
${asleep?'<text x="127" y="43" class="z" font-family="monospace" font-size="16">Zz</text>':'<path d="M140 33v14m-7-7h14" class="beacon" stroke="currentColor" color="'+color+'" stroke-width="2"/>'}
</g>
<g font-family="system-ui,sans-serif">
<text x="186" y="40" font-size="13" font-weight="600" letter-spacing="2" fill="${color}">DOT / COMMIT MOOD</text>
<text x="185" y="79" font-size="28" font-weight="700" fill="#eef9f4">${label}</text>
<text x="186" y="107" font-size="16" fill="#b8cbc8">${detail}</text>
<text x="186" y="131" font-size="13" fill="#95aaa6">Based on the last hour of public commits</text>
</g></svg>\n`;
}
