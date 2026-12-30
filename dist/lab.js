let chart,
  analysis,
  output,
  dirty = false,
  filterOnly = false;
function clearLab() {
  chart?.dispose();
  chart = analysis = output = null;
  dirty = false;
}
window.onresize = () => {
  chart?.resize();
  document.querySelectorAll("canvas").forEach((c) => c.redraw?.());
};
const fmt = (v, k = 3) =>
  !Number.isFinite(v)
    ? "—"
    : v !== 0 && (Math.abs(v) < 10 ** -k || Math.abs(v) > 1e7)
      ? v.toExponential(3)
      : num(v, k);
const views = () => ({
  line: t("Result trend", "Xu hướng kết quả"),
  dist: t("Histogram", "Tần suất"),
  group: t("Group comparison", "So sánh nhóm"),
  scatter: t("Linear regression", "Hồi quy tuyến tính"),
  pareto: t("Signal Pareto", "Pareto cảnh báo"),
  mr: t("Moving range", "Khoảng trượt"),
  ew: "EWMA",
  cus: "CUSUM",
  xr: "X̄ / R",
  xs: "X̄ / S",
  p: "p",
  np: "np",
  c: "c",
  u: "u",
  gage: "Gage R&R",
  model: t("Multiple regression", "Hồi quy đa biến"),
});
const attrs = ["p", "np", "c", "u"];
function htmlTable(h, rows) {
  return (
    "<table><thead><tr>" +
    h.map((z) => "<th>" + esc(z) + "</th>").join("") +
    "</tr></thead><tbody>" +
    rows
      .map(
        (r) =>
          "<tr>" + r.map((z) => "<td>" + esc(z) + "</td>").join("") + "</tr>",
      )
      .join("") +
    "</tbody></table>"
  );
}
function bounds(lo, hi, prefix = "") {
  return (
    '<div class="grid">' +
    input(t("Lower spec", "Giới hạn dưới"), prefix + "lo", lo) +
    input(t("Upper spec", "Giới hạn trên"), prefix + "hi", hi) +
    "</div>"
  );
}
function readBounds(prefix = "") {
  let get = (id) => {
    let e = $("#" + prefix + id);
    if (!e.validity.valid) throw Error(t("Check limits", "Kiểm tra giới hạn"));
    return e.value === "" ? null : +e.value;
  };
  let lo = get("lo"),
    hi = get("hi");
  if (
    (lo != null && hi != null && lo >= hi) ||
    (m === 3 && lo == null && hi == null)
  )
    throw Error(
      t(
        "Check specification limits. OOS needs at least one.",
        "Kiểm tra giới hạn. OOS cần ít nhất một giới hạn.",
      ),
    );
  return { lo, hi };
}
function advise() {
  const s = state,
    { groups, d, rows } = analysis;
  if (s.view === "gage")
    return [
      "gage",
      t(
        "Check the balanced crossed design.",
        "Kiểm tra thiết kế chéo cân bằng.",
      ),
    ];
  if (s.secondX)
    return [
      "model",
      t(
        "Inspect both predictors and their correlation.",
        "Kiểm tra hai biến và tương quan.",
      ),
    ];
  if (s.mode === 1 || s.predictor)
    return [
      "scatter",
      t(
        "Use the numeric X values to estimate slope.",
        "Dùng biến X để ước tính hệ số góc.",
      ),
    ];
  if (groups.length > 1)
    return [
      "group",
      t(
        "Compare group centers and variation before pooling.",
        "So sánh trung tâm và độ biến thiên trước khi gộp.",
      ),
    ];
  if (attrs.includes(s.view))
    return [
      s.view,
      t(
        "Verify count type and equal exposure.",
        "Xác nhận loại dữ liệu đếm và cỡ mẫu bằng nhau.",
      ),
    ];
  if (s.mode === 2)
    return [
      "line",
      t(
        "Sequential measurements support an individuals chart. Review MR separately.",
        "Dữ liệu tuần tự phù hợp biểu đồ cá thể. Xem thêm MR.",
      ),
    ];
  if (d.jb != null && d.jb < 0.05)
    return [
      "dist",
      t(
        "Review the distribution before using normal capability indices.",
        "Kiểm tra phân phối trước khi dùng chỉ số năng lực chuẩn.",
      ),
    ];
  return [
    "line",
    t(
      "Check the sequence against your specification limits.",
      "Đối chiếu chuỗi với giới hạn tiêu chuẩn.",
    ),
  ];
}
function review() {
  let s = state,
    { a, d, cp, pp, totals, signals, groups, test, r2, rows } = analysis;
  let stats = [
    [t("Observations", "Số kết quả"), d.n],
    [meanText(), fmt(d.u)],
    [t("Sample SD", "SD mẫu"), fmt(d.sd)],
    [t("Flagged rows", "Dòng cảnh báo"), signals, signals],
  ];
  const summary = [
    [t("Median", "Trung vị"), fmt(d.box[2])],
    [
      t("Mode", "Mốt"),
      d.mode
        .slice(0, 4)
        .map((x) => fmt(x))
        .join(", ") || "—",
    ],
    ["Min / Max", fmt(d.box[0]) + " / " + fmt(d.box[4])],
    ["Q1 / Q3", fmt(d.box[1]) + " / " + fmt(d.box[3])],
    [t("Variance", "Phương sai"), fmt(d.sd ** 2, 5)],
    ["RSD %", fmt((100 * d.sd) / Math.abs(d.u))],
    [
      t("Mean 95% CI", "KTC 95% trung bình"),
      fmt(d.u - d.margin) + " – " + fmt(d.u + d.margin),
    ],
    ["Jarque–Bera p", fmt(d.jb, 4)],
    ["OOS", s.lo == null && s.hi == null ? "—" : totals.oos],
  ];
  let details = [
    t("Specification", "Tiêu chuẩn") +
      " " +
      (s.lo ?? "—") +
      " / " +
      (s.hi ?? "—") +
      " " +
      s.unit,
  ];
  if (
    s.mode !== 1 &&
    !attrs.includes(s.view) &&
    !s.wide &&
    !s.predictor &&
    s.view !== "gage"
  ) {
    summary.push(
      ["Cp / Cpk", cp.map((v) => fmt(v)).join(" / ")],
      ["Pp / Ppk", pp.map((v) => fmt(v)).join(" / ")],
    );
  }
  if (s.mode === 4) {
    summary.push(
      [yieldText() + " %", fmt(a.overall)],
      [loss() + " %", fmt(100 - a.overall)],
      [loss(), fmt(sum(rows.map((z) => z.a - z.b)))],
    );
  }
  if (s.mode === 1 || s.view === "scatter") {
    summary.push(
      [t("Slope", "Hệ số góc"), fmt(a.slope, 5)],
      ["R²", fmt(r2)],
      ["Pearson r", r2 == null ? "—" : fmt(Math.sign(a.slope) * Math.sqrt(r2))],
    );
  }
  if ([2, 3].includes(s.mode)) {
    details.push(
      t("Baseline rows", "Dòng nền") +
        " 1–" +
        s.n +
        " · " +
        fmt(a.mu) +
        " ± " +
        s.k +
        "σ · " +
        fmt(analysis.down) +
        " / " +
        fmt(analysis.up),
    );
    if (s.mode === 3) summary.push(["OOT", totals.oot]);
  }
  let message = t(
    signals +
      " of " +
      d.n +
      " rows flagged, including " +
      totals.oos +
      " OOS" +
      (s.mode === 3 ? " and " + totals.oot + " OOT" : "") +
      ".",
    "Có " +
      signals +
      "/" +
      d.n +
      " dòng cảnh báo, gồm " +
      totals.oos +
      " OOS" +
      (s.mode === 3 ? " và " + totals.oot + " OOT" : "") +
      ".",
  );
  if (s.lo == null && s.hi == null)
    message = t(
      signals +
        (signals === 1 ? " row flagged." : " rows flagged.") +
        " No specification limits entered.",
      "Có " + signals + " dòng cảnh báo. Chưa nhập giới hạn tiêu chuẩn.",
    );
  if (s.view === "gage" || s.view === "model") {
    message = t(
      "Review the model assumptions before interpreting these estimates.",
      "Kiểm tra giả định của mô hình trước khi diễn giải.",
    );
  } else if (groups.length > 1) {
    let low = groups.reduce((l, g) => (g.u < l.u ? g : l)),
      high = groups.reduce((l, g) => (g.u > l.u ? g : l));
    message +=
      " " +
      t("Group mean range", "Khoảng trung bình nhóm") +
      " " +
      low.name +
      " – " +
      high.name +
      " (Δ " +
      fmt(high.u - low.u) +
      ").";
    if (test) {
      details.push(
        test.method +
          " = " +
          fmt(test.score) +
          " · df " +
          (typeof test.df === "number" ? fmt(test.df, 1) : test.df) +
          " · p " +
          fmt(test.p, 4),
      );
      message +=
        " " +
        (test.p < 0.05
          ? t(
              "Review the group difference and possible confounders.",
              "Xem xét khác biệt nhóm và yếu tố gây nhiễu.",
            )
          : t(
              "No clear difference at 5%. Equivalence is unproven.",
              "Chưa thấy khác biệt ở mức 5%. Chưa chứng minh tương đương.",
            ));
    }
  } else if (s.mode === 1)
    message +=
      " " +
      t("Estimated monthly change", "Thay đổi mỗi tháng") +
      " " +
      fmt(a.slope, 4) +
      " " +
      s.unit +
      ".";
  else if (
    cp[1] < 1 &&
    Number.isFinite(cp[1]) &&
    !s.predictor &&
    !attrs.includes(s.view) &&
    !s.wide
  )
    message +=
      " " +
      t(
        "Cpk below 1. Review stability and centering.",
        "Cpk dưới 1. Kiểm tra độ ổn định và độ lệch tâm.",
      );
  if (s.dups)
    message +=
      " " +
      t(
        "Possible duplicates retained in source",
        "Dòng có thể trùng trong nguồn",
      ) +
      " " +
      s.dups +
      ".";
  if (attrs.includes(s.view) || ["xr", "xs"].includes(s.view))
    details.push(
      t(
        "Selected chart uses all filtered rows, with fixed 3σ limits. Baseline applies to the individual results only.",
        "Biểu đồ đã chọn dùng toàn bộ dòng sau lọc với giới hạn 3σ cố định. Nền chỉ áp dụng cho kết quả cá thể.",
      ),
    );
  let notes = [oosRule(), rules(s.mode).replace(/± 3/g, "± " + s.k)];
  if (s.mode !== 1)
    notes.push(
      "RUN " +
        s.run +
        " / TREND " +
        s.trend +
        " · " +
        t(
          "Consecutive points on one side of baseline mean / strictly monotonic. Zero disables. Each qualifying endpoint is flagged.",
          "Các điểm cùng phía so với trung bình nền / tăng hoặc giảm liên tiếp. Nhập 0 để tắt. Đánh dấu điểm cuối mỗi chuỗi.",
        ),
    );
  notes.push(
    t(
      "Cp/Cpk use mean MR / 1.128. Pp/Ppk use sample SD. Interpret only for stable, approximately normal, comparable measurements. Jarque–Bera is approximate from n=20.",
      "Cp/Cpk dùng MR trung bình / 1,128. Pp/Ppk dùng SD mẫu. Chỉ diễn giải khi quá trình ổn định, dữ liệu gần chuẩn và tương đồng. Jarque–Bera xấp xỉ từ 20 mẫu.",
    ),
  );
  if (groups.length > 1 && s.view !== "gage")
    notes.push(
      t(
        "Independent groups. Welch for two, classical equal-variance ANOVA for more. Check assumptions and sampling balance. Pooled trend and capability may mislead.",
        "Nhóm độc lập. Welch cho hai nhóm, ANOVA phương sai bằng nhau cho nhiều nhóm. Kiểm tra giả định và cân bằng mẫu. Thận trọng khi gộp dữ liệu.",
      ),
    );
  if (s.view !== "line")
    notes.push(
      t(
        "Flags refer to the original series. Chart-specific alerts are shown separately.",
        "Cảnh báo dòng áp dụng cho chuỗi gốc. Cảnh báo riêng của biểu đồ hiển thị riêng.",
      ),
    );
  const head = [
    "#",
    s.mode === 1 ? months() : s.view === "gage" ? t("Part", "Mẫu") : batch(),
    t("Group", "Nhóm"),
    ...(s.predictor ? [s.predictor] : []),
    ...(s.secondX ? [s.secondX] : []),
    ...(s.mode === 4
      ? [t("Input", "Đầu vào"), t("Output", "Đầu ra"), loss()]
      : []),
    s.mode === 4 ? yieldText() + " %" : result(),
    ...(s.mode === 2 ? ["MR"] : []),
    signal(),
  ];
  const table = rows.map((r, j) => [
    r.original || r.id,
    s.mode === 1 ? r.x : r.label,
    s.split ? (j < s.split ? "A" : "B") : r.group || "—",
    ...(s.predictor ? [r.x] : []),
    ...(s.secondX ? [r.z] : []),
    ...(s.mode === 4 ? [r.a, r.b, fmt(r.a - r.b)] : []),
    fmt(r.y, 5),
    ...(s.mode === 2 ? [fmt(r.delta)] : []),
    r.flags.join(" + ") || "—",
  ]);
  return { head, table, stats, summary, details, message, notes };
}
function workspace() {
  clearLab();
  m = state.mode;
  analysis = investigate(state);
  output = review();
  let s = state,
    { stats, summary, details, message, notes } = output,
    choices = [...new Set(s.rows.map((r) => r.group).filter(Boolean))],
    { groups, d } = analysis,
    [rec, why] = advise();
  let options = Object.keys(views()).filter((k) =>
    k === "model"
      ? !!s.secondX
      : k === "gage"
        ? m === 0
        : m === 2 || ["line", "dist", "group", "scatter", "pareto"].includes(k),
  );
  $("main").innerHTML =
    `<div class="work"><div class="wrap"><div class="spread"><div><div class="kicker">HT TrendLab &nbsp; / &nbsp; V1.5</div><h2>${names()[m]}</h2><div class="summary src">${esc(source())}</div></div><div class="row"><button class="btn small" onclick="demos()">${icon("database")}${demoText()}</button><button id="export" class="btn primary small" onclick="exportsMenu()">${icon("download")}${t("Export report", "Xuất báo cáo")}</button></div></div><div class="layout"><aside class="panel"><h3>${t("Analysis settings", "Thiết lập")}</h3><form id="settings" onsubmit="applySettings(event)" oninput="markDirty()">${choices.length ? selectBox(t("Group filter", "Lọc nhóm"), "filter", [t("All groups", "Tất cả nhóm"), ...choices], choices.indexOf(s.filter) + 1) : ""}${bounds(s.lo, s.hi)}${m === 4 ? "" : input(t("Result unit", "Đơn vị"), "unit", s.unit, "text")}${[2, 3].includes(m) ? '<div class="grid">' + input(t("Baseline N", "Số mẫu nền"), "n", s.n) + input(t("Limit σ", "Giới hạn σ"), "k", s.k) + "</div>" : ""}${m === 1 ? "" : '<div class="grid">' + input("RUN", "run", s.run) + input("TREND", "trend", s.trend) + "</div>"}${input(t("Before / after · split at N", "Trước / sau · tách tại N"), "split", s.split)}<small>${t("0 keeps original groups.", "0 giữ nhóm gốc.")}</small>${["xr", "xs"].includes(s.view) ? input(t("Subgroup size (2–10)", "Cỡ nhóm (2–10)"), "size", s.size) : ""}${["p", "np", "u"].includes(s.view) ? input(t("Units per sample", "Số đơn vị mỗi mẫu"), "den", s.den) : ""}<div id="err" class="error"></div><button class="btn primary full">${t("Apply settings", "Áp dụng")}</button></form><button class="change link" onclick="start(state.mode)">${icon("file-up")}${t("Change data", "Đổi dữ liệu")}</button><details><summary>${method()}</summary>${notes.map((n) => '<p class="summary">' + esc(n) + "</p>").join("")}</details></aside><section class="desk"><div class="panel"><div class="spread"><h3>${esc(s.unit ? result() + " (" + s.unit + ")" : result())}</h3>${selectBox(
      "",
      "chartView",
      options.map((k) => views()[k]),
      options.indexOf(s.view),
      "setView('" + options.join(",") + "'.split(',')[+this.value])",
    )}</div>${metrics(stats)}<div id="plot"></div><div id="chartNote" class="summary"></div><div class="spread"><small id="point">${t("Drag the slider to zoom. Select a point for details.", "Kéo thanh trượt để phóng to. Chọn điểm để xem chi tiết.")}</small><button class="link" onclick="chart.dispatchAction({type:'dataZoom',start:0,end:100})">${t("Reset zoom", "Đặt lại")}</button></div></div><div class="insight"><b>${icon("scan-line")}${t("Analysis review", "Nhận xét")}</b><p>${esc(message)}</p><p>${esc(details.join(" · "))}</p><button onclick="setView('${rec}')">${icon("chart-line")}${views()[rec]}</button> ${why}</div></section></div><div class="panel"><h3>${t("Statistical summary", "Thống kê mô tả")}</h3><div class="numbers">${summary.map(([k, v]) => "<div><small>" + k + "</small><b>" + esc(v) + "</b></div>").join("")}</div><small>${notes.find((n) => n.startsWith("Cp"))}</small></div>${groups.length > 1 ? '<div class="panel"><h3>' + t("Group comparison", "So sánh nhóm") + '</h3><div class="scroll">' + htmlTable(...groupTable()) + "</div></div>" : ""}<div class="panel"><div class="spread"><h3>${t("Observation details", "Chi tiết kết quả")}</h3><label class="row"><input type="checkbox" id="only" onchange="showRows(this.checked)">${signal()} (${analysis.signals})</label></div><div class="scroll" id="rows"></div></div><small>${caution()}</small></div></div>`;
  showRows(false);
  drawChart();
  icons();
}
function groupTable() {
  return [
    [
      t("Group", "Nhóm"),
      "N",
      meanText(),
      "SD",
      "Min",
      "Q1",
      t("Median", "Trung vị"),
      "Q3",
      "Max",
    ],
    analysis.groups.map((g) => [
      g.name,
      g.v.length,
      ...[g.u, g.sd, ...g.box].map((x) => fmt(x)),
    ]),
  ];
}
function showRows(only) {
  $("#rows").innerHTML = htmlTable(
    output.head,
    output.table.filter((r, i) => !only || analysis.rows[i].flags.length),
  );
}
function markDirty() {
  dirty = true;
  $("#export").disabled = true;
  $("#err").textContent = t(
    "Apply edits before changing charts.",
    "Áp dụng trước khi đổi biểu đồ.",
  );
}
function setView(k) {
  if (dirty) {
    $("#chartView").selectedIndex = [...$("#chartView").options].findIndex(
      (o) => o.text === views()[state.view],
    );
    return;
  }
  state.view = k;
  workspace();
}
function applySettings(e) {
  e.preventDefault();
  try {
    const val = (id) => +$("#" + id).value,
      filter = $("#filter")?.selectedIndex
        ? $("#filter").selectedOptions[0].text
        : "",
      rows = state.rows.filter((r) => !filter || r.group === filter),
      len = rows.length;
    let next = {
      ...state,
      ...readBounds(),
      filter,
      unit: $("#unit")?.value.trim() ?? "%",
      n: len,
    };
    for (let id of ["n", "run", "trend", "split", "size", "den", "k"])
      if ($("#" + id)) next[id] = val(id);
    let { n, run, trend, split, size, den, k } = next;
    if (
      ![n, run, trend, split, size, den].every(Number.isInteger) ||
      n < 2 ||
      n > len - (m === 3 ? 1 : 0) ||
      split < 0 ||
      split >= len ||
      run < 0 ||
      trend < 0 ||
      run === 1 ||
      trend === 1 ||
      k <= 0 ||
      k > 10 ||
      size < 2 ||
      size > 10 ||
      den < 1
    )
      throw Error(
        t(
          "Check settings. Baseline needs at least two rows. Split must be below filtered N.",
          "Kiểm tra thiết lập. Nền cần ít nhất hai dòng. Điểm tách phải nhỏ hơn N sau lọc.",
        ),
      );
    if ([2, 3].includes(m) && !SD(rows.slice(0, n).map((r) => r.y)))
      throw Error(t("Baseline has no variation.", "Nền không biến thiên."));
    state = next;
    workspace();
  } catch (err) {
    $("#err").textContent = err.message;
  }
}
function drawChart() {
  const s = state,
    { rows, v, d, a, groups, totals, down, up, sigma } = analysis,
    k = s.view;
  chart = echarts.init($("#plot"), null, { renderer: "canvas" });
  let labels = rows.map((r, i) => (s.mode === 1 ? String(r.x) : String(i + 1))),
    series = [],
    continuous = false,
    note = "",
    axis = s.mode === 1 ? months() : t("Sequence", "Thứ tự"),
    red = "#d47128",
    green = "#008c7c",
    blue = "#4869c4",
    purple = "#8558bb",
    marks = [],
    secondary = false,
    indices = true;
  const line = (name, data, color = green, type = "line", extra = {}) =>
    series.push({
      name,
      type,
      data,
      itemStyle: { color },
      showSymbol: v.length < 120,
      symbol: "circle",
      symbolSize: 6,
      ...extra,
    });
  const mark = (value, name, color) => {
    if (Number.isFinite(value))
      marks.push({
        yAxis: value,
        name,
        lineStyle: { color },
        label: { formatter: name, position: "end", color },
      });
  };
  const fail = (msg) => {
    output.invalid = true;
    $("#export").disabled = true;
    $("#plot").innerHTML = '<p class="error">' + msg + "</p>";
    $("#chartNote").textContent = "";
  };
  const alerts = (data, l, h) => {
    let count = data.filter((z) => z != null && (z < l || z > h)).length;
    note += " · " + t("Outside limits", "Ngoài giới hạn") + " " + count;
    return data.map((z) =>
      z != null && (z < l || z > h)
        ? { value: z, itemStyle: { color: red }, symbolSize: 10 }
        : z,
    );
  };
  if (k === "model") {
    let b = twoFactors(rows);
    if (!b)
      return fail(
        t(
          "Select more rows with independent predictors.",
          "Chọn thêm dòng có hai biến độc lập.",
        ),
      );
    indices = false;
    axis = t("Observed", "Giá trị thực");
    continuous = true;
    line(
      t("Predicted", "Dự đoán"),
      rows.map((r) => [r.y, b.b0 + b.b1 * r.x + b.b2 * r.z]),
      green,
      "scatter",
    );
    line(
      "y = x",
      [
        [d.box[0], d.box[0]],
        [d.box[4], d.box[4]],
      ],
      blue,
    );
    note =
      "Y = " +
      fmt(b.b0) +
      " + (" +
      fmt(b.b1) +
      ") X1 + (" +
      fmt(b.b2) +
      ") X2 · R² " +
      fmt(b.r2, 5) +
      " · X1 = " +
      s.predictor +
      " · X2 = " +
      s.secondX;
    output.correlations = [
      ["Pearson", "Y", "X1", "X2"],
      [
        ["Y", 1, fmt(b.xy), fmt(b.zy)],
        ["X1", fmt(b.xy), 1, fmt(b.xz)],
        ["X2", fmt(b.zy), fmt(b.xz), 1],
      ],
    ];
  } else if (k === "gage") {
    let b = crossed(rows);
    if (!b)
      return fail(
        t(
          "Map batch to part ID and group to operator. Require ≥2 parts, ≥2 operators and equal repeats ≥2 per cell.",
          "Chọn lô làm mã mẫu, nhóm làm người đo. Cần ít nhất 2 mẫu, 2 người đo và số lần lặp bằng nhau từ 2 trở lên.",
        ),
      );
    indices = false;
    axis = "SD";
    labels = t(
      ["Repeatability", "Reproducibility", "Part-to-part"],
      ["Độ lặp lại", "Độ tái lập", "Giữa các mẫu"],
    );
    line("SD", [b.repeat, b.repro, b.part], green, "bar");
    note =
      "ANOVA " +
      b.p +
      " × " +
      b.o +
      " × " +
      b.n +
      " · %GRR (SD) " +
      fmt(b.pct) +
      "% · " +
      labels
        .map((l, i) => l + " " + fmt([b.repeat, b.repro, b.part][i]))
        .join(" · ") +
      t(
        ". Interaction retained. Negative components set to zero.",
        ". Giữ tương tác. Thành phần âm quy về 0.",
      );
  } else if (["line", "scatter"].includes(k)) {
    continuous = k === "scatter" || s.mode === 1;
    if (continuous) axis = s.predictor || axis;
    let data = rows.map((r, i) => {
      let value = continuous ? [r.x, r.y] : r.y;
      return r.flags.length
        ? { value, itemStyle: { color: red }, symbolSize: 10 }
        : value;
    });
    line(result(), data, green, k === "scatter" ? "scatter" : "line", {
      areaStyle: continuous ? undefined : { opacity: 0.06 },
    });
    if (continuous && Number.isFinite(a.slope))
      line(
        t("Fit", "Hồi quy"),
        rows.map((r, i) => [r.x, a.fit[i]]).sort((a, b) => a[0] - b[0]),
        blue,
        "line",
        { showSymbol: false, lineStyle: { type: "dashed" } },
      );
    else mark(a.mu, meanText(), blue);
    mark(s.lo, "LSL", red);
    mark(s.hi, "USL", red);
    if ([2, 3].includes(s.mode)) {
      mark(up, s.mode === 2 ? "UCL" : "OOT+", purple);
      mark(down, s.mode === 2 ? "LCL" : "OOT−", purple);
    }
    note = t(
      "Orange points indicate flagged observations.",
      "Điểm màu cam là các dòng cảnh báo.",
    );
  } else if (k === "group") {
    indices = false;
    labels = groups.map((g) => g.name);
    axis = t("Group", "Nhóm");
    line(
      t("Distribution", "Phân bố"),
      groups.map((g) => g.box),
      "#aeebe1",
      "boxplot",
      { itemStyle: { color: "#b5ede5", borderColor: green } },
    );
    line(
      meanText(),
      groups.map((g, i) => [i, g.u]),
      blue,
      "scatter",
      { symbolSize: 10 },
    );
    note = "Min · Q1 · " + t("Median", "Trung vị") + " · Q3 · Max";
  } else if (k === "dist") {
    indices = false;
    let min = d.box[0],
      max = d.box[4],
      n = min === max ? 1 : Math.ceil(Math.log2(v.length) + 1),
      width = (max - min) / n || 1,
      counts = Array(n).fill(0);
    v.forEach((z) => counts[Math.min(n - 1, Math.floor((z - min) / width))]++);
    labels = counts.map((_, i) => fmt(min + width * i, 3));
    line(t("Frequency", "Tần suất"), counts, green, "bar", {
      barCategoryGap: "4%",
    });
    axis = t("Bin start", "Đầu khoảng");
    note = t("Bin width ", "Độ rộng ") + fmt(width, 4);
  } else if (k === "pareto") {
    indices = false;
    let entries = Object.entries(totals)
      .filter(([_, n]) => n)
      .sort((a, b) => b[1] - a[1]);
    labels = entries.map(([l]) => (l === "limit" ? "I" : l.toUpperCase()));
    let values = entries.map((e) => e[1]);
    line(signal(), values, green, "bar");
    secondary = true;
    line(
      "%",
      values.map((_, j) => (100 * sum(values.slice(0, j + 1))) / sum(values)),
      blue,
      "line",
      { yAxisIndex: 1 },
    );
    axis = "";
    note = entries.length
      ? t(
          "A row may have multiple signals.",
          "Một dòng có thể có nhiều cảnh báo.",
        )
      : t("No flags in this series.", "Không có cảnh báo.");
  } else if (k === "mr") {
    note = "MR · UCL " + fmt(3.267 * a.range);
    line(
      "MR",
      alerts(
        rows.map((r) => r.delta),
        0,
        3.267 * a.range,
      ),
    );
    mark(a.range, "MR", blue);
    mark(3.267 * a.range, "UCL", red);
    mark(0, "LCL", red);
  } else if (k === "ew") {
    note =
      "λ 0.2 · " +
      s.k +
      "σ · " +
      t("Outside limits", "Ngoài giới hạn") +
      " " +
      rows.filter((r) => r.ew > r.eu || r.ew < r.el).length;
    line(
      "EWMA",
      rows.map((r) => r.ew),
    );
    line(
      "UCL",
      rows.map((r) => r.eu),
      red,
      "line",
      { showSymbol: false },
    );
    line(
      "LCL",
      rows.map((r) => r.el),
      red,
      "line",
      { showSymbol: false },
    );
    mark(a.mu, "CL", blue);
  } else if (k === "cus") {
    note =
      "k 0.5σ · h 5σ · " +
      t("Outside limits", "Ngoài giới hạn") +
      " " +
      rows.filter((r) => r.cplus > 5 || r.cminus < -5).length;
    line(
      "C+",
      rows.map((r) => r.cplus),
    );
    line(
      "C−",
      rows.map((r) => r.cminus),
      blue,
    );
    mark(5, "+5", red);
    mark(-5, "−5", red);
  } else if (attrs.includes(k)) {
    if (
      v.some(
        (z) =>
          !Number.isInteger(z) ||
          z < 0 ||
          (["np", "p"].includes(k) && z > s.den),
      )
    )
      return fail(
        t(
          "Use nonnegative integer counts. For p/np each count must be ≤ units sampled.",
          "Dùng số đếm nguyên không âm. Với p/np số lỗi không vượt cỡ mẫu.",
        ),
      );
    let b = attributes(v, k, s.den);
    note =
      (k === "c"
        ? t("Equal exposure", "Cùng mức phơi nhiễm")
        : "n = " + s.den) +
      " · " +
      fmt(b.low) +
      " / " +
      fmt(b.high);
    line(k, alerts(b.values, b.low, b.high));
    mark(b.center, "CL", blue);
    mark(b.low, "LCL", red);
    mark(b.high, "UCL", red);
  } else {
    indices = false;
    if (v.length % s.size || v.length < 2 * s.size)
      return fail(
        t(
          "Choose a size dividing N exactly, with at least two subgroups.",
          "Chọn cỡ nhóm chia hết N, tối thiểu hai nhóm.",
        ),
      );
    let b = subgroup(v, s.size, k),
      name = k === "xr" ? "R" : "S";
    axis = t("Consecutive subgroups", "Nhóm liên tiếp");
    labels = b.means.map((_, i) => String(i + 1));
    note =
      "n = " +
      s.size +
      " · X̄ " +
      fmt(b.mu - b.width) +
      " / " +
      fmt(b.mu + b.width);
    line("X̄", alerts(b.means, b.mu - b.width, b.mu + b.width));
    mark(b.mu - b.width, "LCL", red);
    mark(b.mu + b.width, "UCL", red);
    mark(b.mu, "CL", blue);
    note += " · " + name + " " + fmt(b.low) + " / " + fmt(b.high);
    secondary = true;
    line(name, alerts(b.spread, b.low, b.high), blue, "line", {
      yAxisIndex: 1,
      markLine: {
        symbol: "none",
        label: { show: false },
        data: [{ yAxis: b.low }, { yAxis: b.high }],
      },
    });
  }
  series[0].markLine = { silent: true, symbol: "none", data: marks };
  let y = {
    type: "value",
    scale: !["dist", "pareto"].includes(k),
    splitLine: { lineStyle: { color: "#e6eeef" } },
  };
  const values = [...marks.map((z) => z.yAxis)];
  if (values.length) {
    y.min = (v) =>
      Math.min(v.min, ...values) -
      0.05 * (Math.max(v.max, ...values) - Math.min(v.min, ...values));
    y.max = (v) =>
      Math.max(v.max, ...values) +
      0.05 * (Math.max(v.max, ...values) - Math.min(v.min, ...values));
  }
  chart.setOption({
    animation: false,
    backgroundColor: "#fff",
    grid: {
      left: 8,
      right: secondary ? 65 : 52,
      top: 48,
      bottom: 72,
      containLabel: true,
    },
    legend: { type: "scroll", top: 2 },
    tooltip: { renderMode: "richText", confine: true, trigger: "item" },
    xAxis: {
      type: continuous ? "value" : "category",
      scale: true,
      data: continuous ? undefined : labels,
      name: axis.slice(0, 30),
      nameLocation: "center",
      nameGap: 28,
      axisLabel: { hideOverlap: true, width: 85, overflow: "truncate" },
    },
    yAxis: secondary
      ? [
          y,
          {
            type: "value",
            splitLine: { show: false },
            max: k === "pareto" ? 100 : undefined,
          },
        ]
      : y,
    dataZoom: [
      { type: "inside", zoomOnMouseWheel: "ctrl" },
      {
        type: "slider",
        height: 19,
        bottom: 6,
        borderColor: "#dae6e7",
        brushSelect: false,
      },
    ],
    series,
  });
  output.chartNote = note;
  $("#chartNote").textContent = note;
  if (output.correlations)
    $("#chartNote").insertAdjacentHTML(
      "beforeend",
      htmlTable(...output.correlations),
    );
  chart.on("click", (p) => {
    let r = rows[p.dataIndex];
    $("#point").textContent =
      (indices && r
        ? r.label + " · " + r.flags.join(" ") + " · "
        : p.name + " · ") +
      p.seriesName +
      " " +
      JSON.stringify(p.value);
  });
}
