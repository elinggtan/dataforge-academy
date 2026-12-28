/* Home, course list, find-a-way, glossary, projects, review, favourites. */
(function () {
"use strict";
const D = window.DF, { $, $$, esc } = D, V = D.views, TOP = DFTopics, app = () => $("#app");
const where = id => { // the step a learner stopped at, in words
  if (/^cafe-[1-8]$/.test(id)) return { href: "#" + id, name: "咖啡店第 " + id.slice(5) + " 关", step: D.cafeNames[+id.slice(5) - 1] };
  if (D.P[id]) return { href: "#" + id, name: D.P[id].titleEn, step: "项目" };
  const l = D.L[id]; if (!l) return null; const b = D.labOf(id), i = b.s.i || 0;
  return { href: "#" + id, name: D.lname(l, true), step: b.lab && !b.s.done ? `停在第 ${Math.min(i, b.n - 1) + 1} 步，共 ${b.n} 步` : l.n.length ? `小练习做完了，还有 ${l.n.length - D.lessonState(l).p} 道题` : "小练习做完了" };
};
const nextIn = () => { const k = D.R[D.S.prefs.track] ? D.S.prefs.track : "base", a = D.rNext(k); return D.L[a] || null; };
const started = () => { const S = D.S; return !!(S.last || Object.keys(S.labs).length || Object.keys(S.tasks).length || Object.keys(S.cafe).length); };
// practice kept under a lesson: the lesson itself, its warm-up, and the steps (":st") that belong to it
D.labBase = id => { const l = D.L[id]; return l && l.prep || id; };
D.where = where; D.dueList = () => { const S = D.S, day = 20 * 3600e3, out = []; for (const id in S.labs) { const x = S.labs[id]; if (D.L[id] && !D.L[id].blind && x.done && Date.now() - Math.max(x.done, x.redo || 0) > day && (x.times || 0) < 3) out.push(id); } return out; };

const line = (href, a, b, c) => `<a class="mi" href="${href}"><span class="mt"><b>${a}</b><small>${b}</small></span><i class="dots0"></i><span class="mp">${c}</span></a>`;
V.home = () => {
  const S = D.S, back = started(), w = back && S.last && where(S.last), nx = nextIn(), due = D.dueList().length, old = D.X.old(), showOld = old && !D.X.oldSeen();
  const main = back ? [w ? line(w.href, "接着上一次", `${esc(w.name)} · ${esc(w.step)}`, "继续") : "", nx && (!w || w.href !== "#" + nx.id) ? line("#" + nx.id, "学一课新的", D.lname(nx), "10 分钟") : "", due ? line("#review", "温习学过的", "昨天或更早做完的小练习", due + " 个") : line("#cafe-1", "再去咖啡店走走", "八个小关，随时可以重来", "5 分钟")]
    : [line("#cafe-1", "第一步：花 5 分钟试试", "三杯饮料，两张单。收银机要印几张收据？", "5 分钟"), line("#DF-START-L001", "第二步：从电脑基础开始", "第一课：刚下载的报表去了哪里？", "12 课"), line("#route-common", "第三步：选一条工作路线", "学完一些基础，再选客服、推广或算薪水", "随时可换")];
  app().innerHTML = `${showOld ? '<section class="oldbox" id="oldbox"></section>' : ""}
  <section class="hello"><div class="who"><span class="cat">${window.catCafe}</span><p class="bub">${back ? "回来啦。今天想做哪一样？" : "欢迎光临。先挑一样，做错了也没关系。"}</p></div>
    <div class="menu" aria-label="今天可以做的事"><h1>${back ? "今天想做什么？" : "Excel 和报表，慢慢学就会"}</h1>${main.filter(Boolean).join("")}<p class="tear"></p></div></section>
  <section class="doors"><a class="door d1" href="#find"><b>我现在想解决一个工作问题</b><small>找一个编号、合并报表、对不上账……从要做的事找起</small></a></section>
  <section class="routes"><h2>共同基础和三条工作路线</h2><p>每条路线各自记进度，换来换去也不会少掉。只选一条就够。</p><div class="rcards">${Object.keys(D.R).map(D.rCard).join("")}</div></section>
  <nav class="always" aria-label="常用入口"><a href="#map">全部课程</a><a href="#glossary">词典</a><a href="#fav">收藏</a><a href="#review">复习</a><a href="#progress">我的进度</a><a href="#projects">项目</a></nav>`;
  if (showOld) D.drawOld($("#oldbox"));
};

// ---------- course list ----------
const row0 = l => { const s = D.lessonState(l), b = D.labOf(l.id); return `<a class="lrow ${s.mark}" href="#${l.id}"><span class="mkd" title="${D.MARK[s.mark]}" aria-label="${D.MARK[s.mark]}"></span><span class="lx"><b>${D.lname(l)}</b><small>${esc(l.q)}</small></span><span class="lt0">${D.S.fav[l.id] ? '<span class="tag">收藏</span>' : ""}${l.blind ? '<span class="tag">独立挑战</span>' : ""}${s.n ? `<small>${s.p} / ${s.n} 题</small>` : b.lab ? "<small>小练习</small>" : ""}</span></a>`; };
const row = l => row0(l) + (l.warm && D.L[l.warm] ? row0(D.L[l.warm]).replace("lrow ", "lrow warm ").replace('<span class="lx"><b>', '<span class="lx"><b>先热身：') : ""); D.lrow = row; const open = {};
V.map = q => {
  const track = D.S.prefs.track || "all", start = q.get("q") || "";
  app().innerHTML = `<h1>全部课程</h1><p>任何一课都能直接打开，不必照顺序。</p><label class="sr" for="mq">找一课</label><input id="mq" class="big" type="search" placeholder="找一课，例如 宏、VLOOKUP、周报" value="${esc(start)}"><p class="small" id="mn" role="status"></p><div id="ml"></div>`;
  const draw = () => { const s = $("#mq").value.trim(); if (s) { const r = D.findLessons(s); $("#mn").textContent = r.length ? `找到 ${r.length} 课` : ""; $("#ml").innerHTML = r.length ? r.slice(0, 60).map(row).join("") : `<p>没有找到这一课。换一个词，或到 <a href="#find?q=${encodeURIComponent(s)}">找方法</a> 看看。</p>`; return; }
    $("#mn").textContent = ""; $("#ml").innerHTML = TOP.GROUPS.map(([g, en, zh]) => { const ls = D.IDX.lessons.filter(l => l.track === g && !l.prep); if (!ls.length) return ""; const done = ls.filter(l => ["done", "half"].includes(D.lessonState(l).mark)).length; const mods = [...new Set(ls.map(l => l.mod))]; const seen = open[g] === undefined ? g === "START" || g === track : open[g];
      return `<details class="grp" data-g="${g}"${seen ? " open" : ""}><summary><b>${D.name(en, zh)}</b><small>${ls.length} 课${done ? `，做过 ${done} 课` : ""}</small></summary>${mods.map(m => { const M = TOP.MODULE[m], x = ls.filter(l => l.mod === m); return (mods.length > 1 && M ? `<h3>${D.name(M[0], M[1])}</h3>` : "") + x.map(row).join(""); }).join("")}</details>`; }).join("");
    $$(".grp").forEach(d => d.ontoggle = () => { open[d.dataset.g] = d.open; }); };
  $("#mq").oninput = draw; draw();
};

// ---------- find a way ----------
let GL = null; D.glossary = async () => GL = GL || await D.json("data/glossary.json");
const goal = g => `<article class="goal"><h3>${esc(g.q)}</h3>${DFTerms.by.get(g.tool) ? `<p>可以用 ${D.fmt("{" + g.tool + "}")}</p>` : ""}<p class="row">${g.go.map(id => { const w = /^cafe/.test(id) ? ["咖啡店里试一次", ""] : D.L[id] ? [D.L[id].en, D.L[id].zh] : null; return w ? `<a class="chipl" href="#${id}">${D.name(w[0], w[1])}</a>` : ""; }).join("")}</p></article>`;
V.find = async q => {
  app().innerHTML = `<h1>你现在想做什么？</h1><label class="sr" for="fq">写下要做的事</label><input id="fq" class="big" type="search" placeholder="例如 合并每周报表、对不上、字段" value="${esc(q.get("q") || "")}"><p class="small" id="fn" role="status"></p><div id="fl"></div>`;
  const draw = () => { const s = $("#fq").value.trim(), box = $("#fl"); if (!s) { $("#fn").textContent = ""; box.innerHTML = `<div class="goals">${TOP.GOALS.map(goal).join("")}</div>`; return; }
    const g = D.findGoals(s), l = D.findLessons(s), t = GL ? D.findTerms(GL, s) : [], u = s.toUpperCase().replace(/\s/g, ""), tk = D.IDX.tasks.filter(x => u.length > 3 && x.k.toUpperCase().includes(u)), pr = D.IDX.projects.filter(p => (p.id + p.titleZh + p.titleEn + (p.skills || []).join()).toLowerCase().includes(s.toLowerCase()));
    $("#fn").textContent = g.length + l.length + t.length + tk.length + pr.length ? "" : "没有找到。换短一点的词试试，中文或英文都可以。";
    const exact = t.length && t[0]._n.some(a => a === s.toLowerCase().replace(/\s/g, "")) ? t[0] : null; box.innerHTML = (exact ? term(exact) : "") + (g.length ? `<h2>想做的事</h2><div class="goals">${g.map(goal).join("")}</div>` : "") + (l.length ? `<h2>课程</h2>${l.slice(0, 8).map(row).join("")}${l.length > 8 ? `<p><a href="#map?q=${encodeURIComponent(s)}">再看其他 ${l.length - 8} 课</a></p>` : ""}` : "") + (t.length ? `<h2>词</h2>${t.slice(0, 6).map(x => term(x)).join("")}${t.length > 6 ? `<p><a href="#glossary?q=${encodeURIComponent(s)}">到词典看全部</a></p>` : ""}` : "") + (tk.length ? `<h2>题目</h2><p class="row">${tk.slice(0, 20).map(x => `<a class="chipl" href="#${x.k}">${D.short(x.k)}</a>`).join("")}</p>` : "") + (pr.length ? `<h2>项目</h2><p class="row">${pr.map(p => `<a class="chipl" href="#${p.id}">${D.name(p.titleEn, p.titleZh)}</a>`).join("")}</p>` : ""); };
  $("#fq").oninput = draw; draw(); try { await D.glossary(); if ($("#fq")) draw(); } catch (e) { /* lessons still work */ }
};

// ---------- glossary ----------
const CAT = { automation: "Automation（让电脑自己做）", "bi-dax": "BI & DAX（会更新的报表）", "business-analytics": "Business Analytics（看生意好不好）", "data-concepts": "Data Concepts（资料的基本概念）", excel: "Excel（表格软件）", "excel-function": "Excel Function（算数和找资料的写法）", "finance-accounting": "Finance & Accounting（钱和账）", "payroll-hr": "Payroll & HR（薪水和人事）", "power-query": "Power Query（自动整理资料）", python: "Python（写给电脑的程序）", sql: "SQL（查资料的句子）", statistics: "Statistics（看数字的规律）", "日常用词": "Everyday Words（日常用词）", "V3 新词": "Work Words（工作常用词）" }, abc = g => g.en.replace(/[^A-Za-z0-9]/g, "") || g.en, rank = g => /^[A-Za-z]/.test(g.en) ? 0 : 1;
const term = (g, full) => `<article class="term"><h3>${D.name(g.en, g.p || g.zh)}</h3>${g.eg ? `<p>${esc(g.eg)}</p>` : ""}${full && g.w ? `<p>${esc(g.w)}</p>` : ""}${full ? `${D.fold("完整说明", `<p>${esc(g.d)}</p>${g.de ? `<p lang="en">${esc(g.de)}</p>` : ""}${g.p && g.zh && g.zh !== g.p ? `<p class="small">正式译名：${esc(g.zh)}</p>` : ""}${g.a && g.a.length ? `<p class="small">也叫：${g.a.map(esc).join("、")}</p>` : ""}${g.mix ? `<p><b>容易搞混</b> ${esc(g.mix)}</p>` : ""}${g.sim ? `<p class="small">${esc(g.sim)}</p>` : ""}`)}${(g.l || []).filter(i => D.L[i]).length ? `<p class="row small">在这些课用到：${g.l.filter(i => D.L[i]).slice(0, 4).map(i => `<a href="#${i}">${D.lname(D.L[i])}</a>`).join("　")}</p>` : ""}` : ""}</article>`;
D.term = term;
V.glossary = async q => {
  app().innerHTML = `<h1>词典</h1><p>中文、英文、缩写都能找。</p><label class="sr" for="gq">找一个词</label><input id="gq" class="big" type="search" placeholder="例如 宏、Macro、数据透视表、Field" value="${esc(q.get("q") || "")}"><div class="row"><label for="gc">类别</label><select id="gc"><option value="">全部</option></select></div><p class="small" id="gn" role="status"></p><div id="gl"><p class="loading">正在打开词典…</p></div>`;
  let G; try { G = await D.glossary(); } catch (e) { $("#gl").innerHTML = `<p class="bad">${esc(e.message)}</p><button type="button" class="go" id="again">再试一次</button>`; $("#again").onclick = () => V.glossary(q); return; } if (!$("#gc")) return;
  $("#gc").insertAdjacentHTML("beforeend", [...new Set(G.map(g => g.c))].sort().map(c => `<option value="${esc(c)}">${esc(CAT[c] || c)}</option>`).join("")); let max = 40;
  const draw = () => { const s = $("#gq").value.trim(), c = $("#gc").value, hits = (s ? D.findTerms(G, s) : G.slice().sort((a, b) => rank(a) - rank(b) || abc(a).localeCompare(abc(b), "en"))).filter(g => !c || g.c === c); $("#gn").textContent = hits.length ? `${hits.length} 个词` : ""; $("#gl").innerHTML = hits.slice(0, max).map(g => term(g, true)).join("") + (hits.length > max ? '<button type="button" class="soft" id="more">再多看一些</button>' : "") || '<p>没有找到这个词。换个说法，或只写前两个字试试。</p>'; const m = $("#more"); if (m) m.onclick = () => { max += 60; draw(); }; };
  $("#gq").oninput = () => { max = 40; draw(); }; $("#gc").onchange = draw; draw();
};

// ---------- favourites ----------
D.favBtn = id => `<button type="button" class="fav" data-fav="${esc(id)}" aria-pressed="${!!D.S.fav[id]}">${D.S.fav[id] ? "♥ 已收藏" : "♡ 收藏"}</button>`;
D.bindFav = () => $$("[data-fav]").forEach(b => b.onclick = () => { const k = b.dataset.fav, on = !D.S.fav[k]; D.S.fav[k] = on ? Date.now() : 0; D.save(); b.setAttribute("aria-pressed", on); b.textContent = on ? "♥ 已收藏" : "♡ 收藏"; });
V.fav = () => { const f = Object.keys(D.S.fav).filter(k => D.S.fav[k]).sort((a, b) => D.S.fav[b] - D.S.fav[a]); app().innerHTML = `<p class="crumb"><a href="#me">我的</a></p><h1>收藏</h1>${f.map(k => D.L[k] ? row(D.L[k]) : D.P[k] ? `<a class="lrow" href="#${k}"><span class="mkd"></span><span class="lx"><b>${D.name(D.P[k].titleEn, D.P[k].titleZh)}</b><small>项目</small></span></a>` : /^cafe/.test(k) ? `<a class="lrow" href="#${k}"><span class="mkd"></span><span class="lx"><b>${esc(D.cafeNames[+k.slice(5) - 1])}</b><small>咖啡店第 ${k.slice(5)} 关</small></span></a>` : "").join("") || '<p>还没有收藏。打开一课，按标题下面的「♡ 收藏」就会出现在这里。</p><p><a class="go" href="#map">去选一课</a></p>'}`; };

// ---------- review ----------
V.review = q => {
  const rk = D.R[q && q.get("r")] ? q.get("r") : "", inR = id => !rk || D.routeOf(id) === rk; const T = D.IDX.tasks.filter(t => inR(t.l)), st = t => D.status(t), due = D.dueList().filter(inR), fail = T.filter(t => st(t) === "fail"), text = T.filter(t => ["text", "values"].includes(st(t))), re = T.filter(t => t.re && !D.passed(t) && D.L[t.l].n.some(k => k !== t.k && D.passed(D.T[k]))), log = D.S.log.map((x, i) => [x, i]).filter(([x]) => D.T[x.task] ? inR(D.T[x.task].l) : !rk);
  const li = t => `<li><a href="#${t.k}">${D.lname(D.L[t.l])}</a><small>${D.short(t.k)}</small></li>`, sec = (h, p, list) => list.length ? `<section class="panel"><h2>${h}</h2><p>${p}</p><ul class="links">${list.slice(0, 40).map(x => typeof x === "string" ? `<li><a href="#${x}?again=1">${D.lname(D.L[x])}</a><small>换一组数字再做</small></li>` : li(x)).join("")}</ul></section>` : "";
  app().innerHTML = `<h1>复习</h1><nav class="seg small rsw" aria-label="只看一条路线"><a href="#review"${rk ? "" : ' aria-current="page"'}>全部</a>${Object.keys(D.R).map(k => `<a href="#review?r=${k}"${k === rk ? ' aria-current="page"' : ""}>${esc(D.R[k].en)}</a>`).join("")}</nav>${sec("隔一天了，再做一次", "只重做最后一步，一两分钟就好。", due)}${sec("换一组资料再试", `这叫 ${D.fmt("{Retest}")}。前面的题做对了，隔一天再做这些最有用。`, re)}${sec("还没做对", "打开就能看到上次停在哪里。", fail)}${sec("等你自己核对", "数字或文字交了，照着标准看一遍再打勾。", text)}
  ${due.length + re.length + fail.length + text.length ? "" : `<p>今天没有要复习的。做完的练习，隔一天会出现在这里。</p><p><a class="go" href="#home">回首页挑一样</a></p>`}
  ${log.length ? `<section class="panel"><h2>${D.fmt("{Error Log|Error Log}")} 上次错在哪里</h2><p>用自己的话写一句原因，下次看到就会想起来。</p>${log.slice(0, 40).map(([x, i]) => { const t = D.T[x.task]; return `<div class="logi"><p><a href="#${esc(x.task)}">${t ? D.lname(D.L[t.l]) : esc(x.task)}</a> <small>${new Date(x.ts).toLocaleDateString("zh-Hans")}　${D.short(x.task)}</small></p><ul>${x.items.map(it => `<li>${it.row ? "第 " + esc(it.row) + " 行 " : ""}<code>${esc(it.col || "")}</code> ${esc(it.why || "")}</li>`).join("")}</ul><input data-i="${i}" placeholder="我错在……" aria-label="我错在哪里" value="${esc(x.note || "")}"></div>`; }).join("")}</section>` : ""}`;
  $$(".logi input").forEach(n => n.oninput = () => { D.S.log[+n.dataset.i].note = n.value; D.save(); });
};
})();
