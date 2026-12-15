const test = require("node:test");
const assert = require("node:assert/strict");
const { scoreGuess, defaultTiers } = require("./scoring.js");

test("exact match and extreme misses", () => {
  assert.equal(scoreGuess(1, 1).score, 100);
  assert.equal(scoreGuess(0, 1).score, 10);
  assert.equal(scoreGuess(9000, 1).tier.name, "Off the Scale");
});

test("each cutoff includes both high and low guesses, even after conversion", () => {
  for (const [limit, points, next] of [[5,100,85],[20,85,60],[50,60,30],[80,30,10]]) {
    for (const sign of [-1, 1]) {
      const guess = error => scoreGuess(57.7 * (1 + sign * error / 100) * .001, .0577);
      assert.equal(guess(limit).error, limit);
      assert.equal(guess(limit).score, points);
      assert.equal(guess(limit + .0001).score, next);
    }
  }
});

test("custom thresholds and points apply independently", () => {
  const tiers = defaultTiers.map(t => ({...t}));
  tiers[0].limit = 0;
  tiers[1].limit = 7.5;
  tiers[1].points = 91;
  tiers[4].points = 1;
  assert.equal(scoreGuess(1, 1, tiers).score, 100);
  assert.equal(scoreGuess(.995, 1, tiers).score, 91);
  assert.equal(scoreGuess(107.5, 100, tiers).score, 91);
  assert.equal(scoreGuess(2, 1, tiers).score, 1);
  assert.equal(scoreGuess(.995, 1).score, 100);
});

test("invalid weights cannot corrupt the score", () => {
  for (const bad of [-1, Infinity, NaN, "5", undefined]) {
    assert.throws(() => scoreGuess(bad, 1), RangeError);
    assert.throws(() => scoreGuess(1, bad), RangeError);
  }
  assert.throws(() => scoreGuess(1, 0), RangeError);
});
