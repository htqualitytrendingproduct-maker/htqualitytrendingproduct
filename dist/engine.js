const avg = (a) => a.reduce((s, x) => s + x, 0) / a.length;
function analyze(rows, mode, lo, hi, n) {
  const y = rows.map((r) => r.y),
    base = y.slice(0, n),
    mu = avg(base),
    mean = avg(y),
    sd = Math.sqrt(base.reduce((s, v) => s + (v - mu) ** 2, 0) / (n - 1)),
    mr = base.slice(1).map((v, i) => Math.abs(v - base[i])),
    range = avg(mr),
    sigma = range / 1.128;
  const x = rows.map((r) => r.x),
    xm = avg(x),
    sxx = x.reduce((s, v) => s + (v - xm) ** 2, 0),
    slope = y.reduce((s, v, i) => s + (x[i] - xm) * (v - mean), 0) / sxx,
    fit = x.map((v) => mean + slope * (v - xm));
  const lower = mu - 3 * sigma,
    upper = mu + 3 * sigma;
  const results = rows.map((r, i) => {
    const oos = (lo != null && r.y < lo) || (hi != null && r.y > hi),
      oot = mode === 3 && i >= n && Math.abs(r.y - mu) > 3 * sd,
      delta = i ? Math.abs(r.y - y[i - 1]) : null,
      spc = mode === 2 && (r.y < lower || r.y > upper),
      move = mode === 2 && delta > 3.267 * range;
    return {
      ...r,
      delta,
      oos,
      oot,
      spc,
      move,
      flag: oos || oot || spc || move,
    };
  });
  return {
    results,
    mean,
    sd,
    mu,
    range,
    lower,
    upper,
    slope,
    fit,
    oos: results.filter((r) => r.oos).length,
    oot: results.filter((r) => r.oot).length,
    count: results.filter((r) => r.flag).length,
    overall:
      mode === 4
        ? (100 * avg(rows.map((r) => r.b))) / avg(rows.map((r) => r.a))
        : null,
  };
}
const demoY = [
  [
    99.2, 100, 99.6, 100.8, 100.2, 101.1, 99.8, 98.9, 99.5, 100.5, 100.1, 101.4,
    100.4, 99.9, 100.6, 99.2, 98.6, 99.7, 100.3, 99.8, 101, 103.5, 101.2, 100.4,
    99.5, 100.1, 99.7, 101, 100.3, 100.8,
  ],
  [101, 100.7, 100.8, 100.1, 99.6, 99.1, 98.8, 98.1, 97.6],
  [
    501, 498, 501, 503, 499, 500, 498, 502, 499, 497, 501, 502, 500, 499, 503,
    502, 498, 501, 502, 500, 501, 499, 510, 502, 498, 497, 500, 501, 502, 499,
  ],
  [
    100, 99.7, 100.2, 100.6, 99.9, 99.3, 100, 100.2, 99.6, 100.1, 100.5, 100.2,
    99.8, 100, 100.4, 99.4, 100, 99.8, 100.5, 99.9, 100, 98.1, 99.1, 98.9, 99,
    96.5, 99.6, 100.1,
  ],
  [
    98, 97.4, 98.8, 99, 97.3, 98, 97.5, 96.1, 98.2, 97.6, 95.5, 97.8, 98.1,
    97.2, 94.5, 97.7, 98.5, 97.7,
  ],
];
function demo(m) {
  return demoY[m].map((y, i) => ({
    x: m === 1 ? [0, 1, 2, 3, 6, 9, 12, 18, 24][i] : i + 1,
    label: "B" + String(i + 1).padStart(3, "0"),
    y,
    a: 1000,
    b: Math.round(y * 10),
  }));
}
const limits = [
    [97, 103],
    [95, 105],
    [490, 510],
    [97, 103],
    [96, 100],
  ],
  keys = ["qc", "stability", "spc", "oos", "yield"];
