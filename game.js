const $ = id => document.getElementById(id);
const units = {g: .001, kg: 1, oz: .028349523125, lb: .45359237};
let tiers = defaultTiers.map(t => ({...t}));
const lengthPerGame = 5;
const arrow = '<svg viewBox="0 0 24 24"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>';
const format = value => value.toLocaleString('en-US', {maximumSignificantDigits: 6});
let deck = [], game, answers, unit = 'g';

function shuffle(items) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function buildDeck() {
  // Spread similar products across games before shuffling within games.
  const games = Array.from({length: questions.length / lengthPerGame}, () => []);
  const groups = new Map();
  for (const q of questions) {
    const category = q.category || q.source;
    if (!groups.has(category)) groups.set(category, []);
    groups.get(category).push(q);
  }
  let index = 0;
  for (const group of shuffle([...groups.values()])) {
    for (const q of shuffle(group)) games[index++ % games.length].push(q);
  }
  return shuffle(games).flatMap(shuffle);
}

function start() {
  if (deck.length < lengthPerGame) {
    deck = buildDeck();
    if (!game) {
      const first = deck.indexOf(questions[0]);
      const opening = deck.splice(first - first % lengthPerGame, lengthPerGame);
      opening.splice(opening.indexOf(questions[0]), 1);
      deck.unshift(questions[0], ...opening);
    }
  }
  game = deck.splice(0, lengthPerGame);
  answers = [];
  refreshPlanet();
  syncControls();
  ask();
}

function statusBar(finished = false) {
  const total = answers.reduce((sum, answer) => sum + answer.score, 0);
  $('round').textContent = finished ? 'Game over' : 'Round ' + Math.min(answers.length + ($('guess') ? 1 : 0), game.length) + ' of ' + game.length;
  $('progress').innerHTML = game.map((_, i) => {
    if (answers[i]) return `<i style="background:${answers[i].tier.color}"></i>`;
    return i === answers.length && $('guess') ? '<i class="now"></i>' : '<i></i>';
  }).join('');
  $('total').textContent = total + ' pts';
  return total;
}

function ask() {
  const q = game[answers.length];
  showPicture($('art'), q);
  $('panel').innerHTML = `
    <h1>${q.source === 'AnAge' ? 'What is the average weight of ' + q.name + '?' : 'How much does ' + q.name + ' weigh?'}</h1>
    <form>
      <label class="sr-only" for="guess">Your guess</label>
      <div class="field">
        <input id="guess" type="text" inputmode="decimal" autocomplete="off" required placeholder="Enter weight">
        <select aria-label="Weight unit" id="unit">${Object.keys(units).map(u => '<option>' + u + '</option>').join('')}</select>
      </div>
      <button class="primary">Lock in guess ${arrow}</button>
    </form>`;
  $('unit').value = unit;
  const input = $('guess');
  input.oninput = () => input.setCustomValidity('');
  input.form.onsubmit = e => {
    e.preventDefault();
    const value = input.value.trim();
    unit = $('unit').value;
    const kg = Number(value) * units[unit];
    if (!/^(?:\d+\.?\d*|\.\d+)$/.test(value) || !(kg > 0) || !Number.isFinite(kg / q.kg * 100)) {
      input.setCustomValidity('Enter a positive weight using digits and a decimal point if needed.');
      input.reportValidity();
      return;
    }
    answers.push({kg, unit});
    reveal();
  };
  statusBar();
  if (answers.length) input.focus({preventScroll:true});
}

function reveal() {
  const q = game[answers.length - 1], a = answers.at(-1);
  const weight = kg => format(kg / units[a.unit]) + ' ' + a.unit;
  $('panel').innerHTML = `
    <div class="eyebrow">${q.name}</div>
    <div id="badge" class="badge"></div>
    <h2 id="award"></h2>
    <div class="row">Your guess <b>${weight(a.kg)}</b></div>
    <div class="row">Answer <b>${weight(q.kg)}</b></div>
    <p class="note">${q.note} <a href="${q.url}" target="_blank" rel="noopener noreferrer">${q.source} ↗</a></p>
    <button id="next" class="primary">${answers.length === game.length ? 'See results' : 'Next round'} ${arrow}</button>`;
  addCredit($('panel').querySelector('.note'), q);
  $('next').onclick = answers.length === game.length ? results : ask;
  $('next').focus({preventScroll:true});
  rescore();
  syncControls();
}

function results() {
  const total = statusBar(true);
  $('art').innerHTML = `<div class="final">${total}<small>OUT OF ${game.length * Math.max(...tiers.map(t => t.points))}</small></div>`;
  $('panel').innerHTML = '<h2>Game summary</h2>' + answers.map((a,i) =>
    `<div class="row"><span>${game[i].name}<small style="--color:${a.tier.color}">${a.tier.name} · ${format(a.error)}% off</small></span><b>${a.score} pts</b></div>`).join('') +
    '<button class="primary" id="again">Play again ' + arrow + '</button>';
  $('again').onclick = start;
}

