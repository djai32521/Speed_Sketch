/* 스피드 스케치 — Google AI Studio(Gemini API) 5라운드 퀵드로우
 * Gemini 비전이 그리는 중인 캔버스를 보고 실시간으로 추측합니다. 키가 없으면 내장 오프라인 인식기($P)로 플레이. */
const $ = (s) => document.querySelector(s);
const API = "https://generativelanguage.googleapis.com/v1beta/models/";
const MODELS = ["gemini-4-neon", "gemini-4-carbon", "gemini-helium"];
const Q = new URLSearchParams(location.search);
const DEMO = Q.has("demo");
const LS = (k, v) => (v === undefined ? localStorage.getItem("sketch." + k) : localStorage.setItem("sketch." + k, v));
const state = { lang: Q.get("lang") || LS("lang") || "ko", key: LS("key") || "", model: LS("model") || "gemini-4-neon", sound: LS("sound") !== "off" };
const t = (k, v = {}) => String(I18N[state.lang][k] ?? k).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? "");
const esc = (s = "") => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const useAI = () => !!state.key && !DEMO;
const W = SK_WORDS, byId = Object.fromEntries(W.map((w) => [w.id, w]));
const wname = (id) => byId[id]?.[state.lang] || id;
W.forEach((w) => PDollar.add(w.id, w.strokes));
function toast(msg) { const el = $("#toast"); el.textContent = msg; el.classList.add("on"); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove("on"), 2600); }

/* ---------- Gemini ---------- */
async function gemini(parts, schema, temperature = 0.6) {
  if (!state.key) throw new Error(t("needKey"));
  const body = { contents: [{ role: "user", parts }], generationConfig: { temperature } };
  if (schema) Object.assign(body.generationConfig, { responseMimeType: "application/json", responseSchema: schema });
  const r = await fetch(API + encodeURIComponent(state.model) + ":generateContent", {
    method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": state.key }, body: JSON.stringify(body),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error?.message || r.statusText);
  const out = j.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
  return schema ? JSON.parse(out) : out;
}
const GUESS_SCHEMA = {
  type: "OBJECT",
  properties: {
    guesses: { type: "ARRAY", minItems: 1, maxItems: 3, items: { type: "OBJECT", properties: {
      label: { type: "STRING", description: "사용자 언어로 된 사물 이름(한 단어)" },
      label_en: { type: "STRING", description: "영어 소문자 단수 명사 하나 (예: apple)" },
      confidence: { type: "NUMBER", minimum: 0, maximum: 1 },
    }, required: ["label", "label_en", "confidence"] } },
    comment: { type: "STRING", description: "퀴즈쇼 참가자처럼 외치는 15~30자 실시간 한마디" },
  },
  required: ["guesses", "comment"],
};
const CRITIC_SCHEMA = {
  type: "OBJECT",
  properties: {
    awards: { type: "ARRAY", minItems: 5, maxItems: 5, items: { type: "OBJECT", properties: {
      title: { type: "STRING", description: "이모지 하나로 시작하는 재치 있는 상 이름(12자 안팎)" },
      comment: { type: "STRING", description: "그림의 실제 특징을 짚는 1~2문장 칭찬/농담" },
    }, required: ["title", "comment"] } },
    overall: { type: "STRING", description: "3~4문장 총평과 다음 판을 위한 구체적 팁" },
    artist_type: { type: "STRING", description: "화풍 별명(예: 스피드 미니멀리스트)" },
  },
  required: ["awards", "overall", "artist_type"],
};

/* ---------- 캔버스 ---------- */
const cv = $("#cv"), cx = cv.getContext("2d");
const COLORS = ["#26304a", "#ff6b5b", "#3d7cff", "#2bb673"];
let color = COLORS[0];
function renderStrokes(ctx, strokes, size, lw = 0.016) {
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  for (const s of strokes) {
    ctx.strokeStyle = s.c || COLORS[0]; ctx.lineWidth = size * lw; ctx.beginPath();
    s.p.forEach(([x, y], i) => (i ? ctx.lineTo(x * size, y * size) : ctx.moveTo(x * size, y * size)));
    if (s.p.length === 1) ctx.lineTo(s.p[0][0] * size + 0.5, s.p[0][1] * size);
    ctx.stroke();
  }
}
function redraw() { cx.clearRect(0, 0, cv.width, cv.height); renderStrokes(cx, G.strokes, cv.width); }
function snapshot(strokes, size = 256) {
  const c = document.createElement("canvas"); c.width = c.height = size; const x = c.getContext("2d");
  x.fillStyle = "#fff"; x.fillRect(0, 0, size, size); renderStrokes(x, strokes, size, 0.022); return c;
}
const pos = (e) => { const r = cv.getBoundingClientRect(); return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))]; };
cv.addEventListener("pointerdown", (e) => { if (G.phase !== "draw" || G.auto) return; cv.setPointerCapture(e.pointerId); G.cur = { c: color, p: [pos(e)] }; G.strokes.push(G.cur); redraw(); scratch(); });
cv.addEventListener("pointermove", (e) => { if (!G.cur) return; G.cur.p.push(pos(e)); G.dirty = true; redraw(); });
const endStroke = () => { if (!G.cur) return; G.cur = null; G.dirty = true; G.nextGuess = Math.min(G.nextGuess, G.clock + 0.25); };
cv.addEventListener("pointerup", endStroke); cv.addEventListener("pointercancel", endStroke);

