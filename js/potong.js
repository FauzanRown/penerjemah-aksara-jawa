// Pemotong foto: geser, tarik sudut/sisi, putar 90 derajat, dan luruskan.
function buatPemotong(kanvas) {
  const kuas = kanvas.getContext('2d'), TEPI = 16;
  let sumber = null, pratinjau, putar = 0, miring = 0, k = { x: 0, y: 0, w: 1, h: 1 }, tarik = null;

  const sudut = () => (putar * 90 + miring) * Math.PI / 180;
  function kotakLuar() { // ukuran gambar setelah diputar
    const c = Math.abs(Math.cos(sudut())), s = Math.abs(Math.sin(sudut())), l = sumber.naturalWidth, t = sumber.naturalHeight;
    return [l * c + t * s, l * s + t * c];
  }
  function tata() {
    const [bl, bt] = kotakLuar(), l = kanvas.clientWidth, t = kanvas.clientHeight;
    const s = Math.min((l - TEPI * 2) / bl, (t - TEPI * 2) / bt);
    return { s, l: bl * s, t: bt * s, x: (l - bl * s) / 2, y: (t - bt * s) / 2 };
  }
  function gambar(konteks, citra, skala, bl, bt) {
    konteks.save();
    konteks.translate(bl * skala / 2, bt * skala / 2);
    konteks.rotate(sudut());
    const l = sumber.naturalWidth * skala, t = sumber.naturalHeight * skala;
    konteks.drawImage(citra, -l / 2, -t / 2, l, t);
    konteks.restore();
  }
  function lukis() {
    if (!sumber || !kanvas.clientWidth) return;
    const r = devicePixelRatio || 1, l = kanvas.clientWidth, t = kanvas.clientHeight;
    if (kanvas.width !== Math.round(l * r) || kanvas.height !== Math.round(t * r)) { kanvas.width = Math.round(l * r); kanvas.height = Math.round(t * r); }
    kuas.setTransform(r, 0, 0, r, 0, 0);
    kuas.fillStyle = '#1b0517'; kuas.fillRect(0, 0, l, t);
    const a = tata();
    kuas.save(); kuas.translate(a.x, a.y); gambar(kuas, pratinjau, a.s, ...kotakLuar()); kuas.restore();
    const x = a.x + k.x * a.l, y = a.y + k.y * a.t, w = k.w * a.l, h = k.h * a.t;
    kuas.fillStyle = '#1b0517b0';
    kuas.beginPath(); kuas.rect(0, 0, l, t); kuas.rect(x, y, w, h); kuas.fill('evenodd');
    kuas.strokeStyle = '#fff8'; kuas.lineWidth = 1;
    kuas.beginPath();
    for (const p of [1 / 3, 2 / 3]) { kuas.moveTo(x + w * p, y); kuas.lineTo(x + w * p, y + h); kuas.moveTo(x, y + h * p); kuas.lineTo(x + w, y + h * p); }
    kuas.stroke();
    kuas.strokeStyle = '#ffc524'; kuas.lineWidth = 3; kuas.strokeRect(x, y, w, h);
    kuas.fillStyle = '#ffc524';
    for (const px of [0, .5, 1]) for (const py of [0, .5, 1]) {
      if (px === .5 && py === .5) continue;
      kuas.beginPath(); kuas.arc(x + w * px, y + h * py, px === .5 || py === .5 ? 5 : 8, 0, 7); kuas.fill();
    }
  }
  function ubah(awal, dx, dy, sisi, a) { // dx, dy dalam pecahan
    const minL = Math.min(1, 40 / a.l), minT = Math.min(1, 40 / a.t), jepit = (v, b, c) => Math.max(b, Math.min(c, v));
    if (sisi === 'geser') return { ...awal, x: jepit(awal.x + dx, 0, 1 - awal.w), y: jepit(awal.y + dy, 0, 1 - awal.h) };
    let { x, y } = awal, x2 = x + awal.w, y2 = y + awal.h;
    if (sisi.includes('b')) x = jepit(x + dx, 0, x2 - minL);
    if (sisi.includes('t')) x2 = jepit(x2 + dx, x + minL, 1);
    if (sisi.includes('u')) y = jepit(y + dy, 0, y2 - minT);
    if (sisi.includes('s')) y2 = jepit(y2 + dy, y + minT, 1);
    return { x, y, w: x2 - x, h: y2 - y };
  }
  function kena(px, py) { // b=barat t=timur u=utara s=selatan
    const a = tata(), x = a.x + k.x * a.l, y = a.y + k.y * a.t, w = k.w * a.l, h = k.h * a.t;
    const J = Math.min(24, Math.max(12, Math.min(w, h) / 3));
    if (px < x - 24 || px > x + w + 24 || py < y - 24 || py > y + h + 24) return null;
    let s = '';
    if (py - y < J) s += 'u'; else if (y + h - py < J) s += 's';
    if (px - x < J) s += 'b'; else if (x + w - px < J) s += 't';
    return s || 'geser';
  }
  const pos = e => { const b = kanvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  const KURSOR = { geser: 'move', u: 'ns-resize', s: 'ns-resize', b: 'ew-resize', t: 'ew-resize', ub: 'nwse-resize', st: 'nwse-resize', ut: 'nesw-resize', sb: 'nesw-resize' };
  kanvas.onpointerdown = e => {
    if (!sumber || tarik || e.button) return;
    const [x, y] = pos(e), sisi = kena(x, y);
    if (!sisi) return;
    kanvas.setPointerCapture(e.pointerId);
    tarik = { id: e.pointerId, x, y, sisi, awal: k };
  };
  kanvas.onpointermove = e => {
    if (!sumber) return;
    const [x, y] = pos(e);
    if (!tarik) { kanvas.style.cursor = KURSOR[kena(x, y)] ?? 'default'; return; }
    if (tarik.id !== e.pointerId) return;
    const a = tata();
    k = ubah(tarik.awal, (x - tarik.x) / a.l, (y - tarik.y) / a.t, tarik.sisi, a);
    lukis();
  };
  kanvas.onpointerup = kanvas.onpointercancel = e => { if (tarik?.id === e.pointerId) tarik = null; };
  kanvas.onkeydown = e => {
    const g = { ArrowLeft: [-.02, 0], ArrowRight: [.02, 0], ArrowUp: [0, -.02], ArrowDown: [0, .02] }[e.key];
    if (!g || !sumber) return;
    e.preventDefault();
    k = ubah(k, ...g, e.shiftKey ? 'st' : 'geser', tata());
    lukis();
  };
  const pengamat = new ResizeObserver(lukis);
  pengamat.observe(kanvas);

  return {
    muat(citra) {
      sumber = citra;
      const s = Math.min(1, 1400 / Math.max(citra.naturalWidth, citra.naturalHeight));
      pratinjau = el('canvas');
      pratinjau.width = Math.max(1, citra.naturalWidth * s); pratinjau.height = Math.max(1, citra.naturalHeight * s);
      pratinjau.getContext('2d').drawImage(citra, 0, 0, pratinjau.width, pratinjau.height);
      this.ulang();
    },
    putar(arah) {
      putar += arah;
      k = arah > 0 ? { x: 1 - k.y - k.h, y: k.x, w: k.h, h: k.w } : { x: k.y, y: 1 - k.x - k.w, w: k.h, h: k.w };
      lukis();
    },
    miring(derajat) { miring = derajat; lukis(); },
    ulang() { putar = miring = 0; k = { x: 0, y: 0, w: 1, h: 1 }; lukis(); },
    lukis,
    hasil(maks = 1600) {
      const [bl, bt] = kotakLuar();
      const f = Math.min(1, maks / Math.max(k.w * bl, k.h * bt));
      const c = el('canvas');
      c.width = Math.max(1, Math.round(k.w * bl * f)); c.height = Math.max(1, Math.round(k.h * bt * f));
      const g = c.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      g.translate(-k.x * bl * f, -k.y * bt * f);
      gambar(g, sumber, f, bl, bt);
      return kePng(c);
    },
  };
}
