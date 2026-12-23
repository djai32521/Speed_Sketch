// 오프라인 스케치 인식기 — $P 포인트 클라우드 방식(여러 획 그림을 점 구름으로 비교)을 직접 구현
// 참고 알고리즘: Vatavu, Anthony, Wobbrock (2012) "$P: Gestures as Point-Clouds"
(() => {
  const N = 48;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function pathLen(p) { let d = 0; for (let i = 1; i < p.length; i++) if (p[i].id === p[i - 1].id) d += dist(p[i - 1], p[i]); return d; }
  function resample(pts, n) {
    const I = pathLen(pts) / (n - 1); let D = 0; const out = [{ ...pts[0] }]; const p = pts.map((q) => ({ ...q }));
    if (!I) return Array.from({ length: n }, () => ({ ...pts[0] }));
    for (let i = 1; i < p.length; i++) {
      if (p[i].id !== p[i - 1].id) continue;
      const d = dist(p[i - 1], p[i]);
      if (D + d >= I) {
        const q = { x: p[i - 1].x + ((I - D) / d) * (p[i].x - p[i - 1].x), y: p[i - 1].y + ((I - D) / d) * (p[i].y - p[i - 1].y), id: p[i].id };
        out.push(q); p.splice(i, 0, q); D = 0;
      } else D += d;
    }
    while (out.length < n) out.push({ ...p[p.length - 1] });
    return out.slice(0, n);
  }
  function normalize(pts) {
    let p = resample(pts, N);
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const q of p) { minX = Math.min(minX, q.x); minY = Math.min(minY, q.y); maxX = Math.max(maxX, q.x); maxY = Math.max(maxY, q.y); }
    const s = Math.max(maxX - minX, maxY - minY) || 1;
    p = p.map((q) => ({ x: (q.x - minX) / s, y: (q.y - minY) / s, id: q.id }));
    const cx = p.reduce((a, q) => a + q.x, 0) / N, cy = p.reduce((a, q) => a + q.y, 0) / N;
    return p.map((q) => ({ x: q.x - cx, y: q.y - cy, id: q.id }));
  }
  function cloudDist(a, b, start) {
    const matched = new Array(N).fill(false); let sum = 0, i = start;
    do {
      let min = Infinity, idx = -1;
      for (let j = 0; j < N; j++) if (!matched[j]) { const d = dist(a[i], b[j]); if (d < min) { min = d; idx = j; } }
      matched[idx] = true; sum += (1 - ((i - start + N) % N) / N) * min; i = (i + 1) % N;
    } while (i !== start);
    return sum;
  }
  function match(a, b) {
    const step = Math.floor(Math.pow(N, 0.5)); let min = Infinity;
    for (let i = 0; i < N; i += step) min = Math.min(min, cloudDist(a, b, i), cloudDist(b, a, i));
    return min;
  }
  const toPts = (strokes) => strokes.flatMap((s, id) => s.map(([x, y]) => ({ x, y, id })));
  const templates = [];
  window.PDollar = {
    add(name, strokes) { templates.push({ name, pts: normalize(toPts(strokes)) }); },
    // strokes: [[[x,y],...], ...] → [{name, score(0~1)}] 높은 순
    rank(strokes) {
      const raw = toPts(strokes);
      if (raw.length < 6) return [];
      const c = normalize(raw);
      const best = {};
      for (const t of templates) { const d = match(c, t.pts); if (!(t.name in best) || d < best[t.name]) best[t.name] = d; }
      const arr = Object.entries(best).map(([name, d]) => ({ name, d }));
      const w = arr.map((r) => Math.exp(-r.d * 1.6)); const tot = w.reduce((a, b) => a + b, 0);
      return arr.map((r, i) => ({ name: r.name, score: w[i] / tot, d: r.d })).sort((a, b) => b.score - a.score);
    },
  };
})();