/* ---------- 게임 ---------- */
const ROUNDS = 5, LIMIT = 20;
const G = { phase: "idle", round: 0, words: [], strokes: [], cur: null, clock: 0, left: LIMIT, score: 0, streak: 0, best: 0, results: [], dirty: false, nextGuess: 0, peekAt: 0, inflight: false, auto: null, phaseT: 0, critic: null, src: "offline" };
function pickWords() {
  if (DEMO) return ["apple", "house", "sun", "fish", "umbrella"];
  const ids = W.map((w) => w.id); for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  return ids.slice(0, ROUNDS);
}
function startGame() {
  Object.assign(G, { round: 0, words: pickWords(), score: 0, streak: 0, best: 0, results: [], critic: null });
  $("#startScr").hidden = true; $("#endScr").hidden = true;
  nextRound();
}
function nextRound() {
  if (G.round >= ROUNDS) { endGame(); return; }
  const id = G.words[G.round];
  Object.assign(G, { phase: "ready", phaseT: 1.4, strokes: [], cur: null, left: LIMIT, dirty: false, nextGuess: 0, peekAt: 0, auto: null, guesses: [] });
  redraw(); setGuesses([]); bot(""); say(t("idle"));
  $("#pEmoji").textContent = byId[id].emoji; $("#pWord").textContent = wname(id);
  const pr = document.querySelector(".prompt"); pr.classList.remove("pulse"); void pr.offsetWidth; pr.classList.add("pulse");
  flash(t("ready", { n: G.round + 1, word: wname(id) }), "info");
  beep([[523, 0.08], [659, 0.08], [784, 0.12]]);
  hud();
}
function finishRound(ok, how = "miss") {
  if (G.phase !== "draw") return;
  const id = G.words[G.round], used = +(LIMIT - G.left).toFixed(1);
  G.phase = "result"; G.phaseT = 2.2; G.auto = null; G.cur = null;
  let pts = 0;
  if (ok) { G.streak++; G.best = Math.max(G.best, G.streak); pts = 100 + Math.ceil(G.left) * 10 + (G.streak - 1) * 50; G.score += pts; }
  else G.streak = 0;
  G.results.push({ id, ok, time: used, strokes: G.strokes.map((s) => ({ c: s.c, p: s.p.slice() })), guess: G.guesses[0]?.label || "" });
  if (ok) { flash(`${t("got", { word: wname(id), s: used })} +${pts}`, "ok"); bot("happy"); say(t("gotit", { a: wname(id) })); beep([[784, 0.08], [988, 0.08], [1319, 0.2]]); }
  else { flash(how === "skip" ? t("skipped", { word: wname(id) }) : t("miss", { word: wname(id) }), "no"); bot("sad"); beep([[300, 0.18], [220, 0.3]], "square"); }
  hud();
}
function endGame() {
  G.phase = "end";
  const hits = G.results.filter((r) => r.ok);
  $("#endScore").textContent = G.score.toLocaleString() + (state.lang === "ko" ? "점" : " pts");
  const avg = hits.length ? (hits.reduce((a, r) => a + r.time, 0) / hits.length).toFixed(1) : "—";
  $("#kpis").innerHTML = [[t("total"), G.score], [t("hits"), `${hits.length}/${ROUNDS}`], [t("avg"), avg + (hits.length ? t("sec") : "")], [t("best"), G.best]].map(([k, v]) => `<div><small>${k}</small><b>${v}</b></div>`).join("");
  renderGallery(null);
  $("#critic").className = "muted"; $("#critic").innerHTML = t("criticEmpty");
  $("#endScr").hidden = false;
  beep([[523, 0.12], [659, 0.12], [784, 0.12], [1047, 0.3]]);
  if (DEMO || !state.key) critique();
}
function renderGallery(C) {
  const D = SK_DEMO[state.lang];
  $("#gallery").innerHTML = G.results.map((r, i) => {
    const aw = C ? C.awards[i] : null, fb = r.ok ? D.awards[r.id] : D.miss;
    return `<div class="art"><canvas data-i="${i}" width="200" height="200"></canvas><b>${r.ok ? t("hit") : t("fail")} ${esc(wname(r.id))} · ${r.ok ? r.time + t("sec") : "—"}</b>${C ? `<span class="aw">${esc(aw?.title || fb[0])}</span><p>${esc(aw?.comment || fb[1])}</p>` : ""}</div>`;
  }).join("");
  $("#gallery").querySelectorAll("canvas").forEach((c) => { const x = c.getContext("2d"); x.drawImage(snapshot(G.results[+c.dataset.i].strokes, 200), 0, 0); });
}
async function critique() {
  const D = SK_DEMO[state.lang], btn = $("#criticBtn"), box = $("#critic");
  if (DEMO || !state.key) {
    const hits = G.results.filter((r) => r.ok);
    const C = { awards: G.results.map((r) => { const a = r.ok ? D.awards[r.id] : D.miss; return { title: a[0], comment: a[1] }; }) };
    if (DEMO) { C.overall = D.overall; C.artist_type = D.artist; }
    else {
      const fast = hits.slice().sort((a, b) => a.time - b.time)[0];
      C.overall = t("offlineCritic", { hits: ROUNDS, n: hits.length, avg: hits.length ? (hits.reduce((a, r) => a + r.time, 0) / hits.length).toFixed(1) : "—", fast: fast ? wname(fast.id) : "—" });
      C.artist_type = t("offlineArtist");
    }
    showCritic(C); return;
  }
  btn.disabled = true; box.className = "muted"; box.textContent = t("critiquing");
  try {
    const parts = [];
    G.results.forEach((r, i) => {
      parts.push({ text: `작품 ${i + 1}: 제시어 "${wname(r.id)}", ${r.ok ? `AI가 ${r.time}초 만에 맞힘` : "AI가 못 맞힘"}` });
      parts.push({ inline_data: { mime_type: "image/png", data: snapshot(r.strokes, 256).toDataURL("image/png").split(",")[1] } });
    });
    parts.push({ text: `당신은 유머 감각 있는 미술 평론가입니다. 위 5장의 20초 낙서를 실제로 보고, 작품마다 재치 있는 상 이름과 그림의 구체적 특징(선, 비율, 디테일)을 짚는 칭찬/농담을 주세요. 못 맞힌 그림도 기죽지 않게. 마지막으로 3~4문장 총평과 다음 판 팁, 화풍 별명. 모든 텍스트는 ${t("lang")}로.` });
    const C = await gemini(parts, CRITIC_SCHEMA, 0.9); G.src = "ai"; showCritic(C);
  } catch (e) { box.textContent = `${t("fail2")}: ${e.message}`; }
  btn.disabled = false;
}
function showCritic(C) { G.critic = C; renderGallery(C); const box = $("#critic"); box.className = ""; box.innerHTML = `<b>${t("artistType")}: ${esc(C.artist_type)}</b><br>${esc(C.overall)}`; }

