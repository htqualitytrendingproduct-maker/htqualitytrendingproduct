const $ = (s) => document.querySelector(s),
  dlg = $("dialog"),
  esc = (x) =>
    String(x)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;"),
  icon = (i) => '<i data-lucide="' + i + '"></i>',
  icons = () => lucide.createIcons(),
  params = new URLSearchParams(location.search);
let vi = params.get("lang") === "vi",
  m = 0,
  state = null,
  book,
  sheet,
  headers,
  filename;
const t = (a, b) => (vi ? b : a),
  num = (x, k = 2) =>
    x == null
      ? "—"
      : x.toLocaleString(vi ? "vi-VN" : "en-US", {
          minimumFractionDigits: k,
          maximumFractionDigits: k,
          useGrouping: false,
        }),
  names = () =>
    t(
      [
        "QC analytical trends",
        "Stability trends",
        "Process control",
        "OOS & OOT",
        "Yield & loss",
      ],
      [
        "Xu hướng QC",
        "Độ ổn định",
        "Kiểm soát quá trình",
        "OOS & OOT",
        "Hiệu suất & hao hụt",
      ],
    ),
  desc = () =>
    t(
      [
        "Track test results, variability and specification limits.",
        "Measure change over time with a fitted trend line.",
        "Find process shifts with individuals and moving range charts.",
        "Screen for results outside specifications or historical trends.",
        "Compare input and output across manufacturing batches.",
      ],
      [
        "Theo dõi kết quả kiểm nghiệm, độ biến thiên và giới hạn tiêu chuẩn.",
        "Đánh giá sự thay đổi theo thời gian bằng hồi quy tuyến tính.",
        "Theo dõi quá trình bằng biểu đồ cá thể và khoảng biến thiên trượt.",
        "Phát hiện kết quả ngoài tiêu chuẩn hoặc lệch xu hướng lịch sử.",
        "So sánh đầu vào và đầu ra giữa các lô sản xuất.",
      ],
    ),
  symbols = [
    "flask-conical",
    "chart-no-axes-combined",
    "activity",
    "triangle-alert",
    "factory",
  ],
  colors = ["#008779", "#3066d2", "#7452cc", "#d17a15", "#087c9a"],
  badge = (i) =>
    '<span class="icon" style="--accent:' +
    colors[i] +
    '">' +
    icon(symbols[i]) +
    "</span>",
  importText = () => t("Analyze Excel", "Phân tích Excel"),
  demoText = () => t("Demo datasets", "Dữ liệu mẫu"),
  method = () => t("Methods", "Phương pháp"),
  privacy = () =>
    t(
      "Measurements stay in memory until refresh or close. Optional mapping saves headers and column choices locally.",
      "Đóng hoặc tải lại thẻ sẽ xóa kết quả đo. Có thể lưu tiêu đề và lựa chọn cột trên thiết bị.",
    ),
  caution = () =>
    t(
      "Exploratory screening only. Verify the data and rules against your approved procedure before making quality decisions.",
      "Chỉ dùng để sàng lọc. Xác minh dữ liệu và quy tắc theo quy trình đã phê duyệt trước khi ra quyết định chất lượng.",
    ),
  spec = () => t("Specification limits", "Giới hạn tiêu chuẩn"),
  signal = () => t("Signals", "Cảnh báo"),
  meanText = () => t("Mean", "Trung bình"),
  months = () => t("Month", "Tháng"),
  batch = () => t("Batch", "Lô"),
  result = () => t("Result", "Kết quả"),
  yieldText = () => t("Yield", "Hiệu suất"),
  loss = () => t("Loss", "Hao hụt"),
  demoTextShort = () => t("Demo data", "Dữ liệu mẫu");
