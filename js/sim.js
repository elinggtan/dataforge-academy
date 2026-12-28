/* A small on-screen version of what a step talks about: rows you can pick, buttons that do what the step says, and numbers worked out from the rows. */
(function () {
"use strict";
const D = window.DF, { $, $$, esc } = D, St = window.DFSteps, mem = {}, num = x => { const v = parseFloat(String(x).replace(/[,\sRM]/g, "").replace("−", "-")); return isNaN(v) ? 0 : v; }, show = v => { const r = Math.round(v * 100) / 100; return Number.isInteger(r) ? r.toLocaleString("en-US") : r.toLocaleString("en-US", { minimumFractionDigits: 2 }); };
const norm = s => String(s).trim().replace(/[\uff01-\uff5e]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/[“”]/g, '"').replace(/−/g, "-").replace(/\s+/g, " ").toLowerCase();
const tab = (h, r, on, pick, no) => `<div class="wt0" tabindex="0"><table class="simt0"><thead><tr>${pick ? "<th>点选</th>" : no ? "<th>行</th>" : ""}${h.map(x => `<th>${esc(x)}</th>`).join("")}</tr></thead><tbody>${r.map((x, i) => `<tr class="${on.includes(i) ? "on" : ""}">${pick ? `<td><button type="button" class="rowb" data-r="${i}" aria-pressed="${on.includes(i)}" aria-label="第 ${i + no} 行">${i + no}</button></td>` : no ? `<td>${i + no}</td>` : ""}${h.map((_, j) => `<td>${esc(x[j] == null ? "" : x[j])}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
window.DFSim = { mount(el, key, m) {
  const fresh = () => ({ rows: (m.r || { r: [] }).r.map(x => x.slice()), on: [], at: {}, ans: {}, log: [], msg: "", kind: "", v: {} }), S = mem[key] = mem[key] || fresh(), needPick = m.b.some(b => b.sel) || !!m.tap, btns = [...new Set(m.b.map(b => b.n))];
  const fill = t => t.replace(/\{(rows|n|uniq|sum|avg|ssum|savg|suniq)(?::(\d+))?\}/g, (_, f, c) => { const R = f === "n" || /^s(?!um$)/.test(f) ? S.on.map(i => S.rows[i]) : S.rows, v = R.map(r => r[+c]); if (f === "rows" || f === "n") return R.length; if (/uniq/.test(f)) return new Set(v).size; const s = v.reduce((a, x) => a + num(x), 0); return show(/avg/.test(f) ? s / (R.length || 1) : s); });
  // The receipt and the replay must read the same current prices.
  const explain = (button, frame, fallback) => {
    if (key !== "DF-E-L001 s1-step2") return fill(fallback);
    const prices = S.rows.map(row => num(row[2]));
    const total = count => prices.slice(0, count).reduce((a, b) => a + b, 0);
    const money = amount => "RM" + show(amount);
    if (button === "第一杯涨到 RM12") {
      S.at = {};
      S.on = [];
      return `C2 改成 ${show(prices[0])}。算到 C3 是 ${money(total(2))}，三杯是 ${money(total(3))}。`;
    }
    if (button === "C3") return `算到这里：第 2 行 ${money(prices[0])} + 第 3 行 ${money(prices[1])} = ${money(total(2))}。第 4 行还没算。`;
    if (button !== "让电脑算一次") return fill(fallback);
    if (!frame) { S.on = []; return "还没开始，收银盒 RM0"; }
    const note = frame === 2 ? "。先停在这里，想一想第 4 行算了没有" : frame === 3 ? "。三杯收完" : "";
    return `C${frame+1}：${S.rows[frame-1][1]}，之前 ${money(total(frame-1))} + 刚收 ${money(prices[frame-1])} = ${money(total(frame))}${note}`;
  };
  // "?added", "?!added", "?rows=3": an answer that only fits one state of the table; answers without a condition are the rest
  const holds = b => (b.if || []).every(c => { const g = /^rows=(\d+)$/.exec(c); return g ? S.rows.length === +g[1] : c[0] === "!" ? !S.v[c.slice(1)] : !!S.v[c]; });
  const say = (t, kind, tb) => { S.kind = kind || ""; S.msg = t; S.tb = tb || null; if (m.k && !kind && t) { if (!S.log.includes(t)) S.log.push(t); } draw(); };
  const press = n => { const all = m.b.filter(b => b.n === n), P = S.p != null ? m.p[S.p][0] : null, same = all.some(b => b.pick === P), pk = all.filter(b => !b.pick || (P != null && (same ? b.pick === P : P.startsWith(b.pick)))); if (all[0].pick && S.p == null) return say("先在上面选一个，再按「" + n + "」。", "tip"); if (!pk.length) return say("这个选项不能用「" + n + "」，换另一个按钮。", "tip"); const on = S.on.slice().sort((a, b) => a - b).join(), b = pk.find(b => holds(b) && (!b.sel || (b.sel === "any" ? S.on.length : b.sel.map(i => i - 1).join() === on))); if (!b) return say(S.on.length ? "点出来的行还不对，再看一次步骤里的条件。" : "先点表里的行，再按「" + n + "」。", "tip");
    const id = m.b.indexOf(b), i = b.out.length > 1 ? (S.at[id] || 0) % b.out.length : 0, o = b.out[i]; S.at[id] = i + 1; for (const x of [...b.do, ...(o.do || [])]) { if (x[0] === "add") { if (!S.rows.some(r => r.join("\u0001") === x[1].join("\u0001"))) S.rows.push(x[1].slice()); } else if (x[0] === "drop") { S.rows = S.rows.filter(r => String(r[x[1]]) !== x[2]); S.on = []; } else if (x[0] === "set") S.rows[x[1] - 1][x[2]] = x[3]; else if (x[0] === "on") S.on = x[1].map(i => i - 1); else if (x[0] === "let") S.v[x[1]] = 1; else if (x[0] === "reset") { const f = fresh(); S.rows = f.rows; S.v = {}; S.on = []; S.at = {}; S.log = []; } } say((b.out.length > 1 ? `${i + 1} / ${b.out.length}　` : "") + explain(n, i, o.t), o.tip ? "tip" : "", o.tb); };
  const draw = () => { const f = document.activeElement && el.contains(document.activeElement) ? document.activeElement.dataset.f : null, old = $("input[data-in]", el), q = old ? old.value : S.q || ""; S.q = q;
    el.innerHTML = `<h4>模拟画面</h4>${m.t ? `<p>${esc(m.t)}</p>` : ""}${m.r ? tab(m.r.h, S.rows, S.on, needPick, m.o ? 1 : needPick || m.h ? 2 : 0) : ""}
    ${m.p.length ? `<div class="acts" role="group" aria-label="选一个">${m.p.map((x, i) => `<button type="button" class="soft" data-p="${i}" data-f="p${i}" aria-pressed="${S.p === i}">${esc(x[0])}</button>`).join("")}</div>` : ""}
    ${m.s ? `<div class="simq">${m.s.q.map((x, i) => `<div class="${S.bad && S.bad.includes(i) ? "bad0" : ""}"><span>${esc(x[0])}</span>${m.s.o.length > 4 ? `<select data-s="${i}" data-f="s${i}" aria-label="${esc(x[0])}"><option value="">请选</option>${m.s.o.map(o => `<option${S.ans[i] === o ? " selected" : ""}>${esc(o)}</option>`).join("")}</select>` : `<span class="opts" role="group" aria-label="${esc(x[0])}">${m.s.o.map(o => `<button type="button" class="soft" data-s="${i}" data-v="${esc(o)}" data-f="s${i}${esc(o)}" aria-pressed="${S.ans[i] === o}">${esc(o)}</button>`).join("")}</span>`}</div>`).join("")}</div>` : ""}
    ${m.i ? `<div class="ansrow"><label>${esc(m.i.n)} <input data-in data-f="in" autocomplete="off" value="${esc(q)}"></label>${`<button type="button" class="soft" data-ib data-f="ib">${esc(m.i.b)}</button>`}</div>` : ""}
    <div class="acts">${m.s && m.s.b ? `<button type="button" class="soft" data-sb data-f="sb">${esc(m.s.b)}</button>` : ""}${btns.map((n, i) => `<button type="button" class="soft" data-b="${i}" data-f="b${i}">${esc(n)}</button>`).join("")}</div>
    <div class="simout ${S.kind}" role="status">${m.k && S.log.length ? `<ol>${S.log.map(x => `<li>${esc(x)}</li>`).join("")}</ol>${S.kind ? `<p>${esc(S.msg)}</p>` : ""}` : S.msg ? `<p>${esc(S.msg)}</p>` : ""}${S.tb ? tab(S.tb.h, S.tb.r, [], 0) : ""}</div>${m.n ? `<p class="small">网页里这样做：${esc(m.n)}</p>` : ""}`;
    $$("[data-r]", el).forEach(b => { b.dataset.f = "r" + b.dataset.r; const go = () => { const i = +b.dataset.r, k = S.on.indexOf(i); if (k < 0) S.on.push(i); else S.on.splice(k, 1); draw(); }; b.closest("tr").onclick = go; }); $$("[data-p]", el).forEach(b => b.onclick = () => { S.p = +b.dataset.p; S.at = {}; say(m.p[S.p][1], m.b.some(x => x.pick) ? "tip" : ""); }); $$("[data-b]", el).forEach(b => b.onclick = () => press(btns[+b.dataset.b]));
    const judge = () => { S.bad = m.s.q.map((x, i) => S.ans[i] === x[1] ? -1 : i).filter(i => i >= 0); if (S.bad.length) return say(S.bad.some(i => !S.ans[i]) ? "还没选完。" : "再看一次有标记的那几项。", "tip"); say(m.s.t); }, pickS = (i, v) => { S.ans[i] = v; S.bad = null; if (!m.s.b && m.s.q.every((_, k) => S.ans[k])) return judge(); draw(); }; $$("button[data-s]", el).forEach(b => b.onclick = () => pickS(b.dataset.s, b.dataset.v)); $$("select[data-s]", el).forEach(b => b.onchange = () => pickS(b.dataset.s, b.value)); const sb = $("[data-sb]", el); if (sb) sb.onclick = judge;
    const inp = $("[data-in]", el); if (inp) { const go = () => { S.q = inp.value; const v = norm(inp.value), h = m.i.r.find(x => x[0] !== "*" && norm(x[0]) === v) || m.i.r.find(x => x[0] === "*"); say(h[1], h[0] === "*" ? "tip" : ""); }; $("[data-ib]", el).onclick = go; inp.onkeydown = e => { if (e.key === "Enter" && !e.isComposing) go(); }; }
    if (f) { const n = $$("[data-f]", el).find(x => x.dataset.f === f); if (n) { n.focus({ preventScroll: true }); if (f === "in") n.setSelectionRange(n.value.length, n.value.length); } } };
  draw(); } };
})();