/* ---------- 추측 (오프라인 $P / Gemini 비전) ---------- */
function offlineGuess() {
  const strokes = G.strokes.map((s) => s.p).filter((p) => p.length > 1);
  const target = G.words[G.round];
  const total = strokes.reduce((a, p) => a + p.length, 0);
  if (total < 8) { setGuesses([]); say(t("idle")); return; }
  const rk = PDollar.rank(strokes).slice(0, 3);
  const gs = rk.map((r) => ({ id: r.name, label: wname(r.name), confidence: r.score }));
  setGuesses(gs);
  const top = rk[0];
  if (top && top.name === target && top.score >= 0.38 && top.d < 1.65) { finishRound(true); return; }
  if (!top || top.score < 0.25) { say(t("hmm")); bot("think"); }
  else if (top.score < 0.45) { say(t("maybe", { a: wname(rk[0].name), b: wname(rk[1]?.name) })); bot("think"); }
  else { say(t("sure", { a: wname(top.name) })); bot(""); }
}
async function aiGuess() {
  if (G.inflight) return;
  G.inflight = true; const round = G.round; bot("think");
  try {
    const png = snapshot(G.strokes, 256).toDataURL("image/png").split(",")[1];
    const r = await gemini([{ inline_data: { mime_type: "image/png", data: png } }, { text: `그림 맞히기 게임입니다. 사람이 20초 안에 그리는 중인 미완성 스케치를 보고 무엇인지 추측하세요. 최대 3개, 확신도 순. '낙서'나 '선' 같은 답은 금지 — 구체적인 사물을 고르세요. label은 ${t("lang")}, label_en은 영어 소문자 단수 명사. comment는 퀴즈쇼 참가자처럼 ${t("lang")}로 외치는 한마디.` }], GUESS_SCHEMA, 0.4);
    if (G.phase !== "draw" || G.round !== round) return;
    G.src = "ai";
    const target = byId[G.words[G.round]];
    const gs = (r.guesses || []).slice(0, 3).map((g) => ({ label: g.label, en: String(g.label_en || "").toLowerCase().trim(), confidence: +g.confidence || 0 }));
    gs.forEach((g) => (g.hit = target.alias.some((a) => g.en === a || g.en.split(/\s+/).includes(a))));
    setGuesses(gs); say(r.comment || "");
    if (gs.some((g) => g.hit)) finishRound(true);
  } catch (e) { toast(`${t("fail2")}: ${e.message}`); G.src = "offline"; }
  finally { G.inflight = false; }
}
function setGuesses(gs) {
  G.guesses = gs;
  const target = G.words[G.round];
  $("#guesses").innerHTML = gs.map((g) => { const hit = g.hit || g.id === target && G.phase !== "draw"; return `<li class="${hit ? "hit" : ""}"><i style="width:${Math.round(g.confidence * 100)}%"></i><span>${esc(g.label)}</span><em>${Math.round(g.confidence * 100)}%</em></li>`; }).join("");
  $("#srcTag").textContent = G.src === "ai" ? t("srcAI") : DEMO ? t("srcDemo") : t("srcOffline");
}
const say = (s) => { $("#bubble").textContent = s; };
const bot = (m) => { $("#bot").className = "bot " + m; };
function flash(s, kind) { const el = $("#flash"); el.textContent = s; el.className = "flash on " + kind; clearTimeout(flash.h); flash.h = setTimeout(() => el.classList.remove("on"), kind === "info" ? 1300 : 2000); }

