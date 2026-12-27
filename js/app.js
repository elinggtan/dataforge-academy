/* DataForge Academy V2 - static learning site.
 * Course map, lessons, graded practice, glossary, projects, review and progress (kept in this browser).
 * Answers are only fetched after the learner submits a task (ans/<task>.json).
 */
{
  "use strict";
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const app = $("#app");
  const BATCH = {
    A: "Excel 与数据基础", B: "统计、SQL 与数据质量", C: "Power BI 与 DAX", D: "Python 与 pandas",
    E: "VBA、自动化与 API", F: "分析轮岗与作品集", P: "Payroll 专项题组"
  };
  const BATCH_ORDER = ["A", "B", "C", "D", "E", "F", "P"];
  const STATUS = {
    none: ["未开始", ""], fail: ["未通过", "bad"], values: ["数值相符", "mint"], text: ["文字待自评", "mint"],
    followed: ["跟做完成", "dark"], full: ["完整通过", "ok"], indep: ["独立完成", "ok"]
  };
  const PASSED = new Set(["values", "text", "followed", "full", "indep"]);

  // ---------- storage (this browser only) ----------
  const KEY = "dfa2:progress";
  let S = { v: 1, lessons: {}, tasks: {}, projects: {}, unlock: {}, drafts: {}, log: [], last: null };
  let storageOk = true;
  try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(S, JSON.parse(raw)); }
  catch (e) { storageOk = false; }
  let saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try { localStorage.setItem(KEY, JSON.stringify(S)); storageOk = true; }
      catch (e) { storageOk = false; toast("这个浏览器不能保存进度，请定期在「进度」页导出。"); }
    }, 250);
  }
  const hot = self.claude && self.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ S }));
  if (hot && hot.ready) hot.ready(d => { if (!storageOk && d && d.S) { S = d.S; route(); } });
  const T = id => (S.tasks[id] = S.tasks[id] || { att: [] });
  const peekT = id => S.tasks[id] || { att: [] };

  function toast(msg) {
    const t = $("#toast"); t.firstElementChild.textContent = msg; t.hidden = false;
    clearTimeout(toast.h); toast.h = setTimeout(() => { t.hidden = true; }, 3200);
  }

  // ---------- data loading ----------
  const cache = {};
  function fetchJSON(p) {
    if (!cache[p]) cache[p] = fetch(p).then(r => { if (!r.ok) throw new Error(p + " " + r.status); return r.json(); });
    cache[p].catch(() => delete cache[p]);
    return cache[p];
  }
  const bytesCache = {};
  function fetchBytes(p) {
    if (!bytesCache[p]) bytesCache[p] = fetch(p).then(r => { if (!r.ok) throw new Error("下载失败 " + r.status); return r.arrayBuffer(); });
    bytesCache[p].catch(() => delete bytesCache[p]);
    return bytesCache[p];
  }
  const zipCache = {};
  function getZip(p) {
    if (!zipCache[p]) zipCache[p] = fetchBytes(p).then(b => JSZip.loadAsync(b));
    zipCache[p].catch(() => delete zipCache[p]);
    return zipCache[p];
  }

  // downloads: the page frame needs the downloads capability; elsewhere (GitHub Pages) a normal link works
  let dlCap = null;
  const dlReady = (self.claude && self.claude.use) ? self.claude.use("downloads").then(d => (dlCap = d)).catch(() => null) : Promise.resolve(null);
  const inFrame = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
  async function saveBlob(name, blob) {
    if (dlCap) {
      try { await dlCap.save({ filename: name, data: blob }); return; }
      catch (e) { toast("没有保存：" + (e && e.message ? e.message : "已取消")); return; }
    }
    if (inFrame && self.claude && self.claude.use) { toast("这个查看方式不允许下载文件。请在电脑或手机浏览器里打开这个网页再试。"); return; }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }

  let CAT = null, LBY = {}, TBY = {}, PBY = {}, MODS = [];
  async function boot() {
    try { CAT = await fetchJSON("data/catalog.json"); }
    catch (e) { app.innerHTML = '<p class="warnbox"><b>课程资料没有载入</b>请刷新页面再试。（' + esc(e.message) + "）</p>"; return; }
    CAT.lessons.forEach(l => { LBY[l.id] = l; });
    CAT.tasks.forEach(t => { TBY[t.id] = t; });
    CAT.projects.forEach(p => { PBY[p.id] = p; });
    const seen = {};
    CAT.lessons.forEach(l => {
      if (!seen[l.moduleId]) { seen[l.moduleId] = { id: l.moduleId, zh: l.moduleZh, en: l.moduleEn, batch: l.batch, lessons: [] }; MODS.push(seen[l.moduleId]); }
      seen[l.moduleId].lessons.push(l);
    });
    window.addEventListener("hashchange", route);
    route();
  }

  // ---------- status ----------
  function taskStatus(t) {
    const s = peekT(t.id);
    if (!s.att.length) return "none";
    const last = s.att[s.att.length - 1];
    if (last.auto === "fail") return "fail";
    const needManual = t.hasRubric || (t.assessment && t.assessment.manual && t.assessment.manual.length) || !t.csv;
    const needEvidence = t.processEvidence && t.processEvidence.required;
    if (needManual && !s.selfOk) return "text";
    if (needEvidence && !(s.evidence || "").trim()) return "values";
    const followed = (s.hint || 0) >= 3 || (s.revealedAt && (!s.passAt || s.revealedAt < s.passAt));
    if (followed) return "followed";
    return t.isRetest ? "indep" : "full";
  }
  function lessonStats(l) {
    const ts = l.taskIds.map(id => TBY[id]).filter(Boolean);
    const st = ts.map(taskStatus);
    const passed = st.filter(x => PASSED.has(x)).length;
    const r = ts.filter(t => t.isRetest), rIndep = r.filter(t => taskStatus(t) === "indep").length;
    return { total: ts.length, passed, tried: st.filter(x => x !== "none").length, retest: r.length, rIndep,
      viewed: !!(S.lessons[l.id] && S.lessons[l.id].viewed) };
  }
  function lessonDot(l) {
    const s = lessonStats(l);
    if (s.retest && s.rIndep === s.retest && s.passed === s.total) return ["v", "独立完成"];
    if (s.total && s.passed === s.total) return ["d", "题目全部通过"];
    if (s.tried || s.viewed) return ["p", "进行中"];
    return ["", "未开始"];
  }

  // ---------- markdown ----------
  function slug(t) { return "h-" + t.trim().toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, "").replace(/\s/g, "-"); }
  function renderMd(md, el) {
    const html = DOMPurify.sanitize(marked.parse(md, { gfm: true }),
      { FORBID_TAGS: ["style", "form", "input", "button", "textarea", "select", "iframe"], FORBID_ATTR: ["style"] });
    el.innerHTML = html;
    const used = {};
    $$("h1,h2,h3,h4", el).forEach(h => { let id = slug(h.textContent); if (used[id]) id += "-" + used[id]++; else used[id] = 1; h.id = id; });
    $$("table", el).forEach(t => { const w = document.createElement("div"); w.className = "scroll"; t.replaceWith(w); w.appendChild(t); });
    $$("pre", el).forEach(p => {
      const b = document.createElement("button"); b.className = "copy ghost"; b.type = "button"; b.textContent = "复制";
      b.onclick = () => { navigator.clipboard.writeText(p.innerText.replace(/复制$/, "")).then(() => toast("已复制"), () => toast("复制没有成功，请手动选择")); };
      p.appendChild(b);
    });
    $$("a[href^='#']", el).forEach(a => {
      a.addEventListener("click", ev => {
        const id = slug(decodeURIComponent(a.getAttribute("href").slice(1)).replace(/-/g, " "));
        const target = document.getElementById(id) || document.getElementById("h-" + decodeURIComponent(a.getAttribute("href").slice(1)));
        if (target) { ev.preventDefault(); target.scrollIntoView(); }
      });
    });
    $$("a[href]", el).forEach(a => { const h = a.getAttribute("href"); if (/^https?:/i.test(h)) { a.target = "_blank"; a.rel = "noopener"; } });
    return el;
  }

  // ---------- router ----------
  function setNav(name) { $$(".nav a").forEach(a => a.classList.toggle("on", a.dataset.nav === name)); }
  function route() {
    if (!CAT) return;
    const h = decodeURIComponent(location.hash.slice(1)) || "home";
    window.scrollTo(0, 0);
    if (LBY[h]) return viewLesson(h);
    if (TBY[h]) return viewLesson(TBY[h].lessonId, h);
    if (PBY[h]) return viewProject(h);
    const v = { home: viewHome, map: viewMap, glossary: viewGlossary, projects: viewProjects, review: viewReview, progress: viewProgress, about: viewAbout }[h];
    (v || viewHome)();
  }

  // ---------- home ----------
  function totals() {
    let passed = 0, full = 0, indep = 0, tried = 0;
    CAT.tasks.forEach(t => { const s = taskStatus(t); if (s !== "none") tried++; if (PASSED.has(s)) passed++; if (s === "full" || s === "indep") full++; if (s === "indep") indep++; });
    const viewed = CAT.lessons.filter(l => S.lessons[l.id] && S.lessons[l.id].viewed).length;
    return { passed, full, indep, tried, viewed };
  }
  function viewHome() {
    setNav("home");
    const t = totals(), N = CAT.tasks.length;
    const last = S.last && LBY[S.last] ? LBY[S.last] : CAT.lessons.find(l => lessonDot(l)[0] !== "d" && lessonDot(l)[0] !== "v") || CAT.lessons[0];
    const bars = BATCH_ORDER.map(b => {
      const ts = CAT.tasks.filter(x => x.lessonId.split("-")[1] === b);
      const p = ts.filter(x => PASSED.has(taskStatus(x))).length;
      const pct = ts.length ? Math.round(p / ts.length * 100) : 0;
      return `<a class="bar" href="#map" data-b="${b}"><span>${b} · ${esc(BATCH[b])}</span><span class="t"><b style="width:${pct}%"></b></span><span class="small">${p}/${ts.length}</span></a>`;
    }).join("");
    app.innerHTML = `
      <section class="hero">
        <div class="l">
          <p class="small" style="margin:0 0 6px">DataForge Academy · V2 · 免费自学</p>
          <div class="big">${t.passed}<span style="font-size:.4em"> / ${N} 题</span></div>
          <p style="margin:.4em 0 1.2em">已通过自动检查。${t.full} 题完整通过，${t.indep} 道复测独立完成，读过 ${t.viewed} / ${CAT.lessons.length} 课。</p>
          <a class="btn primary" href="#${esc(last.id)}">${S.last ? "继续学习" : "从第一课开始"}：${esc(last.id)}</a>
          <p class="small" style="margin:14px 0 0">${esc(last.titleZh)}</p>
        </div>
        <div class="r">
          <h2 style="margin:0 0 12px;font-size:20px">七个批次</h2>
          <div class="bars">${bars}</div>
          <p class="small mute" style="margin-top:14px">进度只存在这个浏览器里。换手机或电脑时，在「进度」页导出，再到另一台导入。</p>
        </div>
      </section>
      <div class="grid">
        <div class="card"><h3>怎么学一课</h3><p class="small">读课文 → 下载练习数据 → 在网页表格里填结果，或上传 CSV → 交卷检查 → 按量规自评文字部分 → 隔天做复测。</p></div>
        <div class="card"><h3>评分规则</h3><p class="small">只比较结果，不比较公式文字。125 与 125.00 等价；空白不等于 0；编号要保留前导零。数值相符、文字待自评、完整通过分开显示。</p></div>
        <div class="card"><h3>未实测的部分</h3><p class="small">Excel、VBA、Power Query、Power BI、Power Automate 的内容都没有在真实软件里运行过，课文和题目上都标了「未实测」。<a href="#about">看清单</a></p></div>
        <div class="card"><h3>Payroll 专项</h3><p class="small">7 组业务题：Wage Type、Trial 对比、工时对账、Leave 与 Term Quote、会员费汇款、Payroll 到总账、陌生表格。<a href="#DF-P-L001">开始</a></p></div>
      </div>`;
    $$(".bar", app).forEach(a => a.addEventListener("click", () => { mapFilter.batch = a.dataset.b; }));
  }

  // ---------- course map ----------
  const mapFilter = { batch: "", q: "", focus: "" };
  function viewMap() {
    setNav("map");
    app.innerHTML = `<h1>课程地图</h1>
      <p class="mute">117 课，按建议顺序排列。任何一课都可以直接打开；先修只是建议。</p>
      <div class="row search">
        <input id="mq" type="search" placeholder="搜索课名或课号，例如 XLOOKUP、透视表、DF-B-L006" value="${esc(mapFilter.q)}" style="flex:1 1 260px">
        <select id="mb" style="width:auto"><option value="">全部批次</option>${BATCH_ORDER.map(b => `<option value="${b}" ${mapFilter.batch === b ? "selected" : ""}>${b} · ${esc(BATCH[b])}</option>`).join("")}</select>
        <select id="mf" style="width:auto"><option value="">全部题材</option><option value="hr_payroll" ${mapFilter.focus === "hr_payroll" ? "selected" : ""}>HR / Payroll</option><option value="general" ${mapFilter.focus === "general" ? "selected" : ""}>通用商业</option></select>
      </div>
      <p class="small mute"><span class="dot"></span> 未开始　<span class="dot p"></span> 进行中　<span class="dot d"></span> 题目全部通过　<span class="dot v"></span> 复测独立完成</p>
      <div id="mlist"></div>`;
    const draw = () => {
      const q = mapFilter.q.trim().toLowerCase();
      $("#mlist").innerHTML = MODS.filter(m => !mapFilter.batch || m.batch === mapFilter.batch).map(m => {
        const ls = m.lessons.filter(l => (!q || (l.id + l.titleZh + l.titleEn).toLowerCase().includes(q)) && (!mapFilter.focus || l.focusTag === mapFilter.focus || (mapFilter.focus === "hr_payroll" && l.batch === "P")));
        if (!ls.length) return "";
        return `<section class="mod"><h2>${esc(m.zh)} <span class="small mute">${esc(m.en)}</span></h2>${ls.map(l => {
          const d = lessonDot(l), s = lessonStats(l);
          return `<a class="lrow" href="#${esc(l.id)}"><span class="dot ${d[0]}" title="${d[1]}" aria-label="${d[1]}"></span>
            <span><span class="id">${esc(l.id)}${l.parentId ? " · 子课" : ""}</span><br>${esc(l.titleZh)}</span>
            <span class="tg">${l.isBlindTest ? '<span class="tag dark">盲测</span>' : ""}${l.pending.length ? '<span class="tag warn">含未实测</span>' : ""}<span class="tag">${s.passed}/${s.total} 题</span></span></a>`;
        }).join("")}</section>`;
      }).join("") || '<p class="mute">没有找到符合的课。</p>';
    };
    $("#mq").addEventListener("input", e => { mapFilter.q = e.target.value; draw(); });
    $("#mb").addEventListener("change", e => { mapFilter.batch = e.target.value; draw(); });
    $("#mf").addEventListener("change", e => { mapFilter.focus = e.target.value; draw(); });
    draw();
  }

  // ---------- lesson ----------
  async function lessonMd(l) { const b = await fetchJSON("data/lessons/" + l.batch + ".json"); return b[l.id] || ""; }
  async function viewLesson(id, focusTask) {
    setNav("map");
    const l = LBY[id];
    S.lessons[id] = Object.assign(S.lessons[id] || {}, { viewed: S.lessons[id] && S.lessons[id].viewed || Date.now() });
    S.last = id; save();
    const idx = CAT.lessons.indexOf(l), prev = CAT.lessons[idx - 1], next = CAT.lessons[idx + 1];
    app.innerHTML = `<p class="small"><a href="#map">课程</a> › ${esc(l.moduleZh)}</p>
      <h1>${esc(l.titleZh)}</h1>
      <p class="mute" style="margin-top:-6px">${esc(l.id)} · ${esc(l.titleEn)}</p>
      <div>${l.isBlindTest ? '<span class="tag dark">盲测：交卷前不显示提示</span>' : ""}<span class="tag">运行方式 ${esc(l.mode)}</span>${l.software.map(s => `<span class="tag">${esc(s)}</span>`).join("")}</div>
      ${l.pending.length ? `<div class="warnbox"><b>未实测</b>这一课有以下内容没有在真实软件里运行过：<ul>${l.pending.map(p => `<li>${esc(p)}</li>`).join("")}</ul></div>` : ""}
      <details open><summary>学习目标</summary><ul>${l.objectives.map(o => `<li>${esc(o)}</li>`).join("")}</ul>
        ${l.prerequisites.length ? `<p class="small mute">建议先学：${l.prerequisites.map(p => LBY[p] ? `<a href="#${esc(p)}">${esc(p)}</a>` : esc(p)).join("、")}</p>` : ""}</details>
      <nav class="toc" id="toc" aria-label="本课目录"></nav>
      <article class="md" id="lmd"><p class="loading">正在载入课文…</p></article>
      <section id="consoles"></section>
      <h2 id="practice">练习（${l.taskIds.length} 题）</h2>
      <div id="tdl"></div>
      <div id="tasks"></div>
      <div id="teacher"></div>
      <div class="row" style="justify-content:space-between;margin-top:30px">
        ${prev ? `<a class="btn ghost" href="#${esc(prev.id)}">← ${esc(prev.id)}</a>` : "<span></span>"}
        ${next ? `<a class="btn" href="#${esc(next.id)}">${esc(next.id)} →</a>` : ""}
      </div>`;
    const md = await lessonMd(l);
    if (location.hash.slice(1) !== id && location.hash.slice(1) !== focusTask) return;
    renderMd(md, $("#lmd"));
    $("#toc").innerHTML = $$("#lmd h2").map(h => `<a href="#" data-to="${esc(h.id)}">${esc(h.textContent.slice(0, 26))}</a>`).join("") + '<a href="#" data-to="practice">练习</a>';
    $$("#toc a").forEach(a => a.addEventListener("click", e => { e.preventDefault(); const t = document.getElementById(a.dataset.to); if (t) t.scrollIntoView(); }));
    drawLessonDownloads(l);
    drawConsoles(l);
    drawTasks(l);
    drawTeacher(l);
    if (focusTask) { const el = document.getElementById("task-" + focusTask); if (el) el.scrollIntoView(); }
  }

  function drawLessonDownloads(l) {
    const zips = [];
    l.datasetIds.forEach(d => { const ds = CAT.datasets[d]; if (ds) ds.zips.forEach(z => { if (z.startsWith("dl/ds/") && !zips.includes(z)) zips.push(z); }); });
    if (!zips.length) return;
    const box = $("#tdl");
    box.innerHTML = `<details><summary>本课练习数据（${zips.length} 个数据包）</summary><div class="small mute">点「打开」看包里的文件，可以预览 CSV、单独下载，或下载整个压缩包。</div>${zips.map(z => zipBlock(z)).join("")}</details>`;
    bindZipBlocks(box);
  }
  function zipBlock(z, only) {
    const name = z.split("/").pop();
    return `<div class="zipb" data-zip="${esc(z)}" data-only="${esc((only || []).join("|"))}">
      <div class="file"><span><b>${esc(name)}</b></span><span class="row"><button class="ghost" data-act="open">打开</button><button class="ghost" data-act="zip">下载压缩包</button></span></div>
      <div class="zl"></div></div>`;
  }
  function bindZipBlocks(root) {
    $$(".zipb", root).forEach(b => {
      if (b.dataset.bound) return; b.dataset.bound = 1;
      const z = b.dataset.zip, only = b.dataset.only ? b.dataset.only.split("|") : null;
      $("[data-act=zip]", b).onclick = async () => { try { const by = await fetchBytes(z); saveBlob(z.split("/").pop(), new Blob([by], { type: "application/zip" })); } catch (e) { toast(e.message); } };
      $("[data-act=open]", b).onclick = async () => {
        const zl = $(".zl", b); zl.innerHTML = '<p class="small mute">正在打开…</p>';
        try {
          const zip = await getZip(z);
          let names = Object.keys(zip.files).filter(n => !zip.files[n].dir).sort();
          const firstPart = n => n.split("/").slice(1).join("/");
          let main = names, rest = [];
          if (only && only.length) { main = names.filter(n => only.includes(firstPart(n)) || only.includes(n)); rest = names.filter(n => !main.includes(n)); }
          const row = n => `<div class="file"><span class="small">${esc(n)}</span><span class="row">${/\.(csv|txt|md|py|sql|bas|json|m|pq|log)$/i.test(n) ? `<button class="ghost" data-pv="${esc(n)}">预览</button>` : ""}<button class="ghost" data-dl="${esc(n)}">下载</button></span></div><div class="pv" data-for="${esc(n)}"></div>`;
          zl.innerHTML = `<div class="files">${main.map(row).join("")}</div>${rest.length ? `<details style="margin-top:8px"><summary class="small">包里其他文件（${rest.length}）</summary><div class="files">${rest.map(row).join("")}</div></details>` : ""}`;
          $$("[data-dl]", zl).forEach(btn => btn.onclick = async () => { const blob = await zip.files[btn.dataset.dl].async("blob"); saveBlob(btn.dataset.dl.split("/").pop(), blob); });
          $$("[data-pv]", zl).forEach(btn => btn.onclick = async () => {
            const target = $$(".pv", zl).find(p => p.dataset.for === btn.dataset.pv);
            if (target.innerHTML) { target.innerHTML = ""; return; }
            const txt = (await zip.files[btn.dataset.pv].async("string")).replace(/^\ufeff/, "");
            if (/\.csv$/i.test(btn.dataset.pv)) {
              const rows = DFChecker.parseCsv(txt.length > 400000 ? txt.slice(0, 400000).replace(/[^\n]*$/, "") : txt);
              target.innerHTML = `<div class="preview">${DFRunners.tableHtml(rows[0] || [], rows.slice(1), 200)}</div><p class="small mute">${txt.length > 400000 ? "文件较大，只预览开头部分。" : ""}</p>`;
            } else if (/\.md$/i.test(btn.dataset.pv)) {
              target.innerHTML = '<div class="preview md" style="padding:8px 12px"></div>'; renderMd(txt, target.firstElementChild);
            } else target.innerHTML = `<div class="preview"><pre>${esc(txt.slice(0, 60000))}</pre></div>`;
          });
        } catch (e) { zl.innerHTML = `<p class="small" style="color:var(--bad)">打不开：${esc(e.message)}</p>`; }
      };
    });
  }

  function drawConsoles(l) {
    const box = $("#consoles");
    const zips = [];
    l.datasetIds.forEach(d => { const ds = CAT.datasets[d]; if (ds) ds.zips.forEach(z => { if (!zips.includes(z) && z.startsWith("dl/ds/")) zips.push(z); }); });
    const ctx = {
      lessonId: l.id, fetchBytes, zipUrls: () => zips,
      csvTasks: () => l.taskIds.map(id => TBY[id]).filter(t => t && t.csv),
      getDraft: k => S.drafts[k], setDraft: (k, v) => { S.drafts[k] = v; save(); },
      putSubmission: (tid, csv) => { setSubmission(tid, csv); },
      exportHelperSource: () => fetch("data/df_export.py").then(r => r.text()),
      sqlSources: () => {
        const s = [];
        if (l.datasetIds.includes("DS-B-SQL") || l.sql) s.push({ label: "maple_lite.sqlite（B 批主数据库）", kind: "sqlite", url: "dl/maple_lite.sqlite" });
        zips.forEach(z => s.push({ label: "把 " + z.split("/").pop() + " 里的 CSV 载入成表", kind: "zip", url: z }));
        return s;
      }
    };
    if (l.sql) { const d = document.createElement("div"); d.className = "console"; box.appendChild(d); DFRunners.mountSql(d, ctx); }
    if (l.python) { const d = document.createElement("div"); d.className = "console"; box.appendChild(d); DFRunners.mountPy(d, ctx); }
  }

  function drawTeacher(l) {
    if (!l.teacherZip) return;
    const tried = l.taskIds.some(id => peekT(id).att.length);
    $("#teacher").innerHTML = `<details style="margin-top:18px"><summary>教师版资料（参考答案、教师版工作簿、量规）</summary>
      ${tried ? zipBlock(l.teacherZip) : '<p class="small mute">交过本课任何一题后才会打开，避免提前看到答案。</p>'}</details>`;
    bindZipBlocks($("#teacher"));
  }

  // ---------- tasks ----------
  function taskLocked(t) {
    const l = LBY[t.lessonId];
    if (t.isRetest && !S.unlock[t.id]) {
      const others = l.taskIds.filter(id => id !== t.id && !TBY[id].isRetest);
      if (!others.some(id => peekT(id).att.length)) return { why: "复测建议隔天做，换一份数据检查你是不是真的会了。先做完本课其他题，或现在直接解锁。" };
    }
    if (t.unlockAfterLesson && !S.unlock[t.id]) {
      const L = LBY[t.unlockAfterLesson];
      if (L && !L.taskIds.some(id => PASSED.has(taskStatus(TBY[id])))) return { why: `先学 ${t.unlockAfterLesson}（${L.titleZh}），通过其中一题后解锁。` };
    }
    return null;
  }
  function taskHiddenBy(t) {
    if (!t.revealAfter) return null;
    const need = t.revealAfter.filter(id => !peekT(id).att.length);
    return need.length ? need : null;
  }
  function isBlind(t) { return t.stage != null || LBY[t.lessonId].isBlindTest; }

  function drawTasks(l) {
    const box = $("#tasks");
    box.innerHTML = l.taskIds.map(id => `<section class="task" id="task-${esc(id)}"></section>`).join("");
    l.taskIds.forEach(id => drawTask(TBY[id]));
  }

  function statusTag(t) { const s = taskStatus(t); return `<span class="tag ${STATUS[s][1]}">${STATUS[s][0]}</span>`; }

  function drawTask(t) {
    const el = document.getElementById("task-" + t.id); if (!el) return;
    const s = peekT(t.id);
    const hidden = taskHiddenBy(t), lock = taskLocked(t);
    const head = `<header><h3>${esc(t.id)}${t.isRetest ? " · 复测" : ""}<br><span style="font-weight:400;font-size:15px">${esc(t.prompt)}</span></h3>
      <div>${statusTag(t)}${t.simulation ? `<span class="tag warn">${esc(t.simulation.label || "模拟")} · 实机未实测</span>` : ""}${t.tags.includes("hr_payroll") ? '<span class="tag">HR/Payroll</span>' : ""}</div></header>`;
    if (hidden) { el.innerHTML = head + `<div class="body"><p class="mute">这一题在交过 ${hidden.map(esc).join("、")} 之后才显示（盲测分阶段进行）。</p></div>`; return; }
    if (lock) {
      el.innerHTML = head + `<div class="body"><p class="mute">${esc(lock.why)}</p><div><button class="ghost" data-unlock>现在解锁</button></div></div>`;
      $("[data-unlock]", el).onclick = () => { S.unlock[t.id] = Date.now(); save(); drawTask(t); };
      return;
    }
    const cols = t.columns || [];
    const schemaRows = cols.map(c => { const sc = t.expectedSchema[c]; return `<tr><td><code>${esc(c)}</code></td><td>${esc(typeof sc === "object" ? (sc.desc_zh || sc.type) : sc)}${sc && sc.unit ? "" : ""}</td></tr>`; }).join("");
    const inputs = [];
    const byZip = {};
    t.inputs.forEach(i => { if (i.zip) (byZip[i.zip] = byZip[i.zip] || []).push(i.name); });
    const dep = t.inputs.filter(i => i.submission);
    const blind = isBlind(t), tried = s.att.length > 0;
    const hints = t.hintLevels ? [["1_business", "提示 1：业务问题"], ["2_fields", "提示 2：字段选择"], ["3_syntax", "提示 3：局部语法"]].filter(h => (t.hintLevels[h[0]] || "").trim()) : [];
    el.innerHTML = head + `<div class="body">
      ${t.lessonRefs ? `<p class="small">完整题目在课文：${t.lessonRefs.map(r => `<a href="#" data-sec="${esc(slug((r.subHeading || r.heading)))}">${esc(r.subHeading || r.heading)}</a>`).join("、")}</p>` : `<p class="small mute">完整说明见上面课文里的 ${esc(t.id)}。</p>`}
      ${t.inputPolicy ? `<p class="small">${esc(t.inputPolicy)}</p>` : ""}
      ${Object.keys(byZip).length ? `<details><summary>输入文件</summary>${Object.keys(byZip).map(z => zipBlock(z, byZip[z])).join("")}</details>` : ""}
      ${dep.length ? dep.map(d => { const sub = peekT(d.submission).sub; return `<details><summary>引用你自己在 ${esc(d.submission)} 的提交</summary>${sub ? `<div class="preview">${DFRunners.tableHtml(...csvTable(sub))}</div>` : `<p class="small mute">你还没有提交 ${esc(d.submission)}，先完成那一题。</p>`}</details>`; }).join("") : ""}
      ${cols.length ? `<details><summary>交付格式（${cols.length} 列${t.rows ? "，" + t.rows + " 行" : ""}）</summary><div class="scroll"><table><tbody>${schemaRows}</tbody></table></div>${t.tolerance ? `<p class="small mute">比对规则：${esc(t.tolerance)}</p>` : ""}</details>` : ""}
      ${t.processEvidence ? `<p class="small"><b>过程证据：</b>${esc((t.processEvidence.accepts || []).join("；"))}。${esc(t.processEvidence.hardcodedPolicy || "")}</p>` : ""}
      <div class="sub"></div>
      <div class="hints">${hints.length ? (blind && !tried ? '<p class="small mute">盲测：交卷后才显示提示与讲评。</p>' : `<div class="row">${hints.map((h, i) => `<button class="ghost" data-hint="${i + 1}">${h[1]}</button>`).join("")}</div><div class="hintout"></div>`) : ""}</div>
      <div class="result"></div>
      <div class="after"></div>
      <div class="row"><button class="ghost" data-reset>重置这一题</button></div>
    </div>`;
    $$("[data-sec]", el).forEach(a => a.addEventListener("click", e => { e.preventDefault(); const target = document.getElementById(a.dataset.sec); if (target) target.scrollIntoView(); }));
    bindZipBlocks(el);
    // hints
    $$("[data-hint]", el).forEach(b => b.onclick = () => {
      const n = +b.dataset.hint, st = T(t.id);
      if (n === 3 && (st.hint || 0) < 3 && !confirm2(b, "看第 3 级提示后，这题最高记「跟做完成」。再点一次确认。")) return;
      st.hint = Math.max(st.hint || 0, n); save();
      showHints(t, el);
    });
    if (s.hint) showHints(t, el);
    $("[data-reset]", el).onclick = () => {
      if (!confirm2($("[data-reset]", el), "会清除这一题的提交、草稿和记录。再点一次确认。")) return;
      delete S.tasks[t.id]; delete S.unlock[t.id]; save(); drawTask(t); toast("已重置 " + t.id);
    };
    drawSubmission(t, el);
    if (s.lastResult) showResult(t, el, s.lastResult);
    if (tried) drawAfter(t, el);
  }
  // two-step confirm on the same button (no browser dialogs inside the frame)
  function confirm2(btn, msg) {
    if (btn.dataset.armed) { delete btn.dataset.armed; return true; }
    btn.dataset.armed = 1; toast(msg); setTimeout(() => { delete btn.dataset.armed; }, 5000); return false;
  }
  function showHints(t, el) {
    const n = peekT(t.id).hint || 0, out = $(".hintout", el); if (!out) return;
    const keys = ["1_business", "2_fields", "3_syntax"];
    out.innerHTML = keys.slice(0, n).filter(k => (t.hintLevels[k] || "").trim()).map((k, i) => `<p class="small"><b>提示 ${i + 1}</b>：${esc(t.hintLevels[k])}</p>`).join("");
  }
  function csvTable(txt) { const r = DFChecker.parseCsv(String(txt).replace(/^\ufeff/, "")); return [r[0] || [], r.slice(1)]; }
  function cell(v) { v = v == null ? "" : String(v); return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }

  function setSubmission(tid, csv) {
    const st = T(tid); st.draft = Object.assign(st.draft || {}, { mode: "paste", text: csv }); save();
    const t = TBY[tid], el = document.getElementById("task-" + tid);
    if (el && t) { drawSubmission(t, el); el.scrollIntoView(); toast("结果已放进 " + tid + " 的提交框"); }
  }

  function drawSubmission(t, el) {
    const box = $(".sub", el), st = peekT(t.id), d = st.draft || {};
    if (!t.csv) {
      box.innerHTML = `<label for="tx-${esc(t.id)}">你的答案（文字）</label><textarea id="tx-${esc(t.id)}" placeholder="按课文要求写下你的答案、步骤或英文回复。只存在这个浏览器里，不会发送给任何人。">${esc(d.text || "")}</textarea>
        <div class="row"><button class="primary" data-go>提交并查看量规</button></div>`;
      const ta = $("textarea", box);
      ta.addEventListener("input", () => { T(t.id).draft = { mode: "text", text: ta.value }; save(); });
      $("[data-go]", box).onclick = () => submitText(t, el, ta.value);
      return;
    }
    const cols = t.columns || [], n = Math.max(1, d.grid ? d.grid.length : (t.rows || 3));
    const mode = d.mode || "grid";
    const grid = d.grid || Array.from({ length: n }, () => cols.map(() => ""));
    box.innerHTML = `<div class="tabs" role="tablist">
        <button data-m="grid" class="${mode === "grid" ? "on" : ""}">表格填写</button>
        <button data-m="paste" class="${mode === "paste" ? "on" : ""}">粘贴 CSV</button>
        <button data-m="file" class="${mode === "file" ? "on" : ""}">上传文件</button></div>
      <div class="pane"></div>
      <label for="ev-${esc(t.id)}">过程证据（公式、步骤、查询或代码，或一段自述）${t.processEvidence && t.processEvidence.required ? "：必填，才能记「完整通过」" : "：可选"}</label>
      <textarea id="ev-${esc(t.id)}" style="min-height:70px" placeholder="例如：=SUMIFS(Lines!F:F, Lines!B:B, A2, Lines!D:D, &quot;OT&quot;) ；或 SQL / Python 代码">${esc(st.evidence || "")}</textarea>
      <div class="row"><button class="primary" data-go>交卷检查</button><span class="small mute">交卷时才下载参考答案来比对。</span></div>`;
    $("#ev-" + CSS.escape(t.id), box).addEventListener("input", e => { T(t.id).evidence = e.target.value; save(); });
    $$("[data-m]", box).forEach(b => b.onclick = () => { T(t.id).draft = Object.assign(T(t.id).draft || {}, { mode: b.dataset.m }); save(); drawSubmission(t, el); });
    const pane = $(".pane", box);
    if (mode === "grid") {
      pane.innerHTML = `<div class="gridin"><table><thead><tr><th>#</th>${cols.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${grid.map((r, i) => `<tr><th>${i + 1}</th>${cols.map((c, j) => `<td><input aria-label="${esc(c)} 第 ${i + 1} 行" data-r="${i}" data-c="${j}" value="${esc(r[j] || "")}"></td>`).join("")}</tr>`).join("")}</tbody></table></div>
        <div class="row" style="margin-top:6px"><button class="ghost" data-add>加一行</button><button class="ghost" data-del>删最后一行</button><button class="ghost" data-clear>清空</button>${t.rows ? `<span class="small mute">应交 ${t.rows} 行</span>` : ""}</div>`;
      const read = () => $$("tbody tr", pane).map(tr => $$("input", tr).map(i => i.value));
      pane.addEventListener("input", () => { T(t.id).draft = { mode: "grid", grid: read() }; save(); });
      $("[data-add]", pane).onclick = () => { const g = read(); g.push(cols.map(() => "")); T(t.id).draft = { mode: "grid", grid: g }; save(); drawSubmission(t, el); };
      $("[data-del]", pane).onclick = () => { const g = read(); if (g.length > 1) g.pop(); T(t.id).draft = { mode: "grid", grid: g }; save(); drawSubmission(t, el); };
      $("[data-clear]", pane).onclick = () => { T(t.id).draft = { mode: "grid", grid: Array.from({ length: t.rows || 3 }, () => cols.map(() => "")) }; save(); drawSubmission(t, el); };
    } else if (mode === "paste") {
      pane.innerHTML = `<textarea aria-label="粘贴 CSV" placeholder="${esc(cols.join(","))}&#10;…">${esc(d.text || "")}</textarea>
        <div class="row"><button class="ghost" data-tpl>放入表头</button></div>`;
      const ta = $("textarea", pane);
      ta.addEventListener("input", () => { T(t.id).draft = Object.assign(T(t.id).draft || {}, { mode: "paste", text: ta.value }); save(); });
      $("[data-tpl]", pane).onclick = () => { if (!ta.value.trim()) { ta.value = cols.map(cell).join(",") + "\n"; ta.dispatchEvent(new Event("input")); } };
    } else {
      pane.innerHTML = `<input type="file" accept=".csv,text/csv" aria-label="选择 CSV 文件"><p class="small mute">请用「CSV UTF-8」格式保存。文件只在你的浏览器里读取。</p>`;
    }
    $("[data-go]", box).onclick = async () => {
      let learner;
      if (mode === "grid") {
        const g = (T(t.id).draft || {}).grid || grid;
        learner = [cols].concat(g).map(r => r.map(cell).join(",")).join("\r\n") + "\r\n";
      } else if (mode === "paste") learner = ((T(t.id).draft || {}).text || "");
      else {
        const f = $("input[type=file]", pane).files[0];
        if (!f) { toast("先选择一个 CSV 文件"); return; }
        learner = new Uint8Array(await f.arrayBuffer());
      }
      submitCsv(t, el, learner);
    };
  }

  async function submitCsv(t, el, learner) {
    const btn = $("[data-go]", el); btn.disabled = true; btn.textContent = "检查中…";
    try {
      const a = await fetchJSON("ans/" + t.lessonId + ".json").then(b => b[t.id]);
      const full = Object.assign({}, t, { checks: a.checks, valueDiagnostics: a.valueDiagnostics });
      const res = DFChecker.run(full, a.expected, learner), sum = DFChecker.summarize(res);
      const st = T(t.id), now = Date.now();
      const text = typeof learner === "string" ? learner : new TextDecoder().decode(learner);
      st.sub = text;
      const fails = [];
      res.forEach(r => {
        if (r.status !== "fail") return;
        if (Array.isArray(r.detail) && r.detail.length && typeof r.detail[0] === "object") r.detail.forEach(d => fails.push({ row: d.file_row, col: d.column, why: d.why }));
        else fails.push({ col: r.check, why: typeof r.detail === "string" ? r.detail : JSON.stringify(r.detail).slice(0, 200) });
      });
      st.att.push({ ts: now, auto: sum.auto, label: sum.label, nf: fails.length });
      if (st.att.length > 30) st.att = st.att.slice(-30);
      if (sum.auto !== "fail" && !st.passAt) st.passAt = now;
      st.lastResult = { res, sum, ts: now };
      if (sum.auto === "fail") { S.log.unshift({ ts: now, task: t.id, items: fails.slice(0, 8), note: "" }); S.log = S.log.slice(0, 200); }
      save();
      drawTask(t);
      const box = document.getElementById("task-" + t.id); if (box) $(".result", box).scrollIntoView({ block: "nearest" });
      refreshTeacher(t);
    } catch (e) {
      toast("检查没有完成：" + e.message);
      btn.disabled = false; btn.textContent = "交卷检查";
    }
  }
  function refreshTeacher(t) { const l = LBY[t.lessonId]; if ($("#teacher")) drawTeacher(l); }

  async function submitText(t, el, text) {
    if (!text.trim()) { toast("先写下你的答案"); return; }
    const st = T(t.id); st.sub = text; st.att.push({ ts: Date.now(), auto: "none", label: "待自评" });
    if (!st.passAt) st.passAt = Date.now();
    st.lastResult = null; save(); drawTask(t); refreshTeacher(t);
  }

  const CHECK_ZH = { structure: "文件结构", columns: "列名", row_count: "行数", keys: "键（每行是谁）", values: "数值", text_values: "文字值",
    text_values_case_sensitive: "文字值（区分大小写）", order: "排序", row_order_exact: "行的顺序", blank_means: "空白规则", rubric: "量规（自评）",
    manual_columns_present: "文字列已填写", manual_columns: "文字列（自评）", internal: "评分器" };
  function showResult(t, el, R) {
    const box = $(".result", el); if (!box) return;
    const cls = R.sum.auto === "fail" ? "fail" : "pass";
    const detail = r => {
      if (!r.detail || (Array.isArray(r.detail) && !r.detail.length)) return "";
      if (typeof r.detail === "string") return `<div class="small">${esc(r.detail)}</div>`;
      if (Array.isArray(r.detail)) return `<ul class="small">${r.detail.map(d => typeof d === "string" ? `<li>${esc(d)}</li>` :
        `<li>文件第 ${esc(d.file_row)} 行（${esc(d.key.join(" + "))}）「${esc(d.column)}」：你填「${esc(d.got)}」。${esc(d.why)}${d.diagnosis ? d.diagnosis.map(x => `<span class="diag">${esc(x)}</span>`).join("") : ""}</li>`).join("")}</ul>`;
      const o = r.detail, parts = [];
      if (o.duplicate_keys && o.duplicate_keys.length) parts.push("重复：" + o.duplicate_keys.join("；"));
      if (o.unexpected_keys && o.unexpected_keys.length) parts.push("多出来的：" + o.unexpected_keys.join("；"));
      if (o.missing_keys && o.missing_keys.length) parts.push("缺少的：" + o.missing_keys.join("；"));
      return `<ul class="small">${parts.map(p => `<li>${esc(p)}</li>`).join("")}</ul>`;
    };
    box.innerHTML = `<div class="res ${cls}"><h4>${esc(R.sum.label)}</h4>
      <p class="small mute">${new Date(R.ts).toLocaleString()}</p>
      ${R.res.map(r => `<div class="chk"><span class="s ${r.status}">${r.status === "pass" ? "通过" : r.status === "fail" ? "不符" : "自评"}</span><div><b>${esc(CHECK_ZH[r.check] || r.check)}</b>${detail(r)}${r.hint ? `<div class="small mute">提示：${esc(r.hint)}</div>` : ""}</div></div>`).join("")}
      ${R.sum.auto === "fail" ? `<p class="small" style="margin-top:8px">诊断只在你的值正好是一个常见错误时出现；其他情况只告诉你哪一行哪一列不对。</p>` : ""}
    </div>`;
  }

  async function drawAfter(t, el) {
    const box = $(".after", el); if (!box) return;
    let a;
    try { a = await fetchJSON("ans/" + t.lessonId + ".json").then(b => b[t.id]); } catch (e) { box.innerHTML = `<p class="small">讲评没有载入：${esc(e.message)}</p>`; return; }
    const st = peekT(t.id), status = taskStatus(t);
    const needManual = t.hasRubric || (t.assessment && t.assessment.manual && t.assessment.manual.length) || !t.csv;
    box.innerHTML = `<details ${status === "text" ? "open" : ""}><summary>讲评、量规与参考答案</summary>
      ${needManual ? `<div class="row" style="margin:6px 0 10px"><label style="display:flex;gap:8px;align-items:center;font-weight:600"><input type="checkbox" data-self style="width:22px;height:22px" ${st.selfOk ? "checked" : ""}> 我已按量规自评，文字部分合格</label></div>` : ""}
      ${a.commonErrors && a.commonErrors.length ? `<p><b>常见错误</b></p><ul class="small">${a.commonErrors.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}
      ${a.rubric ? `<p><b>量规</b>${a.rubricAnchor ? `<span class="small mute">（看 ${esc(a.rubricAnchor.toUpperCase())} 部分）</span>` : ""}</p><div class="md small rub"></div>` : ""}
      ${a.model ? `<p><b>参考与量规</b></p><div class="md small model"></div>` : ""}
      ${a.expected ? `<div class="row"><button class="ghost" data-reveal>${st.revealedAt ? "参考答案" : "显示参考答案"}</button><span class="small mute">先看答案再答对，这题记「跟做完成」。</span></div><div class="revealed"></div>` : ""}
      ${a.refSql ? `<details style="margin-top:8px"><summary>参考 SQL</summary><pre><code>${esc(a.refSql)}</code></pre></details>` : ""}
    </details>`;
    if (a.rubric) renderMd(a.rubric, $(".rub", box));
    if (a.model) renderMd(a.model, $(".model", box));
    const self = $("[data-self]", box);
    if (self) self.onchange = () => { T(t.id).selfOk = self.checked; save(); drawTask(t); };
    const rv = $("[data-reveal]", box);
    const show = () => { $(".revealed", box).innerHTML = `<div class="preview">${DFRunners.tableHtml(...csvTable(a.expected), 500)}</div>`; };
    if (rv) rv.onclick = () => {
      const s2 = T(t.id);
      if (!s2.revealedAt) { if (!confirm2(rv, "看过参考答案后再交，这题最高记「跟做完成」。再点一次显示。")) return; s2.revealedAt = Date.now(); save(); }
      show();
    };
  }

  // ---------- glossary ----------
  let GL = null;
  async function viewGlossary() {
    setNav("glossary");
    app.innerHTML = `<h1>双语词典</h1><p class="mute">${CAT.glossaryCount} 个词条：中英文名称、别名、定义、例子与容易混淆的地方。</p>
      <div class="search row"><input id="gq" type="search" placeholder="搜索中文或英文，例如 主键、XLOOKUP、accrual" style="flex:1 1 260px"><select id="gc" style="width:auto"><option value="">全部类别</option></select></div>
      <p class="small mute" id="gn"></p><div id="gl"><p class="loading">正在载入词典…</p></div>`;
    GL = GL || await fetchJSON("data/glossary.json");
    const cats = [...new Set(GL.map(g => g.category))].sort();
    $("#gc").innerHTML += cats.map(c => `<option>${esc(c)}</option>`).join("");
    const norm = s => (s || "").toLowerCase();
    GL.forEach(g => { g._s = norm([g.termEn, g.termZh, (g.aliasesEn || []).join(" "), (g.aliasesZh || []).join(" "), g.definitionZh, g.definitionEn].join(" ")); });
    const draw = () => {
      const q = norm($("#gq").value.trim()), c = $("#gc").value;
      let hits = GL.filter(g => (!c || g.category === c) && (!q || g._s.includes(q)));
      if (q) hits.sort((a, b) => (norm(b.termEn + b.termZh).includes(q)) - (norm(a.termEn + a.termZh).includes(q)));
      $("#gn").textContent = `找到 ${hits.length} 个`;
      $("#gl").innerHTML = hits.slice(0, 150).map(g => `<div class="term"><h3>${esc(g.termZh)} <span class="mute" style="font-weight:500">${esc(g.termEn)}</span></h3>
        <div>${esc(g.definitionZh)}</div><div class="small mute">${esc(g.definitionEn)}</div>
        ${g.example ? `<div class="small">例子：${esc(g.example)}</div>` : ""}
        ${g.confusion ? `<div class="small">别混淆：${esc(g.confusion)}</div>` : ""}
        ${g.simulationNote ? `<div class="small"><span class="tag warn">${esc(g.simulationNote)}</span></div>` : ""}
        <div class="small">${(g.aliasesEn || []).concat(g.aliasesZh || []).map(x => `<span class="tag">${esc(x)}</span>`).join("")}<span class="tag">${esc(g.category)}</span>
        ${(g.lessonRefs || []).filter(r => LBY[r]).slice(0, 6).map(r => `<a class="tag" href="#${esc(r)}">${esc(r)}</a>`).join("")}</div></div>`).join("") + (hits.length > 150 ? '<p class="small mute">只显示前 150 个，请再缩小搜索。</p>' : "");
    };
    $("#gq").addEventListener("input", draw); $("#gc").addEventListener("change", draw); draw();
  }

  // ---------- projects ----------
  const PSTAT = { "": ["未开始", ""], doing: ["进行中", "mint"], done: ["完整通过（自评）", "ok"], variant: ["隐藏变体也通过", "ok"] };
  function viewProjects() {
    setNav("projects");
    app.innerHTML = `<h1>作品集项目</h1><p class="mute">30 个项目，每个都给一封英文来信和原始数据，不给步骤。毕业条件：至少 6 个项目完整通过，其中至少 2 个 HR / Payroll，并包括 PRJ-30（陌生文件结构），且隐藏变体也通过。</p>
      <div class="grid">${CAT.projects.map(p => { const s = (S.projects[p.id] || {}).status || ""; return `<a class="card" href="#${esc(p.id)}" style="text-decoration:none"><span class="small mute">${esc(p.id)} · ${p.track === "hr_payroll" ? "HR / Payroll" : "通用商业"}</span><h3>${esc(p.titleZh)}</h3><p class="small mute" style="margin:0 0 6px">${esc(p.titleEn)}</p>
        <span class="tag ${PSTAT[s][1]}">${PSTAT[s][0]}</span>${p.unfamiliarStructure ? '<span class="tag dark">陌生结构</span>' : ""}${p.skills.slice(0, 3).map(k => `<span class="tag">${esc(k)}</span>`).join("")}</a>`; }).join("")}</div>`;
  }
  async function viewProject(id) {
    setNav("projects");
    const p = PBY[id], st = S.projects[id] = S.projects[id] || { status: "", checks: {} };
    app.innerHTML = `<p class="small"><a href="#projects">项目</a> › ${esc(id)}</p><h1>${esc(p.titleZh)}</h1><p class="mute">${esc(p.titleEn)}</p>
      <div><span class="tag">建议工具：${esc(p.tools.join("、"))}</span><span class="tag">埋了 ${esc(p.plantedIssues)} 个数据问题</span>${p.tools.some(x => /Excel|Power/.test(x)) ? '<span class="tag warn">Excel / Power Query 路线未实测</span>' : ""}</div>
      <h2>主管来信 <span class="small mute">brief_en.md</span></h2><div class="md brief"><p class="loading">载入中…</p></div>
      <article class="md pmd"></article>
      <h2>数据</h2>${zipBlock(p.zip)}
      <h2>完成后</h2>
      <div class="card"><p class="small">先按第 5 节的评分标准自评，再查看参考报告、英文回复范例和参考答案文件。</p>
        <div class="row"><select id="pst" style="width:auto">${Object.keys(PSTAT).map(k => `<option value="${k}" ${st.status === k ? "selected" : ""}>${PSTAT[k][0]}</option>`).join("")}</select>
        <button class="ghost" id="pref">查看参考报告与答案</button></div>
        <label for="pnote" style="display:block;margin-top:10px">我的笔记（结论、口径、复核记录）</label><textarea id="pnote">${esc(st.notes || "")}</textarea>
        <div id="prefbox"></div>
        ${p.variantZip ? `<h3>隐藏变体</h3><p class="small mute">同结构、不同数据与问题位置。完成主项目后再打开，用来确认你能独立再做一次。</p><div id="pvar"></div>` : ""}
      </div>`;
    const texts = await fetchJSON("data/projects.json");
    renderMd(texts[id].brief || "", $(".brief", app));
    renderMd(texts[id].md.replace(/^# .*\n(\*\*.*\*\*\n)?/, ""), $(".pmd", app));
    bindZipBlocks(app);
    $("#pst").onchange = e => { st.status = e.target.value; save(); drawVariant(); };
    $("#pnote").addEventListener("input", e => { st.notes = e.target.value; save(); });
    $("#pref").onclick = async () => {
      const b = $("#pref");
      if (!st.refOpened && !confirm2(b, "参考报告包含全部答案。确定已经做完？再点一次打开。")) return;
      st.refOpened = Date.now(); save();
      const r = await fetchJSON("ref/" + id + ".json");
      $("#prefbox").innerHTML = `${r.referenceReport ? '<h3>参考报告</h3><div class="md rr"></div>' : ""}${r.modelReply ? '<h3>英文回复范例</h3><div class="md mr"></div>' : ""}${r.rubric ? '<h3>教师评分细则</h3><div class="md ru"></div>' : ""}<h3>参考答案文件</h3>${zipBlock(r.zip)}`;
      if (r.referenceReport) renderMd(r.referenceReport, $(".rr", app));
      if (r.modelReply) renderMd(r.modelReply, $(".mr", app));
      if (r.rubric) renderMd(r.rubric, $(".ru", app));
      bindZipBlocks($("#prefbox"));
    };
    if (st.refOpened) $("#pref").click();
    function drawVariant() {
      const v = $("#pvar"); if (!v) return;
      v.innerHTML = st.status === "done" || st.status === "variant" || st.variantOpen ? zipBlock(p.variantZip) : '<button class="ghost" id="vopen">现在打开隐藏变体</button>';
      bindZipBlocks(v);
      const o = $("#vopen"); if (o) o.onclick = () => { st.variantOpen = 1; save(); drawVariant(); };
    }
    drawVariant();
  }

  // ---------- review ----------
  function viewReview() {
    setNav("review");
    const failing = CAT.tasks.filter(t => taskStatus(t) === "fail");
    const pendingText = CAT.tasks.filter(t => taskStatus(t) === "text");
    const retests = CAT.tasks.filter(t => t.isRetest && !PASSED.has(taskStatus(t)) && LBY[t.lessonId].taskIds.some(id => id !== t.id && PASSED.has(taskStatus(TBY[id]))));
    const link = t => `<a href="#${esc(t.id)}">${esc(t.id)}</a>`;
    app.innerHTML = `<h1>复习</h1>
      <div class="kpis"><div class="kpi"><b>${failing.length}</b>还没通过</div><div class="kpi"><b>${pendingText.length}</b>文字待自评</div><div class="kpi"><b>${retests.length}</b>该做的复测</div></div>
      <h2>该做的复测</h2><p class="small mute">本课已有题目通过，但复测还没通过。建议隔一天再做。</p>
      <p>${retests.map(link).join("、") || '<span class="mute">暂时没有</span>'}</p>
      <h2>还没通过</h2><p>${failing.map(link).join("、") || '<span class="mute">暂时没有</span>'}</p>
      <h2>文字待自评</h2><p>${pendingText.map(link).join("、") || '<span class="mute">暂时没有</span>'}</p>
      <h2>错因记录</h2><p class="small mute">每次没通过都会记下哪一列不对。写一句你自己认为的原因，复习时最有用。</p>
      <div id="log">${S.log.slice(0, 60).map((x, i) => `<div class="card" style="margin:8px 0"><div class="small mute">${new Date(x.ts).toLocaleString()} · <a href="#${esc(x.task)}">${esc(x.task)}</a></div>
        <ul class="small">${x.items.map(it => `<li>${it.row ? "第 " + esc(it.row) + " 行 " : ""}${esc(it.col)}：${esc(it.why)}</li>`).join("")}</ul>
        <input data-i="${i}" placeholder="我错在哪：" value="${esc(x.note || "")}" aria-label="我错在哪"></div>`).join("") || '<p class="mute">还没有记录。</p>'}</div>`;
    $$("#log input").forEach(inp => inp.addEventListener("input", () => { S.log[+inp.dataset.i].note = inp.value; save(); }));
  }

  // ---------- progress ----------
  function viewProgress() {
    setNav("progress");
    const t = totals(), g = CAT.graduation;
    const retests = CAT.tasks.filter(x => x.isRetest && x.id.endsWith("-R01"));
    const rIndep = retests.filter(x => taskStatus(x) === "indep").length;
    const blind = g.graduation.blindTests.map(id => { const l = LBY[id]; const s = l ? lessonStats(l) : { passed: 0, total: 0 }; return `<li><a href="#${esc(id)}">${esc(id)}</a> ${esc(l ? l.titleZh : "")}：${s.passed}/${s.total} 题通过</li>`; }).join("");
    const pd = CAT.projects.filter(p => ["done", "variant"].includes((S.projects[p.id] || {}).status));
    const pv = CAT.projects.filter(p => (S.projects[p.id] || {}).status === "variant");
    app.innerHTML = `<h1>进度与毕业条件</h1>
      <div class="kpis"><div class="kpi"><b>${t.viewed}</b>课读过</div><div class="kpi"><b>${t.passed}</b>题通过自动检查</div><div class="kpi"><b>${t.full}</b>题完整通过</div><div class="kpi"><b>${rIndep}/${retests.length}</b>R01 复测独立完成</div><div class="kpi"><b>${pd.length}</b>个项目完整通过</div></div>
      <h2>毕业条件</h2><p class="small mute">${esc(g.principle)}</p>
      <ul><li>课程：${esc(g.graduation.lessons)} — 现在 ${rIndep}/${retests.length}</li>
        <li>盲测：${esc(g.graduation.blindRule)}<ul>${blind}</ul></li>
        <li>项目：${esc(g.graduation.projects)} — 现在完整通过 ${pd.length} 个（HR/Payroll ${pd.filter(p => p.track === "hr_payroll").length} 个，PRJ-30 ${pd.some(p => p.id === "PRJ-30") ? "已完成" : "未完成"}），隐藏变体通过 ${pv.length} 个</li>
        <li>桌面软件：${esc(g.graduation.desktopEvidence)}</li></ul>
      <h2>完成等级的意思</h2><div class="scroll"><table><tbody>${Object.values(g.completionLevels).map(c => `<tr><td><b>${esc(c.zh)}</b></td><td>${esc(c.rule)}</td></tr>`).join("")}</tbody></table></div>
      <p class="small mute">${esc(g.hintPolicy)}</p>
      <h2>导出与导入</h2>
      <p class="small">进度只存在这个浏览器里${storageOk ? "" : "（<b>这个浏览器现在不能保存</b>，关掉页面前请先导出）"}。换设备时：在这台导出，到另一台导入。</p>
      <div class="row"><button class="primary" id="exp">下载进度文件</button><button class="ghost" id="cpy">复制进度文字</button></div>
      <label for="imp" style="display:block;margin-top:14px">导入：选进度文件，或把复制的文字贴进下面</label>
      <input type="file" id="impf" accept=".json,application/json"><textarea id="imp" style="margin-top:8px" placeholder='{"v":1,...}'></textarea>
      <div class="row"><button class="ghost" id="impb">导入（会替换这台的进度）</button><button class="ghost" id="wipe">清除全部进度</button></div>`;
    const dump = () => JSON.stringify(S);
    $("#exp").onclick = () => saveBlob("dataforge-progress-" + new Date().toISOString().slice(0, 10) + ".json", new Blob([dump()], { type: "application/json" }));
    $("#cpy").onclick = () => navigator.clipboard.writeText(dump()).then(() => toast("已复制，可以贴到另一台设备的导入框"), () => { $("#imp").value = dump(); toast("不能自动复制，已放进下面的文字框，请手动复制"); });
    $("#impf").onchange = async e => { const f = e.target.files[0]; if (f) $("#imp").value = await f.text(); };
    $("#impb").onclick = () => {
      const b = $("#impb");
      let d; try { d = JSON.parse($("#imp").value); } catch (e) { toast("内容不是有效的进度文件"); return; }
      if (!d || typeof d !== "object" || !d.tasks) { toast("内容不是 DataForge 进度文件"); return; }
      if (!confirm2(b, "导入会替换这台设备上的进度。再点一次确认。")) return;
      S = Object.assign({ v: 1, lessons: {}, tasks: {}, projects: {}, unlock: {}, drafts: {}, log: [], last: null }, d); save(); toast("已导入"); viewProgress();
    };
    $("#wipe").onclick = () => { if (!confirm2($("#wipe"), "会清除这台设备上的全部进度。建议先导出。再点一次确认。")) return; S = { v: 1, lessons: {}, tasks: {}, projects: {}, unlock: {}, drafts: {}, log: [], last: null }; save(); toast("已清除"); viewProgress(); };
  }

  // ---------- about ----------
  function viewAbout() {
    setNav("about");
    app.innerHTML = `<h1>说明</h1>
      <div class="card"><h3>这个网站是什么</h3><p class="small">DataForge Academy V2 研究包做成的自学网站：117 课、510 题、782 个词条、30 个项目。全部数据虚构，所有工资、假期、会员费、科目表规则都是教学模拟规则，不是任何法律或公司制度。网站没有账号、不收集任何资料，进度只存在你的浏览器里。</p></div>
      <div class="card" style="margin-top:12px"><h3>评分怎么做</h3><p class="small">网页评分器是参考评分器 tools/check_answer.py 的 JavaScript 版本，用研究包的 475 份参考答案和 15 个回归例子比对过，结果与参考评分器一致。交卷时才下载那一课的参考答案；这是静态网站，懂技术的人仍能直接查看答案文件，所以它只防止「不小心先看到」，不是考试防作弊。</p></div>
      <div class="card" style="margin-top:12px"><h3>网站没有做的部分</h3><p class="small">研究包交接文件里的这些交互组件还没有做：公式分段高亮、参数对应原表区域、拖拽引用预测、透视表拖字段、VBA 逐行变量追踪器、数字溯源自动核对、面试追问生成。相关题目照常可以交结果检查；对应的模拟表格和模板在各课数据包里。</p></div>
      <div class="card" style="margin-top:12px"><h3>参考实现代码</h3><p class="small">研究包里用来生成答案的 Python、SQL 参考代码（B 批 SQL、统计、pandas、D/E/F 批练习的参考实现、D-L005 修好的 bug 文件）。里面就是答案，建议做完题再看。</p>${zipBlock("dl/ref-code.zip")}</div>
      <h2>未实测清单</h2><div class="md pend"></div>
      <details style="margin-top:18px"><summary>V2 更新记录</summary><div class="md chg"></div></details>`;
    renderMd(CAT.pendingMd, $(".pend", app));
    renderMd(CAT.changelogMd, $(".chg", app));
    bindZipBlocks(app);
  }

  boot();
}
