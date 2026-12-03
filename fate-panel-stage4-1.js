// Fate panel, stage 4. Local loader: run this file as a browser DevTools Snippet.
(() => {
  'use strict';
  if (document.querySelector('#fate-panel-stage1,#fate-panel-stage2,#fate-panel-stage3')) {
    alert('Reload the game tab to close the older panel, then load Stage 4.');
    return;
  }
  if (document.getElementById('fate-panel-stage4')) return;
  const key = 'fate-panel.stage1.settings';
  const effects = ['Frenzy','Click Frenzy','Building Special','Elder Frenzy','Lucky','Cookie Storm','Cookie Storm Drop','Sugar Lump','Blab','Clot','Ruin','Cursed Finger'];
  const settings = {stage:4, master: false, status: false, planner: false, combo: false, rehearsal: false, live: false, sell: false, buy: false, mode: '1', dry: true, depth: 100, wanted: []};
  let storageError = '';
  try {
    const saved = JSON.parse(localStorage.getItem(key)) || {};
    for (const name of Object.keys(settings)) {
      if (typeof settings[name] === 'boolean' && typeof saved[name] === 'boolean') settings[name] = saved[name];
    }
    if (saved.stage !== 4) settings.dry = true;
    if (['1','2','4'].includes(saved.mode)) settings.mode = saved.mode;
    if (Number.isInteger(saved.depth) && saved.depth >= 1 && saved.depth <= 1000) settings.depth = saved.depth;
    if (Array.isArray(saved.wanted)) settings.wanted = effects.filter(e => saved.wanted.includes(e));
  } catch { storageError = 'Saved settings unavailable.'; }

  // String-seeded ARC4 stream matching the seedrandom bundled with both games.
  // All state belongs to this invocation. The game's Math.random is never reseeded.
  function makeRandom(seed) {
    const bytes = [];
    let smear = 0;
    for (let i = 0; i < seed.length; i++) {
      const index = i & 255;
      smear ^= (bytes[index] || 0) * 19;
      bytes[index] = (smear + seed.charCodeAt(i)) & 255;
    }
    const s = Array.from({length: 256}, (_, i) => i);
    let j = 0;
    for (let i = 0; i < 256; i++) {
      j = (j + s[i] + bytes[i % bytes.length]) & 255;
      [s[i], s[j]] = [s[j], s[i]];
    }
    let i = 0;
    j = 0;
    function byte() {
      i = (i + 1) & 255;
      j = (j + s[i]) & 255;
      [s[i], s[j]] = [s[j], s[i]];
      return s[(s[i] + s[j]) & 255];
    }
    for (let k = 0; k < 256; k++) byte();
    return () => {
      let n = 0, d = 256 ** 6, extra = 0;
      for (let k = 0; k < 6; k++) n = n * 256 + byte();
      while (n < 2 ** 52) {
        n = (n + extra) * 256;
        d *= 256;
        extra = byte();
      }
      while (n >= 2 ** 53) { n /= 2; d /= 2; extra >>>= 1; }
      return (n + extra) / d;
    };
  }
  function predict(seed, cast, chance, extraSprite, buildings, dragonflight) {
    // Replay the same seed for both hypothetical branches. Only one is live.
    function branch(backfire) {
      const rand = makeRandom(seed + '/' + cast);
      const roll = rand();
      if (extraSprite) rand();
      rand(); rand(); // shimmer x and y
      let choices;
      if (backfire) {
        choices = ['Clot', 'Ruin'];
        if (rand() < 0.1) choices.push('Cursed Finger', 'Elder Frenzy');
        if (rand() < 0.003) choices.push('Sugar Lump');
        if (rand() < 0.1) choices = ['Blab'];
      } else {
        choices = ['Frenzy', 'Lucky'];
        if (!dragonflight) choices.push('Click Frenzy');
        if (rand() < 0.1) choices.push('Cookie Storm', 'Cookie Storm', 'Blab');
        if (buildings >= 10 && rand() < 0.25) choices.push('Building Special');
        if (rand() < 0.15) choices = ['Cookie Storm Drop'];
        if (rand() < 0.0001) choices.push('Sugar Lump');
      }
      return {roll, effect: choices[Math.floor(rand() * choices.length)]};
    }
    const success = branch(false), failure = branch(true);
    return [cast, success.roll < 1 - chance ? 'Success' : 'Backfire', success.effect, failure.effect];
  }

  const host = document.createElement('div');
  host.id = 'fate-panel-stage4';
  host.style.cssText = 'position:fixed;bottom:8px;right:8px;z-index:99999';
  document.body.append(host);
  const root = host.attachShadow({mode:'open'});
  root.innerHTML = `<style>
    :host{color:#fff;font:14px/1.45 system-ui} details{background:#292320;border:1px solid #99826b;border-radius:6px;padding:8px;max-width:min(560px,90vw);box-shadow:0 2px 12px #0009}
    section{max-height:61vh;overflow:auto} summary,label{cursor:pointer} label{display:inline-block;margin:4px 9px 2px 0}
    pre{white-space:pre-wrap;font:inherit;margin:6px 0} table{border-collapse:collapse;width:100%} td,th{text-align:left;padding:2px 6px;border-top:1px solid #61564b}
    .live{background:#394c37;font-weight:600} small{color:#dfcbb5}
  </style><details open><summary>FtHoF · Stage 4.1</summary><section><div id="controls"></div>
  <small>Alt+Shift+X turns master off</small><pre id="message"></pre><pre id="stats"></pre>
  <fieldset id="finder" hidden><legend>Combo finder</legend>
  <label>Search depth (1–1000 casts) <input id="depth" type="number" min="1" max="1000" step="1"></label>
  <div>Choose effects for consecutive casts, in any order.</div><div id="effects"></div>
  <button id="search" type="button">Find combos</button><pre id="results" aria-live="polite"></pre></fieldset>
  <fieldset id="sim" hidden><legend>Cast rehearsal</legend>
  <label>Mode <select id="mode"><option value="1">Single</option><option value="2">Double</option><option value="4">Quad</option></select></label>
  <label>Start <select id="target"></select></label><button type="button" id="rehearse">Rehearse</button>
  <div>Snapshot only. Spawned cookies stay on screen between casts. No passive income or mana regeneration.</div>
  <pre id="preview" aria-live="polite"></pre></fieldset>
  <fieldset id="liveBox" hidden><legend>Live single or double cast</legend>
  <div>Rehearse the next cast with Dry run on. Switch Dry run off to queue that exact plan.</div>
  <button id="execute" type="button">Run rehearsed casts</button><pre id="liveStatus" aria-live="polite"></pre></fieldset>
  <div id="forecast"></div><details><summary>Action log</summary><pre id="log"></pre></details></section></details>`;
  const el = id => root.getElementById(id);
  const history = [];
  function log(message) {
    history.unshift(new Date().toLocaleTimeString() + ' ' + message);
    history.length = Math.min(history.length, 80);
    el('log').textContent = history.join('\n');
    console.info('[FtHoF panel]', message);
  }
  const inputs = {};
  function save() {
    try { localStorage.setItem(key, JSON.stringify(settings)); storageError = ''; }
    catch { storageError = 'Settings apply to this tab only. Storage write failed.'; }
  }
  function change(name, value, reason) {
    if (queued !== null || (name === 'master' && !value)) cancel(reason);
    settings[name] = inputs[name].checked = value;
    save();
    log(reason + ' · ' + name + (value ? ' on' : ' off'));
    render();
  }
  for (const [name, title] of Object.entries({master:'Master',status:'Live readings',planner:'Forecast',combo:'Combo finder',rehearsal:'Cast rehearsal',live:'Live casts',sell:'Sell towers',buy:'Rebuy towers',dry:'Dry run'})) {
    const label = document.createElement('label');
    const input = inputs[name] = document.createElement('input');
    input.type = 'checkbox';
    input.checked = settings[name];
    input.onchange = () => change(name, input.checked, 'Control');
    label.append(input, title);
    el('controls').append(label);
  }
  window.addEventListener('keydown', event => {
    if (event.altKey && event.shiftKey && event.code === 'KeyX' && !event.repeat) {
      change('master', false, 'Abort hotkey');
    }
  });
  function readings(g, m) {
    const obj = g.Objects;
    const mini = building => building.level > 0 && building.minigameLoaded && building.minigame;
    const temple = mini(obj.Temple), market = mini(obj.Bank);
    const loans = [2,4,5].map((level,i) => {
      const id = i + 1;
      if (!market || market.officeLevel < level) return id + ' locked';
      if (g.hasBuff('Loan ' + id)) return id + ' active';
      if (g.hasBuff('Loan ' + id + ' (interest)')) return id + ' interest';
      return id + ' available';
    });
    const slots = !temple ? [] : ['Diamond','Ruby','Jade'].map((name,i) =>
      name + ' ' + (temple.godsById[temple.slot[i]]?.name || 'empty'));
    return [
      'Seed ' + g.seed + ' · Season ' + (g.season || 'none'),
      'Wizard towers ' + obj['Wizard tower'].amount + ' (level ' + obj['Wizard tower'].level + ') · Cursors ' + obj.Cursor.amount + ' · Farms ' + obj.Farm.amount,
      m ? 'Mana ' + m.magic.toFixed(2) + ' / ' + m.magicM + ' · Total spells ' + m.spellsCastTotal : 'Grimoire unavailable',
      'Buildings owned ' + g.BuildingsOwned,
      'Active buffs · ' + (Object.keys(g.buffs).filter(name => g.hasBuff(name)).join(', ') || 'none'),
      'Golden/wrath on screen ' + g.shimmers.filter(s => s.type === 'golden').length + ' · Count used for backfire ' + g.shimmerTypes.golden.n,
      'Auras · ' + [g.dragonAura,g.dragonAura2].map(id => g.dragonAuras[id].name).join(' / '),
      'Pantheon · ' + (temple ? slots.join(' / ') : 'unavailable'),
      'Sugar lumps ' + g.lumps + ' · Loans · ' + loans.join(', ')
    ].join('\n');
  }
  let cached = '';
  function predictionInputs(g,m) {
    const spell = m.spells['hand of fate'];
    const chance = m.getFailChance(spell);
    const extra = ['valentines','easter'].includes(g.season) ||
      (g.version === 2.058 && ['fools','halloween'].includes(g.season));
    const args = [g.seed,m.spellsCastTotal,chance,extra,g.BuildingsOwned,!!g.hasBuff('Dragonflight')];
    if (!Number.isFinite(chance) || !Number.isSafeInteger(m.spellsCastTotal) || typeof g.seed !== 'string') throw Error('Invalid spell inputs');
    return args;
  }
  function forecast(args) {
    const [, ,chance,extra] = args;
    const signature = JSON.stringify(args);
    if (cached === signature) return;
    const table = document.createElement('table');
    function row(values, header, active) {
      const tr = table.insertRow();
      values.forEach((value,i) => {
        const cell = document.createElement(header ? 'th' : 'td');
        cell.textContent = value;
        if (i === active) cell.className = 'live';
        tr.append(cell);
      });
    }
    row(['Cast index','Live branch','If success','If backfire'],true);
    for (let i=0;i<10;i++) {
      const values = predict(args[0],args[1]+i,...args.slice(2));
      row(values,false,values[1] === 'Success' ? 2 : 3);
    }
    const note = document.createElement('p');
    note.textContent = 'Backfire ' + (Math.min(1,chance)*100).toFixed(2) + '% · ' +
      (extra ? 'One change' : 'No change') + '. First row is next. Later rows assume the same conditions. Effects are assigned at cast time.';
    el('forecast').replaceChildren(note,table);
    cached = signature;
  }
  function clearForecast() { cached = ''; el('forecast').replaceChildren(); }

  // A match is a window of k consecutive live-branch results containing
  // all k distinct requested effects. Keep overlapping windows.
  function findCombos(args, depth, wanted) {
    const sequence = [];
    const matches = [];
    for (let offset = 0; offset < depth; offset++) {
      const index = args[1] + offset;
      const row = predict(args[0], index, ...args.slice(2));
      sequence.push(row[row[1] === 'Success' ? 2 : 3]);
      if (sequence.length < wanted.length) continue;
      const window = sequence.slice(-wanted.length);
      if (wanted.every(effect => window.includes(effect))) {
        matches.push({index: index - wanted.length + 1, effects: window});
      }
    }
    return matches;
  }
  let resultSignature = '';
  function invalidate(message = '') {
    if (resultSignature) { resetTargets(); el('preview').textContent = ''; }
    resultSignature = '';
    el('results').textContent = message;
  }
  el('depth').value = settings.depth;
  function readDepth() {
    const depth = el('depth').valueAsNumber;
    return Number.isInteger(depth) && depth >= 1 && depth <= 1000 ? depth : null;
  }
  el('depth').oninput = () => {
    invalidate();
    const depth = readDepth();
    if (depth !== null && settings.depth !== depth) {
      settings.depth = depth;
      save();
      log('Search depth ' + depth);
    }
  };
  for (const effect of effects) {
    const label = document.createElement('label');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = settings.wanted.includes(effect);
    box.onchange = () => {
      settings.wanted = box.checked ? [...settings.wanted,effect] : settings.wanted.filter(e => e !== effect);
      save();
      log(effect + (box.checked ? ' selected' : ' removed'));
      invalidate();
    };
    label.append(box,effect);
    el('effects').append(label);
  }
  el('search').onclick = () => {
    render(); // Recheck live state even between timer ticks.
    if (el('finder').hidden || el('search').disabled) return;
    const depth = readDepth(), wanted = settings.wanted;
    if (!depth || !wanted.length || depth < wanted.length) {
      invalidate('Select at least one effect and enter a depth from 1 to 1000 large enough for the combo.');
      log('Search stopped: check effects and depth');
      return;
    }
    try {
      const g = window.Game;
      const args = predictionInputs(g,g.Objects['Wizard tower'].minigame);
      const matches = findCombos(args,depth,wanted);
      resetTargets();
      el('preview').textContent = '';
      for (const match of matches.slice(0,20)) el('target').add(new Option('#' + match.index + ' · ' + match.effects.join(' → '),String(match.index)));
      const lines = matches.slice(0,20).map(hit => {
        const ahead = hit.index - args[1];
        return '#' + hit.index + ' (+' + ahead + ')  ' + hit.effects.join(' → ');
      });
      const summary = matches.length + ' matches in ' + depth + ' casts starting at #' + args[1];
      el('results').textContent = [summary, ...lines,
        matches.length > 20 ? 'Showing first 20 matches.' : '',
        'Assumes the current season, buffs and counted cookies at each cast.'].filter(Boolean).join('\n');
      resultSignature = JSON.stringify(args);
      log(summary);
    } catch (err) {
      invalidate('Search stopped: ' + err.message);
      log(el('results').textContent);
    }
  };

  function capacity(count, level) {
    return Math.floor(4 + count ** 0.6 + Math.log((count + (level - 1) * 10) / 15 + 1) * 15);
  }
  const formatNumber = value => value.toLocaleString('en-US', {maximumSignificantDigits: 7});
  function snapshot(g) {
    const tower = g.Objects['Wizard tower'], m = tower.minigame;
    const spell = m.spells['hand of fate'];
    const discount = g.version === 2.058 ? 1 - 0.1 * g.auraMult('Supreme Intellect') : 1;
    const priceAt = n => Math.ceil(g.modifyBuildingPrice(tower,
      tower.basePrice * g.priceIncrease ** Math.max(0, n - tower.free)));
    return {
      args: predictionInputs(g,m), bank: g.cookies, mana: m.magic, max: m.magicM,
      towers: tower.amount, level: tower.level, golden: g.shimmerTypes.golden.n,
      lumps: g.lumps, refillReady: !!g.canRefillLump(), refund: tower.getSellMultiplier(),
      priceAt, livePrice: tower.getPrice(), liveCost: m.getSpellCost(spell),
      cost: max => Math.floor((spell.costMin + spell.costPercent * max) * discount),
      protectedCounts: ['Farm','Bank','Temple','Wizard tower'].map(name => [name,g.Objects[name].amount])
    };
  }
  // Immediate sequence, no mana regeneration or cookie clicks between casts.
  // Trade quotes follow buy()/sell() per-unit rounding, including free buildings.
  function simulate(s, count, start) {
    const steps = [], actions = [];
    const require = (ok, reason) => { if (!ok) throw Error(reason); };
    let mana = s.mana, bank = s.bank, towers = s.towers, cast = 0, tradeCost = 0;
    const maxAt = n => capacity(n,s.level);
    const describe = formatNumber;
    function castOne() {
      const cost = s.cost(maxAt(towers));
      require(mana >= cost, 'Cast ' + (cast+1) + ' needs ' + cost + ' mana; available ' + describe(mana) + '.');
      const [seed,,chance,extra,buildings,df] = s.args;
      const adjusted = chance + 0.15 * cast;
      const row = predict(seed,start+cast,adjusted,extra,buildings-(s.towers-towers),df);
      const effect = row[row[1] === 'Success' ? 2 : 3];
      actions.push({kind:'cast',index:start+cast,towers,cost,chance:adjusted,golden:s.golden+cast,branch:row[1],effect});
      steps.push('#' + row[0] + ' · ' + row[1] + ' · ' + effect + ' | mana ' + describe(mana) + ' → ' + describe(mana-cost) +
        ' | ' + (s.golden+cast) + ' counted | backfire ' + describe(Math.min(1,adjusted)*100) + '%');
      mana -= cost;
      cast++;
    }
    function pair() {
      castOne();
      // Largest affordable tower count minimizes the number traded this pair.
      let low = 1, high = s.towers, keep = 0;
      while (low <= high) {
        const mid = low + Math.floor((high-low)/2);
        if (s.cost(maxAt(mid)) <= mana) { keep = mid; low = mid+1; }
        else high = mid-1;
      }
      // Trading a few more towers in the first pair can preserve enough
      // mana for the second pair when the 100-mana refill hits its limit.
      if (count === 4 && cast === 1) {
        let minFollowup = Infinity;
        for (let n = 1; n <= s.towers; n++) {
          const cap = maxAt(n), cost = s.cost(cap);
          if (cost <= cap) { minFollowup = cost; break; }
        }
        while (keep > 0) {
          const cap = maxAt(keep);
          const remainder = Math.min(mana,cap) - s.cost(cap);
          if (remainder >= 0 && Math.min(s.max,remainder+100) >= s.liveCost + minFollowup) break;
          keep--;
        }
        require(keep, 'No feasible two-pair sequence with the original towers restored before the 100-mana refill.');
      }
      require(keep && s.cost(maxAt(keep)) <= Math.min(mana,maxAt(keep)),
        'Insufficient mana for cast ' + (cast+1) + ' while keeping at least one tower.');
      if (count === 2) {
        const secondCost = s.cost(maxAt(keep));
        steps.push('Planned costs · cast 1: ' + s.liveCost + ' + cast 2: ' + secondCost +
          ' = ' + (s.liveCost + secondCost) + ' mana, keeping ' + keep + ' towers for cast 2.');
      }
      let proceeds = 0, rebuy = 0;
      if (keep < towers) {
        for (let n = towers; n > keep; n--) proceeds += Math.floor(s.priceAt(n)*s.refund);
        for (let n = keep; n < towers; n++) rebuy += s.priceAt(n);
        require(Number.isFinite(proceeds) && Number.isFinite(rebuy), 'Tower price exceeds the numeric range.');
        const requiredBank = Math.max(0,rebuy-proceeds);
        require(bank >= requiredBank, 'Rebuy requires ' + describe(rebuy) + ' cookies. After sale proceeds, the starting bank needs ' +
          describe(requiredBank) + '; available ' + describe(bank) + '.');
        actions.push({kind:'sale',keep,rebuy,proceeds});
        steps.push('Sell ' + (towers-keep) + ' towers → keep ' + keep + ' | proceeds ' + describe(proceeds));
        bank += proceeds;
        towers = keep;
        mana = Math.min(mana,maxAt(keep));
      }
      castOne();
      if (keep < s.towers) {
        steps.push('Rebuy ' + (s.towers-keep) + ' towers for ' + describe(rebuy) + ' cookies.');
        bank -= rebuy;
        tradeCost += rebuy - proceeds;
        towers = s.towers;
      }
    }
    try {
      require([1,2,4].includes(count) && Number.isSafeInteger(start) && start >= s.args[1], 'Invalid cast sequence.');
      require(Number.isFinite(bank) && bank >= 0 && Number.isFinite(mana) && mana >= 0 &&
        Number.isSafeInteger(towers) && towers > 0 && mana <= s.max, 'Invalid bank, mana or tower readings.');
      for (const [name,amount] of s.protectedCounts) require(amount >= 1, 'Protected building missing: ' + name);
      require(maxAt(towers) === s.max && s.cost(s.max) === s.liveCost, 'Live mana capacity or spell cost differs from the model.');
      if (count > 1) require(s.priceAt(towers) === s.livePrice && Number.isFinite(s.refund), 'Live tower pricing differs from the model.');
      if (count === 4) {
        require(s.lumps >= 1, 'Quad rehearsal requires one available sugar lump.');
        require(s.refillReady, 'Shared sugar-lump refill cooldown is active.');
      }
      if (count === 2) {
        // Find the cheapest second cast whose own reduced meter can hold it.
        // Both capacity and spell cost are nondecreasing with retained towers.
        let minimumSecond = null;
        for (let n = 1; n <= towers; n++) {
          const cap = maxAt(n), cost = s.cost(cap);
          if (cost <= cap) { minimumSecond = cost; break; }
        }
        require(minimumSecond !== null, 'Cast 1 costs ' + s.liveCost +
          ' mana. No retained tower count has enough capacity for cast 2.');
        const needed = s.liveCost + minimumSecond;
        steps.push('Double-cast minimum · cast 1: ' + s.liveCost + ' + cast 2: ' + minimumSecond +
          ' = ' + needed + ' starting mana. Current ' + describe(mana) + ' / ' + s.max + '.');
        require(s.max >= needed, 'Even at full mana, capacity is ' + (needed-s.max) +
          ' below the double-cast minimum for this tower setup.');
        require(mana >= needed, 'Recover ' + describe(needed-mana) +
          ' more mana to reach the double-cast minimum. Tower rebuy funds are checked separately.');
      }
      if (count === 1) castOne(); else pair();
      if (count === 4) {
        const after = Math.min(s.max,mana+100);
        steps.push('Model one sugar-lump refill | mana ' + describe(mana) + ' → ' + describe(after));
        mana = after;
        pair();
      }
      steps.push('End · towers ' + towers + ' | mana ' + describe(mana) + ' | cookie cost ' +
        describe(tradeCost) + ' | lumps used ' + (count === 4 ? 1 : 0));
      return {ok:true, steps,actions};
    } catch (error) {
      return {ok:false,steps:[...steps,'Blocked · ' + error.message]};
    }
  }
  function resetTargets() {
    el('target').replaceChildren(new Option('Next cast','next'));
  }
  resetTargets();
  el('mode').value = settings.mode;
  el('mode').onchange = () => {
    cancel('Mode changed');
    settings.mode = el('mode').value;
    save();
    log('Rehearsal length ' + settings.mode);
    el('preview').textContent = '';
  };
  el('target').onchange = () => { cancel('Target changed'); el('preview').textContent = ''; log('Rehearsal start ' + el('target').value); };
  el('rehearse').onclick = () => {
    cancel('New rehearsal');
    const selected = el('target').value;
    render();
    if (el('sim').hidden || el('rehearse').disabled || selected !== el('target').value) return;
    try {
      const state = snapshot(window.Game);
      const start = selected === 'next' ? state.args[1] : Number(selected);
      const plan = simulate(state,Number(settings.mode),start);
      const count = Number(settings.mode);
      if (plan.ok && start === state.args[1] && [1,2].includes(count)) {
        ticket = {count,key:fingerprint(window.Game,state,plan)};
        el('liveStatus').textContent = 'Rehearsed · ' + plan.steps.join('\n');
      } else el('liveStatus').textContent = 'Live mode requires a successful rehearsal at the current cast index.';
      const heading = (plan.ok ? 'Rehearsal complete' : 'Rehearsal blocked') + ' · ' + new Date().toLocaleTimeString();
      const context = start === state.args[1] ? 'Starting from current readings.' :
        'Future cast index with current resources. Intervening casts and their costs are excluded.';
      el('preview').textContent = [heading,context,...plan.steps].join('\n');
      log(heading);
      plan.steps.forEach(step => log('Simulated · ' + step));
    } catch (error) {
      el('preview').textContent = 'Rehearsal stopped · ' + error.message;
      log(el('preview').textContent);
    }
  };

  const forceNames = {
    'multiply cookies':'Lucky','frenzy':'Frenzy','click frenzy':'Click Frenzy','building special':'Building Special',
    'blood frenzy':'Elder Frenzy','cookie storm':'Cookie Storm','cookie storm drop':'Cookie Storm Drop',
    'free sugar lump':'Sugar Lump','blab':'Blab','clot':'Clot','ruin cookies':'Ruin','cursed finger':'Cursed Finger'
  };
  let ticket = null, queued = null, running = false;
  function must(condition, reason) { if (!condition) throw Error(reason); }
  function report(text) { el('liveStatus').textContent = text; log(text); }
  function cancel(reason) {
    if (queued !== null) {
      clearTimeout(queued);
      queued = null;
      report('Cancelled · ' + reason);
    }
    ticket = null;
  }
  function fingerprint(g,state,plan) {
    // Passive income and mana regeneration are fine if preflight still passes
    // and neither cast outcomes nor trade counts/prices change.
    return JSON.stringify([g.version,g.season,state.args,state.towers,state.level,state.golden,
      state.protectedCounts,g.dragonAura,g.dragonAura2,Object.keys(g.buffs).filter(k=>g.hasBuff(k)).sort(),
      plan.actions]);
  }
  function currentPlan(saved) {
    const g = window.Game;
    must(settings.master && settings.live && !settings.dry, 'Master, Live casts and Dry run switches changed.');
    must(g?.ready && [2.031,2.058].includes(g.version) && !g.OnAscend && !g.AscendTimer && !g.promptOn,
      'A supported game must be open and outside an ascension or prompt.');
    must(saved && Number(settings.mode) === saved.count && [1,2].includes(saved.count),
      'Rehearse the current single or double cast first.');
    const tower = g.Objects['Wizard tower'];
    must(tower.level > 0 && tower.minigameLoaded, 'Grimoire unavailable.');
    const state = snapshot(g), plan = simulate(state,saved.count,state.args[1]);
    must(plan.ok,plan.steps.at(-1));
    must(fingerprint(g,state,plan) === saved.key,'Game state or trade plan changed. Rehearse again.');
    const sale = plan.actions.find(a=>a.kind === 'sale');
    if (sale) {
      must(settings.sell && settings.buy,'Enable both Sell towers and Rebuy towers for this double cast.');
      must(g.buyMode === 1,'Select Buy in the game store so the planned rebuy is available.');
      // Match the game’s sequential floating-point additions and deductions.
      let balance = state.bank;
      for (let n=state.towers;n>sale.keep;n--) balance += Math.floor(state.priceAt(n)*state.refund);
      for (let n=sale.keep;n<state.towers;n++) {
        const price = state.priceAt(n);
        must(Number.isFinite(balance) && balance >= price,'Insufficient cookies for full tower restoration.');
        balance -= price;
      }
    }
    return {g,tower,state,plan,sale};
  }
  function castAndVerify(g,tower,expected) {
    const m = tower.minigame, spell = m.spells['hand of fate'];
    const [seed,index,chance,extra,buildings,df] = predictionInputs(g,m);
    const row = predict(seed,index,chance,extra,buildings,df);
    must(index === expected.index && tower.amount === expected.towers && g.shimmerTypes.golden.n === expected.golden &&
      Math.abs(chance-expected.chance) < 1e-12 && row[1] === expected.branch &&
      row[row[1] === 'Success' ? 2 : 3] === expected.effect &&
      m.magicM === capacity(tower.amount,tower.level) && m.getSpellCost(spell) === expected.cost && m.magic >= expected.cost,
      'Mana, tower count, spell index, or expected outcome changed before cast #' + expected.index);
    const before = new Set(g.shimmers), mana = m.magic;
    log('Cast request #' + index + ' · ' + expected.effect);
    const ok = m.castSpell(spell);
    const spawned = g.shimmers.filter(s=>!before.has(s) && s.type === 'golden');
    must(ok && m.spellsCastTotal === index+1 && spawned.length === 1 &&
      g.shimmerTypes.golden.n === expected.golden+1 && m.magic === mana-expected.cost,
      'Game reported a different cast, shimmer count or mana change at #' + index);
    const shimmer = spawned[0];
    log('Observed #' + index + ' · ' + String(shimmer.force));
    must(forceNames[shimmer.force] === expected.effect && !!shimmer.wrath === (expected.branch === 'Backfire'),
      'Spawned cookie differed from the rehearsal at #' + index);
  }
  function execute(saved) {
    const {g,tower,state,plan,sale} = currentPlan(saved);
    let saleStarted = false;
    const casts = plan.actions.filter(a=>a.kind === 'cast');
    try {
      castAndVerify(g,tower,casts[0]);
      if (sale) {
        must(tower.amount === state.towers && g.buyMode === 1 && tower.getSellMultiplier() === state.refund,
          'Tower sale conditions changed after the first cast.');
        let balance = g.cookies, quotedBuy = 0, quotedSell = 0;
        for (let n=tower.amount;n>sale.keep;n--) {
          const refund = Math.floor(state.priceAt(n)*state.refund);
          balance += refund; quotedSell += refund;
        }
        const saleBalance = balance;
        for (let n=sale.keep;n<tower.amount;n++) {
          const price = state.priceAt(n);
          must(balance >= price,'Rebuy funds changed after the first cast.');
          balance -= price; quotedBuy += price;
        }
        must(quotedSell === sale.proceeds && quotedBuy === sale.rebuy,'Trade prices changed after the first cast.');
        log('Sell request · ' + (state.towers-sale.keep) + ' towers');
        saleStarted = true;
        tower.sell(state.towers-sale.keep);
        log('Tower count after sale · ' + tower.amount);
        must(tower.amount === sale.keep && g.cookies === saleBalance,'Tower sale differed from its quote.');
        tower.minigame.computeMagicM();
      }
      if (casts.length === 2) castAndVerify(g,tower,casts[1]);
    } finally {
      if (saleStarted) {
        const missing = state.towers-tower.amount;
        if (missing > 0) {
          // Restore only this transaction's towers, including a partial sale.
          must(tower.amount >= sale.keep && g.buyMode === 1,
            'Cannot safely restore towers. Original count ' + state.towers + ', current ' + tower.amount);
          let available = g.cookies, total = 0;
          for (let n=tower.amount;n<state.towers;n++) {
            const price = state.priceAt(n);
            must(Number.isFinite(price) && available >= price,'Recovery blocked by price or funds. Missing ' + missing + ' towers.');
            available -= price; total += price;
          }
          must(total <= sale.rebuy,'Recovery quote exceeds the approved rebuy budget. Missing ' + missing + ' towers.');
          log('Rebuy request · ' + missing + ' towers for ' + formatNumber(total));
          try { tower.buy(missing); } finally {
            log('Tower count after rebuy · ' + tower.amount + ' / ' + state.towers);
          }
          must(tower.amount === state.towers,'Rebuy incomplete. Missing ' + (state.towers-tower.amount) + ' towers.');
          must(g.cookies === available,'Rebuy bank balance differs from the quote. Check the action log.');
        }
        tower.minigame.computeMagicM();
      }
    }
  }
  el('execute').onclick = () => {
    if (running || queued !== null) return;
    try {
      currentPlan(ticket);
      const saved = ticket;
      report('Queued for 2 seconds · Alt+Shift+X to abort');
      queued = setTimeout(() => {
        queued = null; running = true;
        try {
          must(saved === ticket,'Rehearsal changed.');
          execute(saved);
          report('Completed · ' + saved.count + ' verified live cast(s).');
        } catch (err) { report('Stopped · ' + err.message); }
        finally { running = false; ticket = null; render(); }
      },2000);
    } catch (err) { report('Blocked · ' + err.message); }
  };

  function render() {
    let message = 'Master off.';
    try {
      const g = window.Game, fc = window.FrozenCookies;
      el('liveBox').hidden = !(settings.master && settings.live);
      el('execute').disabled = settings.dry || !ticket || queued !== null || running;
      el('sim').hidden = !(settings.master && settings.rehearsal);
      el('rehearse').disabled = true;
      if (el('sim').hidden) el('preview').textContent = '';
      else if (!settings.dry) el('preview').textContent = 'Enable Dry run to rehearse.';
      else if (!g?.ready || ![2.031,2.058].includes(g.version)) el('preview').textContent = 'Waiting for a supported game.';
      else if (el('preview').textContent === 'Enable Dry run to rehearse.') el('preview').textContent = '';
      el('finder').hidden = !(settings.master && settings.combo);
      el('search').disabled = true;
      if (el('finder').hidden || !g?.ready || ![2.031,2.058].includes(g.version)) invalidate();
      el('stats').textContent = '';
      if (!settings.master) clearForecast();
      else if (!g?.ready || ![2.031,2.058].includes(g.version)) {
        clearForecast();
        message = 'Waiting for web game 2.031 or 2.058. Detected ' + (g?.version || 'no ready game') + '.';
      } else {
        const tower = g.Objects['Wizard tower'];
        const m = tower.level > 0 && tower.minigameLoaded && tower.minigame;
        el('rehearse').disabled = !m || !settings.dry;
        if (!m && settings.dry && settings.rehearsal) el('preview').textContent = 'Waiting for the Grimoire.';
        message = 'Game ' + g.version + ' · Frozen Cookies ' + (fc ? (fc.branch || '') + fc.version : 'not detected');
        if (fc && fc.version === '2.0.0' && g.version === 2.058) message += ' (outside FC’s tested range)';
        if (settings.status) {
          const lines = [readings(g,m)];
          if (fc?.branch === 'Main-' && fc.version === '2.0.0') {
            lines.push('Frozen Cookies modes · ' + [
              ['Casting',fc.autoSpell], ['Godzamok',fc.autoGodzamok],
              ['Clicking',fc.autoClick], ['Buying',fc.autoBuy]
            ].map(([label,value]) => label + ' ' + (value ?? 'loading')).join(' / '));
          }
          el('stats').textContent = lines.join('\n');
        }
        const args = m && (settings.planner || settings.combo) && predictionInputs(g,m);
        if (settings.combo) {
          el('search').disabled = !m;
          if (!m) invalidate('Waiting for the Grimoire.');
          else if (resultSignature && resultSignature !== JSON.stringify(args)) {
            invalidate('Cast conditions changed. Run Find combos again.');
            log('Cleared outdated combo results');
          }
        }
        if (settings.planner && m) forecast(args);
        else {
          clearForecast();
          if (settings.planner) message += ' · Waiting for the Grimoire.';
        }
      }
    } catch (err) {
      clearForecast();
      change('master',false,'Read failed: ' + err.message);
      return;
    }
    el('message').textContent = [message,storageError].filter(Boolean).join('\n');
  }
  log('Panel loaded');
  render();
  setInterval(() => { if (settings.master) render(); }, 500);
})();