/* 자동 그리기(데모·녹화용): 제시어 템플릿을 손그림처럼 흔들어 천천히 그림 */
function autoDraw(id = G.words[G.round], speed = 1.5) {
  if (G.phase !== "draw") return;
  let s = 11 + G.round * 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647 - 0.5);
  const ox = rnd() * 0.08, oy = rnd() * 0.06, k = 0.86 + rnd() * 0.1;
  const strokes = byId[id].strokes.map((st) => {
    const out = []; for (let i = 0; i < st.length; i++) { const [x, y] = st[i]; out.push([0.07 + ox + x * k + rnd() * 0.012, 0.07 + oy + y * k + rnd() * 0.012]); if (i < st.length - 1) { const [x2, y2] = st[i + 1]; const n = Math.ceil(Math.hypot(x2 - x, y2 - y) / 0.02); for (let j = 1; j < n; j++) out.push([0.07 + ox + (x + ((x2 - x) * j) / n) * k + rnd() * 0.006, 0.07 + oy + (y + ((y2 - y) * j) / n) * k + rnd() * 0.006]); } }
    return out;
  });
  G.auto = { strokes, si: 0, pi: 0, acc: 0, speed, pause: 0 };
}
function stepAuto(dt) {
  const A = G.auto; if (!A) return;
  if (A.pause > 0) { A.pause -= dt; return; }
  A.acc += dt * A.speed;
  while (A.acc > 0 && A.si < A.strokes.length) {
    const st = A.strokes[A.si];
    if (A.pi === 0) { G.cur = { c: color, p: [] }; G.strokes.push(G.cur); }
    const p = st[A.pi], q = st[A.pi - 1]; A.acc -= q ? Math.hypot(p[0] - q[0], p[1] - q[1]) : 0;
    G.cur.p.push(p); A.pi++;
    if (A.pi >= st.length) { A.si++; A.pi = 0; endStroke(); A.pause = 0.18; break; }
  }
  G.dirty = true; redraw();
  if (A.si >= A.strokes.length) G.auto = null;
}

