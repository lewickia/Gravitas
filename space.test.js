const test = require('node:test');
const assert = require('node:assert/strict');
const { journey, worlds } = require('./space');
const { defaultTiers, scoreGuess } = require('./scoring');

const travel = (...guesses) => journey(guesses.map(g => scoreGuess(g, 100)), defaultTiers[0]);

test('the first Zero Gravity jump takes the player from Crater Moon to Asteria', () => {
  assert.equal(worlds[travel().index].name, 'Crater Moon');
  assert.equal(worlds[travel(100).index].name, 'Asteria');
});

test('every jump reduces the goal by 85 and resets distance and local points', () => {
  for (let i=0; i<=5; i++) {
    const jumps = Array(i).fill(100);
    assert.deepEqual(travel(...jumps), {index:i, goal:425-85*i, points:0, progress:0, distance:0});
    if (i<5) assert.equal(travel(...jumps,130).distance, Math.round(1200*60/(425-85*i)));
  }
});

test('only points since the last jump count towards the current goal', () => {
  assert.deepEqual(travel(110,100,130), {index:1, goal:340, points:60, progress:60/340, distance:212});
});

test('debug settings scale distance and cap the view without losing earned points', () => {
  const history = [100,110].map(g => scoreGuess(g,100));
  const result = journey(history,defaultTiers[0],[500,60]);
  assert.equal(result.distance,1200);
  assert.equal(result.progress,1);
  assert.equal(result.points,85);
  assert.equal(travel(100,110).distance,300);
});

test('Deadweight guesses can complete each approach in the remaining rounds', () => {
  for (let i=0; i<5; i++) {
    const result = travel(...Array(i).fill(100), ...Array(5-i).fill(110));
    assert.equal(result.index,i);
    assert.equal(result.points,result.goal);
    assert.equal(result.progress,1);
    assert.equal(result.distance,1200);
  }
});
