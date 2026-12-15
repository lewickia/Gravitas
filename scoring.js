const defaultTiers = [
  { name: "Zero Gravity",  limit: 5,        points: 100, color: "#c7b5ff" },
  { name: "Deadweight",    limit: 20,       points: 85,  color: "#ffca45" },
  { name: "Well Balanced", limit: 50,       points: 60,  color: "#92dfa6" },
  { name: "Lightweight",   limit: 80,       points: 30,  color: "#91c8fb" },
  { name: "Off the Scale", limit: Infinity, points: 10,  color: "#ff9384" }
];

function scoreGuess(guessKg, targetKg, tiers = defaultTiers) {
  if (!Number.isFinite(guessKg) || guessKg < 0 ||
      !Number.isFinite(targetKg) || targetKg <= 0) {
    throw new RangeError("Weights must be finite with a nonnegative guess and positive target.");
  }
  // Remove floating-point noise at exact boundaries after unit conversion.
  const error = Number((Math.abs(guessKg - targetKg) / targetKg * 100).toFixed(10));
  const tier = tiers.find(t => error <= t.limit);
  return { score: tier.points, tier, error };
}

if (typeof module !== "undefined") module.exports = { scoreGuess, defaultTiers };