/* ---------- 루프 ---------- */
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (G.phase === "ready") { G.phaseT -= dt; if (G.phaseT <= 0) { G.phase = "draw"; G.clock = 0; if (DEMO && Q.has("autoplay")) autoDraw(); } }
  else if (G.phase === "draw") {
    G.clock += dt; G.left = Math.max(0, LIMIT - G.clock);
    stepAuto(dt);
    if (G.dirty && G.clock >= G.nextGuess) { G.dirty = false; G.nextGuess = G.clock + 0.7; offlineGuessOrAI(); }
    if (Math.ceil(G.left) !== G.tick) { G.tick = Math.ceil(G.left); if (G.tick <= 5 && G.tick > 0) beep([[1100, 0.04]], "square", 0.07); }
    if (G.left <= 0) finishRound(false);
    hud();
  } else if (G.phase === "result") { G.phaseT -= dt; if (G.phaseT <= 0) { G.round++; nextRound(); } }
  requestAnimationFrame(loop);
}
function offlineGuessOrAI() {
  if (useAI()) { if (G.clock - G.peekAt >= 2.2) { G.peekAt = G.clock; aiGuess(); } else G.dirty = true; }
  else offlineGuess();
}
function hud() {
  $("#rndNo").textContent = Math.min(ROUNDS, G.round + 1);
  $("#tSec").textContent = G.left.toFixed(1);
  $("#tFill").style.width = (G.left / LIMIT) * 100 + "%";
  document.querySelector(".timer").classList.toggle("warn", G.left <= 5);
  $("#sScore").textContent = G.score; $("#sStreak").textContent = G.streak;
  $("#dots").innerHTML = Array.from({ length: ROUNDS }, (_, i) => { const r = G.results[i]; return `<span class="${i === G.round && G.phase !== "end" ? "cur" : ""}">${r ? (r.ok ? "✅" : "❌") : i + 1}</span>`; }).join("");
  const drawing = G.phase === "draw";
  ["#undoBtn", "#clearBtn", "#skipBtn", "#autoBtn"].forEach((s) => ($(s).disabled = !drawing));
}

/* ---------- 사운드(WebAudio 합성) ---------- */
let AC = null;
function beep(notes, type = "triangle", vol = 0.15) {
  if (!state.sound) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); let t0 = AC.currentTime;
    for (const [f, d] of notes) { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d); o.connect(g).connect(AC.destination); o.start(t0); o.stop(t0 + d + 0.02); t0 += d * 0.85; }
  } catch { /* 오디오 미지원 */ }
}
function scratch() {
  if (!state.sound) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const len = 0.12, b = AC.createBuffer(1, AC.sampleRate * len, AC.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); f.type = "highpass"; f.frequency.value = 3000; g.gain.value = 0.06;
    s.buffer = b; s.connect(f).connect(g).connect(AC.destination); s.start();
  } catch { /* 오디오 미지원 */ }
}

