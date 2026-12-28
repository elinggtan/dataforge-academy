/* The shared foundation and the three jobs. Each keeps its own place, review list and progress. */
(function () {
"use strict";
const D = window.DF, { $, $$, esc } = D, V = D.views, TOP = DFTopics, app = () => $("#app");
const BASE10 = ["DF-A-L001", "DF-A-L002", "DF-A-L003", "DF-A-L004", "DF-A-L005", "DF-A-L008", "DF-A-L009", "DF-A-L010", "DF-A-L011a", "DF-A-L016"];
const R = D.R = {
  base: { slug: "route-common", en: "Common Foundation", zh: "大家都先学的基础", say: "电脑、文件和 Excel。三条职业路线都用得到，不需要任何行业经验。", icon: "☕" },
  CS: { slug: "route-cs", en: "Customer Service", zh: "客服", say: "客服单、等候时间、退款和每周报告。", icon: "💬", proj: "CS" },
  MK: { slug: "route-mk", en: "Marketing", zh: "推广", say: "活动编号、点击、预算和广告带来的销售额。", icon: "📣", proj: "MK" },
  P: { slug: "route-payroll", en: "Payroll", zh: "算薪水", say: "工资项目、工时、假期和总账核对。公司和金额都是虚构的。", icon: "🧾", proj: "PAY" }
}, CAREER = ["CS", "MK", "P"];
D.rList = k => k === "base" ? D.IDX.lessons.filter(l => l.track === "START" && !l.prep).map(l => l.id).concat(BASE10).filter(i => D.L[i]) : D.IDX.lessons.filter(l => l.track === k && !l.prep).map(l => l.id);
const own = {}; D.routeOf = id => { if (!own.on) { own.on = 1; Object.keys(R).forEach(k => D.rList(k).forEach(i => { own[i] = k; })); D.IDX.projects.forEach(p => { const k = CAREER.find(c => R[c].proj === p.track); if (k) own[p.id] = k; }); } if (/^cafe-/.test(id)) return "base"; const l = D.L[id]; return own[id] || l && own[l.prep] || ""; };
D.visit = id => { const k = D.routeOf(id); if (!k) return; const p = D.S.prefs; p.at = Object.assign({}, p.at, { [k]: id }); if (k !== "base") p.track = k; };
const labDone = id => !!(D.S.labs[id] || {}).done, reOk = id => D.L[id].n.some(k => D.T[k].re && D.status(D.T[k]) === "indep"), hasRe = id => D.L[id].n.some(k => D.T[k].re);
const pct = k => { const ls = D.rList(k); return [ls.filter(labDone).length, ls.length]; };
D.rNext = k => { const at = (D.S.prefs.at || {})[k], ls = D.rList(k); if (at && D.P[at] && !D.pdone(at)) return at; if (at && /^cafe-/.test(at) && !((D.S.cafe[at.slice(5)] || {}).done)) return at; if (at && D.L[at] && !labDone(at)) return at; return ls.find(i => !labDone(i)) || D.IDX.projects.map(p => p.id).find(i => k !== "base" && D.routeOf(i) === k && !D.pdone(i)) || ls.find(i => hasRe(i) && !reOk(i)) || ls[0]; };
const nm = id => D.L[id] ? D.lname(D.L[id]) : D.P[id] ? D.name(D.P[id].titleEn, D.P[id].titleZh) : /^cafe/.test(id) ? "咖啡店第 " + id.slice(5) + " 关" : id;
const blinds = () => D.IDX.lessons.filter(l => l.blind);
// what still counts toward finishing: shared skills, then one job outcome of the learner's own choice
D.need = k => { if (k === "base") { const st = D.IDX.lessons.filter(l => l.track === "START"); return [["电脑基础 12 课的小练习", st.filter(l => labDone(l.id)).length, st.length, "#DF-START-L001"], ["10 课 Excel 基础的小练习", BASE10.filter(labDone).length, 10, "#DF-A-L001"], ["其中 5 课，换一组资料也自己做对", Math.min(5, BASE10.filter(reOk).length), 5, "#review?r=base"], ["一次独立挑战，自己做对", Math.min(1, blinds().filter(l => l.n.some(i => D.T[i].csv && D.status(D.T[i]) === "indep")).length), 1, "#" + blinds()[0].id]]; }
  const ls = D.rList(k), re = ls.filter(hasRe), n = Math.min(5, re.length), pr = D.IDX.projects.filter(p => p.track === R[k].proj); return [[`${R[k].en} 8 课的小练习`, ls.filter(labDone).length, ls.length, "#" + ls[0]], [`其中 ${n} 课，换一组资料也自己做对`, Math.min(n, re.filter(reOk).length), n, "#review?r=" + k], ["一个这方面的项目，自己做对也核对过", Math.min(1, pr.filter(p => D.pdone(p.id)).length), 1, "#" + pr[0].id]]; };
const full = a => a.every(x => x[1] >= x[2]); D.finished = () => full(D.need("base")) ? CAREER.filter(k => full(D.need(k))) : [];
const bar = x => `<li class="${x[1] >= x[2] ? "ok" : ""}"><a href="${x[3]}">${x[0]}</a><span class="bar" role="img" aria-label="${x[1]} / ${x[2]}"><i style="width:${Math.round(x[1] / x[2] * 100)}%"></i></span><small>${x[1]} / ${x[2]}</small></li>`; D.needHtml = k => `<ul class="gl">${D.need(k).map(bar).join("")}</ul>`;
D.rCard = k => { const [a, n] = pct(k), nx = D.rNext(k), on = a || (D.S.prefs.at || {})[k]; return `<div class="rcard r-${k}"><h3><span aria-hidden="true">${R[k].icon}</span> <a href="#${R[k].slug}">${D.name(R[k].en, R[k].zh)}</a></h3><p>${R[k].say}</p><span class="bar" role="img" aria-label="${a} / ${n} 课"><i style="width:${Math.round(a / n * 100)}%"></i></span><p class="small">${a ? `${n} 课做了 ${a} 课` : `${n} 课`}</p><p class="row"><a class="${on ? "go" : "soft"}" href="#${nx}">${on ? "继续" : "开始"}</a><a href="#${R[k].slug}">看全部</a></p></div>`; };
const due = k => { const ls = new Set(D.rList(k)); return D.dueList().filter(i => ls.has(D.labBase(i))).length + D.IDX.tasks.filter(t => ls.has(t.l) && D.status(t) === "fail").length; };
V.route = k => { if (k !== "base") { D.S.prefs.track = k; D.save(); } const r = R[k], nx = D.rNext(k), d = due(k), ps = D.IDX.projects.filter(p => p.track === r.proj), on = pct(k)[0] || (D.S.prefs.at || {})[k];
  app().innerHTML = `<h1><span aria-hidden="true">${r.icon}</span> ${D.name(r.en, r.zh)}</h1><p>${r.say}</p><nav class="seg small rsw" aria-label="换路线">${Object.keys(R).map(x => `<a href="#${R[x].slug}"${x === k ? ' aria-current="page"' : ""}>${esc(R[x].en)}</a>`).join("")}</nav>
  <section class="panel"><h2>${on ? "继续这条路线" : "从这里开始"}</h2><p><a class="go" href="#${nx}">${nm(nx)}</a></p>${d ? `<p><a href="#review?r=${k}">这条路线有 ${d} 样可以复习</a></p>` : ""}${k !== "base" && pct("base")[0] < 6 ? `<p class="small">没用过 Excel 的话，先做几课 <a href="#${R.base.slug}">${D.name(R.base.en, R.base.zh)}</a> 会轻松很多。想先看看也可以。</p>` : ""}</section>
  <h2>课程</h2>${D.rList(k).map(i => D.lrow(D.L[i])).join("")}${ps.length ? `<h2>项目</h2><p>学完几课再做。挑一个就够。</p><div class="cardsg">${ps.map(p => { const s = D.PST[(D.S.projects[p.id] || {}).status || ""]; return `<a class="pcard" href="#${p.id}"><b>${D.name(p.titleEn, p.titleZh)}</b><span class="row"><span class="tag ${s[1]}">${s[0]}</span></span></a>`; }).join("")}</div>` : ""}
  <section class="panel"><h2>怎样算学完</h2>${D.needHtml(k)}${k === "base" ? "" : `<p class="small">另外也要完成 <a href="#${R.base.slug}">共同基础</a>。只看这一条职业，不需要学另外两条。</p>`}</section>`; };
})();
