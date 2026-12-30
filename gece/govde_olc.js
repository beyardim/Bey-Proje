// Sembol gövdesinin (anahtarın dairesi, prizin kavisi) üstünden geçen linye sayısı (gece 2026-12-31). Kullanım: require('./gece/govde_olc.js')(K, E, pl)
module.exports = (K, E, pl) => {
  const H = E.filter(e => e.t === 'L' && e.k === 'TP_LINYE' && !e.ince && !e.arkParca), kes = (a, b, c, d) => { const x = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return x(a, b, c) * x(a, b, d) < -1e-9 && x(c, d, a) * x(c, d, b) < -1e-9; }, uz = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1e-9, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)); return Math.hypot(a[0] + dx * t - p[0], a[1] + dy * t - p[1]); };
  const S = {}; E.forEach(e => { if (e.k !== 'TP_SEMBOL') return; if (e.t === 'C' && e.r < 0.1 && e.r > 0.02) { let en = null; pl.semboller.forEach(q => { if (q.r == null || (K.TUR[q.t] || {}).g !== 'anahtar') return; const d = Math.hypot(q.x - e.x, q.y - e.y); if (d < 1 && (!en || d < en.d)) en = { d, q }; }); if (en && H.some(h => uz([e.x, e.y], [h.x1, h.y1], [h.x2, h.y2]) < e.r)) S[e.x.toFixed(2) + ',' + e.y.toFixed(2)] = 1; } });
  return Object.keys(S).length;
};