/* ---------- UI ---------- */
$("#colors").innerHTML = COLORS.map((c, i) => `<button style="background:${c}" data-c="${c}" class="${i ? "" : "on"}" aria-label="color"></button>`).join("");
$("#colors").querySelectorAll("button").forEach((b) => (b.onclick = () => { color = b.dataset.c; $("#colors").querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b)); }));
$("#undoBtn").onclick = () => { G.strokes.pop(); G.dirty = true; redraw(); };
$("#clearBtn").onclick = () => { G.strokes = []; G.dirty = true; redraw(); setGuesses([]); say(t("idle")); };
$("#skipBtn").onclick = () => finishRound(false, "skip");
addEventListener("keydown", (e) => { if (e.target.closest?.("input,textarea,dialog") || G.phase !== "draw") return; const m = { KeyZ: "#undoBtn", KeyC: "#clearBtn", KeyS: "#skipBtn" }[e.code]; if (m) { e.preventDefault(); $(m).click(); } });
$("#autoBtn").onclick = () => autoDraw();
function renderSample() {
  $("#sample").innerHTML = ""; ["apple", "house", "fish", "umbrella", "star"].forEach((id, i) => { const c = snapshot([{ c: COLORS[i % 4], p: [] }].concat(byId[id].strokes.map((p) => ({ c: COLORS[i % 4], p: p.map(([x, y]) => [0.08 + x * 0.84, 0.08 + y * 0.84]) }))), 184); $("#sample").appendChild(c); });
}
function applyLang() {
  document.documentElement.lang = state.lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.innerHTML = t(el.dataset.i18n); });
  $("#langBtn").textContent = state.lang === "ko" ? "EN" : "한국어";
  $("#soundBtn").textContent = state.sound ? "🔊" : "🔇";
  if (G.words.length && G.round < ROUNDS) $("#pWord").textContent = wname(G.words[G.round]);
  setGuesses(G.guesses || []); if (G.phase === "end") { endGame(); if (G.critic) showCritic(G.critic); }
  hud();
}
function openKey() {
  $("#keyIn").value = state.key; const known = MODELS.includes(state.model);
  $("#modelSel").value = known ? state.model : "custom"; $("#modelIn").hidden = known; $("#modelIn").value = known ? "" : state.model;
  $("#keyDlg").showModal();
}
$("#modelSel").onchange = () => { $("#modelIn").hidden = $("#modelSel").value !== "custom"; };
$("#keyBtn").onclick = openKey;
$("#keySave").onclick = () => { state.key = $("#keyIn").value.trim(); state.model = $("#modelSel").value === "custom" ? $("#modelIn").value.trim() || "gemini-4-neon" : $("#modelSel").value; LS("key", state.key); LS("model", state.model); toast(t("saved")); };
$("#langBtn").onclick = () => { state.lang = state.lang === "ko" ? "en" : "ko"; LS("lang", state.lang); applyLang(); };
$("#soundBtn").onclick = () => { state.sound = !state.sound; LS("sound", state.sound ? "on" : "off"); applyLang(); };
$("#startBtn").onclick = startGame;
$("#againBtn").onclick = startGame;
$("#criticBtn").onclick = () => { if (!state.key && !DEMO) { toast(t("needKey")); openKey(); return; } critique(); };

// 스크린샷·녹화용 훅
window.__sketch = { G, startGame, autoDraw, finishRound, redraw, hud };

G.words = pickWords(); G.left = LIMIT;
$("#autoBtn").hidden = !DEMO;
renderSample(); applyLang(); $("#pEmoji").textContent = byId[G.words[0]].emoji;
if (DEMO) { $("#demoBadge").hidden = false; toast(t("demoLoaded")); }
requestAnimationFrame(loop);