function drawHeader() {
  document.documentElement.lang = vi ? "vi" : "en";
  $("header").innerHTML =
    `<div class="wrap spread"><button class="brand" onclick="home()"><svg viewBox="0 0 42 42" fill="none"><rect width="42" height="42" rx="12" fill="#007e73"/><path d="M7 28L16 18L23 24L34 11" stroke="white" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/><circle cx="34" cy="11" r="3.4" fill="#94f5cf"/><path d="M15 32L21 30L27 32L35 23" stroke="#75d6c4" stroke-width="2.5" stroke-linecap="round"/></svg>HT TrendLab</button><nav><button onclick="home(true)">${t("Analysis modules", "Mô-đun phân tích")}</button><button onclick="demos()">${demoText()}</button><button onclick="methods()">${method()}</button></nav><div class="row"><button class="lang" onclick="vi=!vi;render()">${icon("globe")}${vi ? "VI" : "EN"}${icon("chevron-down")}</button><button class="btn primary small" onclick="start(state?.mode||0)">${icon("file-spreadsheet")}${importText()}</button></div></div>`;
  $("footer").innerHTML =
    `<div class="wrap spread"><b>HT TrendLab &nbsp; v1.5</b><div class="row"><button onclick="methods()">${method()}</button><button onclick="demos()">${demoText()}</button><button onclick="modal(t('Privacy','Quyền riêng tư'),'<p>'+privacy()+'</p><p>'+t('No workbook upload or tracking. Downloaded reports stay on your device. Clear site data to remove saved headers.','Không tải tệp lên máy chủ hoặc theo dõi người dùng. Báo cáo đã tải xuống vẫn còn trên thiết bị.')+'</p>')">${t("Privacy", "Quyền riêng tư")}</button></div></div>`;
}
function home(scroll = false) {
  clearLab();
  state = null;
  book = null;
  sheet = null;
  render();
  scroll ? $("#modules").scrollIntoView() : window.scrollTo(0, 0);
}
function render() {
  drawHeader();
  if (state) {
    workspace();
    return;
  }
  let waves = Array.from(
    { length: 42 },
    (_, i) =>
      `<path d="M-30 ${485 + i * 3} C340 ${730 - i * 5} 580 ${185 + i * 10} 944 ${418 + i * 4} S1330 ${230 + i * 7} 1490 ${35 + i * 6}"/>`,
  ).join("");
  $("main").innerHTML =
    `<section class="hero"><svg class="waves" viewBox="0 0 1440 580" preserveAspectRatio="none" fill="none" stroke="#10ac9d" opacity=".29" stroke-dasharray="1 6" stroke-linecap="round" stroke-width="1.4">${waves}</svg><div class="wrap"><div><div class="kicker">${t("Advanced quality analytics · V1.5", "Phân tích chất lượng nâng cao · V1.5")}</div><h1>${t("Quality trends,", "Xu hướng QC,")}<br><em>${t("made clear.", "rõ từng điểm.")}</em></h1><p class="lead">${t("Explore process capability, compare batches and investigate shifts in your Excel data. Your analysis stays in your browser.", "Phân tích dữ liệu Excel, lập biểu đồ kiểm soát và xuất báo cáo PDF chuyên nghiệp. Miễn phí và riêng tư ngay trên trình duyệt.")}</p><div class="row"><button class="btn primary" onclick="start(state?.mode||0)">${icon("file-spreadsheet")}${importText()}</button><button class="btn" onclick="useDemo(5)">${icon("circle-play")}${t("Explore demo", "Thử dữ liệu mẫu")}</button></div><div class="note">${icon("shield-check")}${t("Your files never leave your device", "Tệp luôn nằm trên thiết bị của bạn")}</div></div><div class="panel preview"><div class="spread"><h3>${t("Assay trend", "Xu hướng hàm lượng")} (%)</h3><span class="pill">${demoTextShort()}</span></div><div id="sample"></div></div></div></section><section class="wrap modules" id="modules"><div class="spread"><h2>${t("Analysis modules", "Mô-đun phân tích")}</h2><button class="link" onclick="demos()">${icon("database")}${demoText()}</button></div><div class="tiles">${names()
      .map(
        (name, i) =>
          `<button class="tile" style="--accent:${colors[i]}" onclick="start(${i})"><div class="spread">${badge(i)}${icon("chevron-right")}</div><strong>${name}</strong><p>${desc()[i]}</p></button>`,
      )
      .join("")}</div></section>`;
  const a = analyze(demo(0), 0, 97, 103, 30);
  $("#sample").innerHTML =
    metrics([
      [t("Batches", "Số lô"), 30],
      [meanText(), num(a.mean) + "%"],
      ["OOS", a.oos, true],
    ]) + '<div id="example"></div>';
  plot($("#example"), a, { mode: 0, lo: 97, hi: 103, unit: "%" }, true);
  icons();
}
function metrics(list) {
  return (
    '<div class="metrics">' +
    list
      .map(
        ([k, v, w]) =>
          `<div class="metric"><small>${k}</small><b class="${w ? "warn" : ""}">${esc(v)}</b></div>`,
      )
      .join("") +
    "</div>"
  );
}
function modal(title, html) {
  dlg.innerHTML =
    `<div class="spread"><h2>${title}</h2><button aria-label="Close" onclick="dlg.close()">${icon("x")}</button></div>` +
    html;
  icons();
  if (!dlg.open) dlg.showModal();
}
function rules(i) {
  return t(
    [
      "Arithmetic mean, sample SD (n − 1) and relative SD (100 × SD / |mean|).",
      "Ordinary least squares over elapsed months for one batch and condition. Slope is change per month. No expiry estimate.",
      "Individuals limits = baseline mean ± 3 × average moving range / 1.128. MR = absolute consecutive change. MR upper limit = 3.267 × baseline average MR.",
      "OOT screens only subsequent values outside the baseline mean ± 3 sample SD. A result may also be OOS. Use a representative, stable baseline.",
      "Yield = 100 × output / input. Loss = input − output. Overall yield uses totals. Negative loss indicates apparent gain.",
    ],
    [
      "Trung bình cộng, độ lệch chuẩn mẫu (n − 1) và RSD (100 × SD / |trung bình|).",
      "Hồi quy tuyến tính theo tháng cho một lô và một điều kiện. Hệ số góc là mức thay đổi mỗi tháng. Không ước tính hạn dùng.",
      "Giới hạn cá thể = trung bình nền ± 3 × MR trung bình nền / 1,128. MR là độ chênh tuyệt đối của hai điểm liên tiếp. Giới hạn trên MR = 3,267 × MR trung bình nền.",
      "Chỉ xét OOT ở các điểm sau giai đoạn nền, ngoài trung bình nền ± 3 SD mẫu. Một điểm có thể đồng thời là OOS. Chọn dữ liệu nền ổn định và đại diện.",
      "Hiệu suất = 100 × đầu ra / đầu vào. Hao hụt = đầu vào − đầu ra. Hiệu suất chung tính theo tổng. Hao hụt âm thể hiện mức tăng biểu kiến.",
    ],
  )[i];
}
function oosRule() {
  return t(
    "OOS means strictly outside the entered limits. Blank limits are not evaluated.",
    "OOS là kết quả nằm ngoài giới hạn đã nhập. Giới hạn bỏ trống không được đánh giá.",
  );
}
function methods() {
  modal(
    method(),
    "<p>" +
      oosRule() +
      "</p>" +
      names()
        .map((s, i) => "<p><b>" + s + "</b><br>" + rules(i) + "</p>")
        .join("") +
      "<p>" +
      caution() +
      "</p>",
  );
}
function plot(el, a, s, example = false, mr = false) {
  const mode = s.mode,
    rows = a.results,
    labels = rows.map((r) => (mode === 1 ? r.x : r.label)),
    x = rows.map((r) => r.x),
    y = rows.map((r) => (mr ? r.delta : r.y)),
    red = "#dc8133",
    blue = "#4683c7",
    teal = "#008d80",
    gray = "#687f90",
    lines = [],
    legend = [[teal, mr ? "MR" : mode === 4 ? yieldText() : result()]];
  function guide(c, label, ...vs) {
    vs = vs.filter((v) => v != null);
    if (vs.length) {
      legend.push([c, label, true]);
      vs.forEach((v) => lines.push([c, v]));
    }
  }
  if (mr) {
    guide(blue, "MR̄", a.range);
    guide(red, "UCL", 3.267 * a.range);
  } else {
    if (mode === 1) legend.push([blue, t("Linear fit", "Hồi quy"), true]);
    else
      guide(
        blue,
        mode === 2 || mode === 3 ? t("Baseline", "Nền") : meanText(),
        mode === 2 || mode === 3 ? a.mu : a.mean,
      );
    guide(red, spec(), s.lo, s.hi);
    if (mode === 2) guide("#845ac7", "LCL / UCL", a.lower, a.upper);
    if (mode === 3)
      guide("#845ac7", "OOT ±3 SD", a.mu - 3 * a.sd, a.mu + 3 * a.sd);
  }
  legend.push([red, example ? "OOS" : signal()]);
  el.innerHTML =
    '<canvas class="chart"></canvas><div class="legend">' +
    legend
      .map(
        ([c, l, d]) =>
          `<span><i style="display:inline-block;${d ? "width:19px;border-top:2px dashed " + c : "width:9px;height:9px;border-radius:50%;background:" + c}"></i>${l}</span>`,
      )
      .join("") +
    "</div>";
  const canvas = el.firstChild;
  canvas.legend = legend;
  let X, Y, W, H;
  function draw() {
    W = Math.max(295, canvas.clientWidth);
    H = example
      ? Math.min(242, Math.max(194, W * 0.41))
      : Math.min(340, Math.max(225, W * 0.4));
    canvas.width = W * 3;
    canvas.height = H * 3;
    canvas.style.height = H + "px";
    let ctx = canvas.getContext("2d");
    ctx.scale(3, 3);
    const vals = [
        ...y.filter((v) => v != null),
        ...lines.map((l) => l[1]),
        ...(mode === 1 ? a.fit : []),
        ...(mr ? [0] : []),
      ],
      min = Math.min(...vals),
      max = Math.max(...vals),
      pad = (max - min || 1) * 0.12,
      bottom = example ? 96 : min - pad,
      top = example ? 104 : max + pad,
      B = H - 34;
    ctx.font = "12px Arial";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    const fmt = (v) =>
      example
        ? Math.round(v)
        : num(
            v,
            Math.max(
              0,
              Math.min(8, Math.ceil(-Math.log10((top - bottom) / 4)) + 1),
            ),
          );
    const L = Math.max(
        35,
        ...[top, bottom].map((v) => ctx.measureText(fmt(v)).width + 10),
      ),
      R = W - 19;
    X = (i) => L + ((R - L) * (x[i] - x[0])) / (x.at(-1) - x[0]);
    Y = (v) => B - ((v - bottom) * (B - 15)) / (top - bottom);
    function line(v, c, d = []) {
      ctx.beginPath();
      ctx.moveTo(L, Y(v));
      ctx.lineTo(R, Y(v));
      ctx.strokeStyle = c;
      ctx.lineWidth = 1;
      ctx.setLineDash(d);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    for (let i = 0; i <= 4; i++) {
      let v = bottom + (i * (top - bottom)) / 4;
      line(v, "#e4ebed");
      ctx.fillStyle = gray;
      ctx.fillText(fmt(v), L - 9, Y(v));
    }
    ctx.textAlign = "center";
    let last = -100;
    x.forEach((v, i) => {
      if (
        i === x.length - 1 ||
        (X(i) - last > Math.max(42, (R - L) / 7 - 2) && R - X(i) > 36)
      ) {
        ctx.fillText(
          mode === 1 ? String(v) : String(i + 1).padStart(2, "0"),
          X(i),
          H - 15,
        );
        last = X(i);
      }
    });
    lines.forEach(([c, v]) => line(v, c, [5, 4]));
    function trace(data) {
      ctx.beginPath();
      data.forEach((v, i) => {
        if (v != null) ctx.lineTo(X(i), Y(v));
      });
    }
    if (mode === 1) {
      trace(a.fit);
      ctx.strokeStyle = blue;
      ctx.lineWidth = 1.7;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    let gradient = ctx.createLinearGradient(0, 20, 0, B);
    gradient.addColorStop(0, "#02b59d37");
    gradient.addColorStop(1, "#02b59d02");
    trace(y);
    ctx.lineTo(R, B);
    ctx.lineTo(X(mr ? 1 : 0), B);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();
    trace(y);
    ctx.strokeStyle = teal;
    ctx.lineWidth = 2.3;
    ctx.lineJoin = "round";
    ctx.stroke();
    y.forEach((v, i) => {
      if (v == null) return;
      let bad = mr ? rows[i].move : rows[i].oos || rows[i].oot || rows[i].spc;
      if (!bad && y.length > 120) return;
      function dot(r, c) {
        ctx.beginPath();
        ctx.arc(X(i), Y(v), r, 0, 2 * Math.PI);
        ctx.fillStyle = c;
        ctx.fill();
      }
      if (bad) dot(10, "#ec8c2630");
      dot(bad ? 6 : 4, "white");
      dot(bad ? 4.6 : 3, bad ? red : teal);
    });
  }
  draw();
  canvas.redraw = draw;
  canvas.onpointermove = (e) => {
    let i = x.reduce(
      (j, v, k) =>
        Math.abs(X(k) - e.offsetX) < Math.abs(X(j) - e.offsetX) ? k : j,
      0,
    );
    if (y[i] == null) return;
    let tip =
      $(".tip") || document.body.appendChild(document.createElement("div"));
    tip.className = "tip";
    tip.style.left =
      Math.max(4, Math.min(innerWidth - 235, e.clientX + 9)) + "px";
    tip.style.top = Math.max(4, e.clientY - 54) + "px";
    tip.textContent =
      (mode === 1 ? months() + " " : "") +
      labels[i] +
      " · " +
      num(y[i], 4) +
      " " +
      s.unit;
  };
  canvas.onpointerleave = () => $(".tip")?.remove();
}
window.onresize = () =>
  document.querySelectorAll("canvas").forEach((c) => c.redraw?.());
function selectBox(label, id, opts, value, change = "") {
  return `<label>${label}<select id="${id}" onchange="${change}">${opts.map((v, i) => `<option value="${i}" ${i === value ? "selected" : ""}>${esc(v)}</option>`).join("")}</select></label>`;
}
function input(label, id, v, type = "number") {
  return `<label>${label}<input type="${type}" id="${id}" value="${esc(v ?? "")}" step="any" maxlength="50"></label>`;
}
