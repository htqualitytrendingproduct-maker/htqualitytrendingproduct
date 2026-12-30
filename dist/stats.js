const sum = (v) => v.reduce((a, b) => a + b, 0),
  variance = (v) => {
    let u = avg(v);
    return sum(v.map((z) => (z - u) ** 2)) / (v.length - 1);
  },
  SD = (v) => Math.sqrt(variance(v)),
  quant = (v, p) => {
    let j = (v.length - 1) * p,
      i = Math.floor(j);
    return v[i] + (j - i) * ((v[i + 1] ?? v[i]) - v[i]);
  };
function describe(v) {
  const sorted = [...v].sort((a, b) => a - b),
    n = v.length,
    u = avg(v),
    sd = SD(v),
    within = avg(v.slice(1).map((a, i) => Math.abs(a - v[i]))) / 1.128,
    margin = (jStat.studentt.inv(0.975, n - 1) * sd) / Math.sqrt(n);
  const freq = new Map();
  for (const z of sorted) freq.set(z, 1 + (freq.get(z) || 0));
  const peak = Math.max(...freq.values()),
    mode = [...freq.keys()].filter((z) => freq.get(z) === peak);
  let jb = null;
  if (n >= 20 && sd > 0) {
    const z = v.map((x) => (x - u) / (sd * Math.sqrt((n - 1) / n)));
    jb = Math.exp(
      (-n / 12) *
        (avg(z.map((x) => x ** 3)) ** 2 +
          (avg(z.map((x) => x ** 4)) - 3) ** 2 / 4),
    );
  }
  return {
    n,
    u,
    sd,
    within,
    margin,
    jb,
    mode: peak > 1 ? mode : [],
    box: [0, 0.25, 0.5, 0.75, 1].map((p) => quant(sorted, p)),
  };
}
function compareGroups(groups) {
  let g = groups.map(({ v }) => ({ u: avg(v), n: v.length, s: variance(v) }));
  if (g.length < 2 || g.some((z) => z.n < 2)) return;
  if (g.length === 2) {
    let [a, b] = g,
      l = a.s / a.n,
      r = b.s / b.n,
      se = Math.sqrt(l + r),
      df = (l + r) ** 2 / ((l * l) / (a.n - 1) + (r * r) / (b.n - 1));
    if (!se) return;
    let score = (a.u - b.u) / se;
    return {
      method: "Welch t",
      score,
      df,
      p: 2 * jStat.studentt.cdf(-Math.abs(score), df),
    };
  }
  const n = sum(g.map((z) => z.n)),
    u = sum(g.map((z) => z.n * z.u)) / n,
    k = g.length,
    ms = sum(g.map((z) => (z.n - 1) * z.s)) / (n - k);
  if (!ms) return;
  let score = sum(g.map((z) => z.n * (z.u - u) ** 2)) / (k - 1) / ms;
  return {
    method: "ANOVA F",
    score,
    df: k - 1 + " / " + (n - k),
    p: 1 - jStat.centralF.cdf(score, k - 1, n - k),
  };
}
function capability(mu, s, lo, hi) {
  let a = lo == null ? Infinity : (mu - lo) / (3 * s),
    b = hi == null ? Infinity : (hi - mu) / (3 * s);
  return s > 0
    ? [lo != null && hi != null ? (hi - lo) / (6 * s) : null, Math.min(a, b)]
    : [null, null];
}
function investigate(S) {
  let rows = S.rows
    .map((r, j) => ({ ...r, id: j + 1 }))
    .filter((r) => !S.filter || r.group === S.filter);
  if (rows.length < 2)
    throw Error(
      t("Select at least two observations.", "Chọn ít nhất hai kết quả."),
    );
  let { lo, hi, mode, n, k, run, trend } = S;
  let v = rows.map((r) => r.y),
    d = describe(v),
    a = analyze(rows, mode, lo, hi, n),
    base = v.slice(0, n),
    sigma = a.range / 1.128;
  const threshold = mode === 3 ? a.sd : sigma,
    up = a.mu + k * threshold,
    down = a.mu - k * threshold;
  let ew = a.mu,
    cplus = 0,
    cminus = 0,
    signals = 0,
    totals = { oos: 0, oot: 0, limit: 0, run: 0, trend: 0, mr: 0 };
  rows = rows.map((r, i) => {
    const z = r.y,
      flags = [],
      other = a.results[i],
      add = (key, f) => {
        totals[key]++;
        flags.push(f);
      };
    if (other.oos) add("oos", "OOS");
    if (mode === 3 && i >= n && threshold > 0 && (z > up || z < down))
      add("oot", "OOT");
    if (mode === 2 && sigma && Math.abs(z - a.mu) > k * sigma)
      add("limit", "I");
    if (mode === 2 && other.move) add("mr", "MR");
    if (mode !== 1) {
      if (run && i >= run - 1) {
        let part = v.slice(i + 1 - run, i + 1);
        if (part.every((x) => x > a.mu) || part.every((x) => x < a.mu))
          add("run", "RUN");
      }
      if (trend && i >= trend - 1) {
        let part = v.slice(i + 1 - trend, i + 1);
        if (
          [1, -1].some((dir) =>
            part.slice(1).every((x, j) => dir * (x - part[j]) > 0),
          )
        )
          add("trend", "TREND");
      }
    }
    ew = 0.2 * z + 0.8 * ew;
    let span = k * sigma * Math.sqrt((0.2 / 1.8) * (1 - 0.8 ** (2 * (i + 1))));
    let norm = sigma ? (z - a.mu) / sigma : 0;
    cplus = Math.max(0, cplus + norm - 0.5);
    cminus = Math.min(0, cminus + norm + 0.5);
    if (flags.length) signals++;
    return {
      ...r,
      flags,
      delta: other.delta,
      ew,
      eu: a.mu + span,
      el: a.mu - span,
      cplus,
      cminus,
    };
  });
  let by = new Map();
  rows.forEach((r, i) => {
    let name = S.split ? (i < S.split ? "A" : "B") : r.group || "—";
    if (!by.has(name)) by.set(name, []);
    by.get(name).push(r.y);
  });
  let groups = Array.from(by, ([name, v]) => ({
      name,
      v,
      u: avg(v),
      sd: SD(v),
      box: describeBox(v),
    })),
    test = compareGroups(groups);
  let cp = capability(d.u, d.within, lo, hi),
    pp = capability(d.u, d.sd, lo, hi);
  let x = rows.map((r) => r.x),
    r2 = d.sd && SD(x) ? Math.min(1, ((a.slope * SD(x)) / d.sd) ** 2) : null;
  return {
    a,
    rows,
    v,
    d,
    up,
    down,
    groups,
    test,
    cp,
    pp,
    signals,
    totals,
    sigma,
    r2,
  };
}
function describeBox(v) {
  let s = [...v].sort((a, b) => a - b);
  return [0, 0.25, 0.5, 0.75, 1].map((p) => quant(s, p));
}
function subgroup(v, size, kind) {
  const groups = Array.from({ length: Math.floor(v.length / size) }, (_, i) =>
      v.slice(i * size, (i + 1) * size),
    ),
    means = groups.map(avg),
    spread = groups.map((g) =>
      kind === "xr" ? Math.max(...g) - Math.min(...g) : SD(g),
    ),
    mu = avg(means),
    s = avg(spread);
  let d2 = [0, 0, 1.128, 1.693, 2.059, 2.326, 2.534, 2.704, 2.847, 2.97, 3.078][
      size
    ],
    c4 =
      (Math.sqrt(2 / (size - 1)) * jStat.gammafn(size / 2)) /
      jStat.gammafn((size - 1) / 2),
    width = (3 * s) / ((kind === "xr" ? d2 : c4) * Math.sqrt(size));
  let a =
      kind === "xr"
        ? [0, 0, 0, 0, 0, 0, 0, 0.076, 0.136, 0.184, 0.223][size]
        : Math.max(0, 1 - (3 * Math.sqrt(1 - c4 * c4)) / c4),
    b =
      kind === "xr"
        ? [0, 0, 3.267, 2.574, 2.282, 2.114, 2.004, 1.924, 1.864, 1.816, 1.777][
            size
          ]
        : 1 + (3 * Math.sqrt(1 - c4 * c4)) / c4;
  return { means, spread, mu, s, width, low: a * s, high: b * s };
}
function attributes(v, kind, n) {
  let p = avg(v),
    proportion = kind === "p" || kind === "u",
    binomial = kind === "p" || kind === "np",
    center = proportion ? p / n : p,
    err = Math.sqrt(p * (binomial ? 1 - p / n : 1)) / (proportion ? n : 1);
  return {
    values: v.map((z) => (proportion ? z / n : z)),
    center,
    low: Math.max(0, center - 3 * err),
    high: Math.min(
      binomial ? (proportion ? 1 : n) : Infinity,
      center + 3 * err,
    ),
  };
}
function pearson(x, y) {
  const u = avg(x),
    v = avg(y),
    norm = SD(x) * SD(y) * (x.length - 1);
  if (!norm) return null;
  return Math.min(
    1,
    Math.max(-1, sum(x.map((a, i) => (a - u) * (y[i] - v))) / norm),
  );
}
function twoFactors(rows) {
  let x = rows.map((r) => r.x),
    z = rows.map((r) => r.z),
    y = rows.map((r) => r.y),
    xz = pearson(x, z),
    xy = pearson(x, y),
    zy = pearson(z, y);
  if (rows.length < 4 || [xz, xy, zy].includes(null) || 1 - xz * xz < 1e-9)
    return null;
  let b = (xy - zy * xz) / (1 - xz * xz),
    c = (zy - xy * xz) / (1 - xz * xz),
    b1 = (b * SD(y)) / SD(x),
    b2 = (c * SD(y)) / SD(z);
  return {
    xz,
    xy,
    zy,
    b1,
    b2,
    b0: avg(y) - avg(x) * b1 - avg(z) * b2,
    r2: Math.min(1, Math.max(0, b * xy + c * zy)),
  };
}
function crossed(rows) {
  let parts = new Map(),
    ops = new Map(),
    cells = new Map();
  function push(map, key, y) {
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(y);
  }
  for (let { label, group, y } of rows) {
    push(parts, label, y);
    push(ops, group, y);
    push(cells, JSON.stringify([label, group]), y);
  }
  let p = parts.size,
    o = ops.size,
    n = cells.values().next().value.length;
  if (
    p < 2 ||
    o < 2 ||
    n < 2 ||
    cells.size !== p * o ||
    [...cells.values()].some((v) => v.length !== n)
  )
    return null;
  let u = avg(rows.map((r) => r.y)),
    mp =
      sum([...parts.values()].map((v) => v.length * (avg(v) - u) ** 2)) /
      (p - 1),
    mo =
      sum([...ops.values()].map((v) => v.length * (avg(v) - u) ** 2)) / (o - 1);
  let err = sum([...cells.values()].map(variance)) / (p * o),
    interaction =
      sum(
        [...cells].map(([key, v]) => {
          let [a, b] = JSON.parse(key);
          return n * (avg(v) - avg(parts.get(a)) - avg(ops.get(b)) + u) ** 2;
        }),
      ) /
      ((p - 1) * (o - 1));
  let reproducibility =
      Math.max(0, (mo - interaction) / (p * n)) +
      Math.max(0, (interaction - err) / n),
    part = Math.max(0, (mp - interaction) / (o * n));
  return {
    p,
    o,
    n,
    repeat: Math.sqrt(err),
    repro: Math.sqrt(reproducibility),
    part: Math.sqrt(part),
    pct:
      100 * Math.sqrt((err + reproducibility) / (err + reproducibility + part)),
  };
}