function rescore() {
  answers.forEach((a, i) => Object.assign(a, scoreGuess(a.kg, game[i].kg, tiers)));
  refreshPlanet();
  if ($('again')) return results();
  if ($('award')) {
    const {score, tier, error} = answers.at(-1);
    $('badge').textContent = tier.name;
    $('badge').style.background = tier.color;
    $('award').textContent = '+' + score + (score === 1 ? ' point' : ' points');
    const detail = document.createElement('small');
    detail.textContent = error === 0 ? 'Exact match' : format(error) + '% ' +
      (answers.at(-1).kg > game[answers.length-1].kg ? 'high' : 'low');
    $('award').append(detail);
    if (tier === tiers[0]) detail.textContent += ' · Jumped to ' + $('world').textContent;
  }
  statusBar();
}

function slider(i, key, title) {
  const id = key + i;
  return `<div><label for="${id}">${title} <output id="${id}Value"></output></label>
    <input type="range" id="${id}" data-index="${i}" data-key="${key}"
      aria-label="${tiers[i].name} ${title}" min="1" max="100" step="${key === 'limit' ? 0.1 : 1}"></div>`;
}

$('controls').innerHTML = tiers.map((t, i) => `
  <div class="control">
    <strong class="badge" style="background:${t.color}">${t.name}</strong>
    ${Number.isFinite(t.limit) ? slider(i, 'limit', 'Max error') : '<strong id="overflow"></strong>'}
    ${slider(i, 'points', 'Points')}
  </div>`).join('');

function syncControls() {
  $('guide').innerHTML = tiers.map((t, i) => {
    const bound = Number.isFinite(t.limit) ? '≤ ' + t.limit : '> ' + tiers[i-1].limit;
    return `<div class="row"><span class="badge" style="background:${t.color}">${t.name}</span>
      <b>${bound}% · ${t.points} pts</b></div>`;
  }).join('');
  tiers.forEach((t, i) => {
    if (Number.isFinite(t.limit)) {
      const input = $('limit' + i);
      input.min = i ? (tiers[i-1].limit + 0.1).toFixed(1) : 0;
      input.max = Math.min(100, tiers[i+1].limit - 0.1).toFixed(1);
      input.value = t.limit;
      $('limit' + i + 'Value').value = t.limit + '%';
    }
    $('points' + i).value = t.points;
    $('points' + i + 'Value').value = t.points;
  });
  $('overflow').textContent = 'Over ' + tiers.at(-2).limit + '% error';
  const last = answers.at(-1);
  $('preview').textContent = last ? `Last guess · ${format(last.error)}% off · ${last.tier.name} · ${last.score} pts` : '';
}

let goals = [...defaultGoals];
function refreshPlanet() {
  const {index, points, goal, distance} = updateJourney(answers, tiers[0], goals);
  $('arrival').disabled = !goal;
  $('arrival').value = goal || 1;
  $('arrivalValue').value = goal;
  $('goalWorld').textContent = worlds[index].name;
  $('arrivalGoal').textContent = goals.join(' → ');
  $('distancePreview').textContent = goal
    ? points + ' / ' + goal + ' pts · ' + format(distance) + ' km travelled'
    : 'Final planet reached · 0 km travelled';
}

$('arrival').oninput = () => {
  const {index} = journey(answers, tiers[0], goals);
  goals[index] = $('arrival').valueAsNumber;
  refreshPlanet();
};
$('controls').oninput = ({target}) => {
  const {index, key} = target.dataset;
  tiers[index][key] = target.valueAsNumber;
  rescore();
  syncControls();
};
$('reset').onclick = () => {
  goals = [...defaultGoals];
  tiers = defaultTiers.map(t => ({...t}));
  rescore();
  syncControls();
};

document.addEventListener('keydown', event => {
  if (event.key !== 'F5' || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  if (!event.repeat && !document.querySelector('dialog[open]')) $('settings').showModal();
});
$('closeSettings').onclick = () => $('settings').close();

// Preview moves only the camera. Leave the live answers and score untouched.
worlds.forEach((world, i) => $('destination').add(new Option(world.name, i)));
function showApproach(progress) {
  $('approach').value = Math.round(progress * 100);
  $('rangeInfo').value = $('approach').value + '% · ' + format(distanceTravelled(progress)) + ' km';
}
$('openCamera').onclick = () => {
  const live = journey(answers, tiers[0], goals);
  $('destination').value = live.index;
  showApproach(live.progress);
  $('settings').close();
  $('cameraDebug').showModal();
};
$('destination').onchange = () => {
  showApproach(0);
  flyTo(+$('destination').value, 0, false);
};
$('nextPlanet').onclick = () => {
  $('destination').selectedIndex = ($('destination').selectedIndex + 1) % worlds.length;
  $('destination').onchange();
};
$('approach').oninput = () => {
  const progress = $('approach').valueAsNumber / 100;
  showApproach(progress);
  flyTo(+$('destination').value, progress, true);
};
$('returnGame').onclick = () => $('cameraDebug').close();
$('cameraDebug').onclose = () => {
  const live = journey(answers, tiers[0], goals);
  flyTo(live.index, live.progress, false);
  ($('guess') || $('next') || $('again'))?.focus({preventScroll:true});
};
$('restart').onclick = start;
$('help').onclick = () => $('instructions').showModal();
$('close').onclick = () => $('instructions').close();
start();
