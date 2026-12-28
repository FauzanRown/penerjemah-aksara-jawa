// Alih aksara berbasis aturan (bukan AI): Latin <-> aksara Jawa.
const DASAR = [
  ['ha','ꦲ'],['na','ꦤ'],['ca','ꦕ'],['ra','ꦫ'],['ka','ꦏ'],
  ['da','ꦢ'],['ta','ꦠ'],['sa','ꦱ'],['wa','ꦮ'],['la','ꦭ'],
  ['pa','ꦥ'],['dha','ꦝ'],['ja','ꦗ'],['ya','ꦪ'],['nya','ꦚ'],
  ['ma','ꦩ'],['ga','ꦒ'],['ba','ꦧ'],['tha','ꦛ'],['nga','ꦔ'],
];
const PANGKON = '\uA9C0', CECAK = '\uA981', LAYAR = '\uA982', WIGNYAN = '\uA983';
const CAKRA = '\uA9BF', PENGKAL = '\uA9BE', KERET = '\uA9BD', TARUNG = '\uA9B4';
const PA_CEREK = '\uA989', NGA_LELET = '\uA98A', TITIK_TIGA = '\uA9B3';

const KONSONAN = Object.fromEntries(DASAR.map(([l, a]) => [l.slice(0, -1), a]));
Object.assign(KONSONAN, { f: 'ꦥ' + TITIK_TIGA, v: 'ꦮ' + TITIK_TIGA, z: 'ꦗ' + TITIK_TIGA, kh: 'ꦏ' + TITIK_TIGA, q: 'ꦏ' });
const VOKAL = { a: '', i: '\uA9B6', u: '\uA9B8', 'é': '\uA9BA', 'è': '\uA9BA', e: '\uA9BC', 'ê': '\uA9BC', 'ě': '\uA9BC', o: '\uA9BA' + TARUNG };
const KODA = { ng: CECAK, r: LAYAR, h: WIGNYAN };
const TANDA_BACA = { ',': '\uA9C8', '.': '\uA9C9', ':': '\uA9C7' };

function kataKeAksara(kata) {
  const huruf = kata.replace(/x/g, 'ks').match(/ng|ny|dh|th|kh|[a-zéèêě]/g) || [];
  let hasil = '', i = 0, adaVokal = false;
  while (i < huruf.length) {
    const gugus = [];
    while (i < huruf.length && !(huruf[i] in VOKAL)) gugus.push(huruf[i++]);
    const vokal = huruf[i++]; // undefined di akhir kata
    // Penutup suku kata: -ng, -r, -h ditulis sebagai sandhangan.
    if (adaVokal && gugus.length && gugus[0] in KODA && (gugus.length > 1 || !vokal)) hasil += KODA[gugus.shift()];
    if (!vokal) { hasil += gugus.map(k => KONSONAN[k] + PANGKON).join(''); break; }
    if (!gugus.length) gugus.push('h'); // vokal tanpa konsonan menumpang pada ha
    const pepet = VOKAL[vokal] === VOKAL.e;
    let sandhangan = VOKAL[vokal], medial = '';
    if (gugus.length > 1) {
      const akhir = gugus.at(-1);
      if (akhir === 'r') { gugus.pop(); if (pepet) { medial = KERET; sandhangan = ''; } else medial = CAKRA; }
      else if (akhir === 'y') { gugus.pop(); medial = PENGKAL; }
    }
    const bentuk = gugus.map(k => KONSONAN[k]);
    if (pepet && !medial) {
      const akhir = gugus.at(-1);
      if (akhir === 'r') { bentuk[bentuk.length - 1] = PA_CEREK; sandhangan = ''; }
      if (akhir === 'l') { bentuk[bentuk.length - 1] = NGA_LELET; sandhangan = ''; }
    }
    hasil += bentuk.join(PANGKON) + medial + sandhangan;
    adaVokal = true;
  }
  return hasil;
}

function keAksara(teks, pakaiSpasi = false) {
  const potongan = teks.normalize('NFC').toLowerCase().match(/[a-zéèêě]+|\d+|\n|[^\S\n]+|./gu) || [];
  return potongan.map(p => {
    if (/^[a-zéèêě]/.test(p)) return kataKeAksara(p);
    if (/^\d/.test(p)) return '\uA9C7' + [...p].map(d => String.fromCharCode(0xA9D0 + +d)).join('') + '\uA9C7';
    if (p === '\n') return p;
    if (/^\s/.test(p)) return pakaiSpasi ? ' ' : '';
    return TANDA_BACA[p] ?? p;
  }).join('');
}

const BALIK = Object.fromEntries(DASAR.map(([l, a]) => [a, l.slice(0, -1)]));
const REKAN = { p: 'f', w: 'v', j: 'z', k: 'kh' };
const VOKAL_BALIK = { '\uA9B6': 'i', '\uA9B7': 'i', '\uA9B8': 'u', '\uA9B9': 'u', '\uA9BA': 'é', '\uA9BC': 'e' };
const KODA_BALIK = { [CECAK]: 'ng', '\uA980': 'm', [LAYAR]: 'r', [WIGNYAN]: 'h' };

function keLatin(teks) {
  const c = [...teks.normalize('NFC')];
  let hasil = '';
  for (let i = 0; i < c.length;) {
    const h = c[i];
    if (h in BALIK || h === PA_CEREK || h === NGA_LELET) {
      let k = BALIK[h] ?? (h === PA_CEREK ? 'r' : 'l');
      let v = h in BALIK ? 'a' : 'e';
      i++;
      if (c[i] === TITIK_TIGA) { k = REKAN[k] ?? k; i++; }
      if (c[i] === PANGKON) { hasil += k; i++; continue; }
      if (c[i] === CAKRA) { k += 'r'; i++; }
      else if (c[i] === PENGKAL) { k += 'y'; i++; }
      else if (c[i] === KERET) { k += 'r'; v = 'e'; i++; }
      if (c[i] in VOKAL_BALIK) {
        v = VOKAL_BALIK[c[i++]];
        if (v === 'é' && c[i] === TARUNG) { v = 'o'; i++; }
      }
      hasil += k + v;
      continue;
    }
    const kode = h.codePointAt(0);
    if (h in KODA_BALIK) hasil += KODA_BALIK[h];
    else if (kode >= 0xA9D0 && kode <= 0xA9D9) hasil += kode - 0xA9D0;
    else if (h === '\uA9C8') hasil += ', ';
    else if (h === '\uA9C9') hasil += '. ';
    else if (h === '\uA9C7') { /* pengapit angka */ }
    else hasil += h;
    i++;
  }
  return hasil.trim();
}

// Pecah teks menjadi gugus tulis: aksara + pasangan + sandhangan.
function pecahAksara(teks) {
  return teks.match(/[\uA984-\uA9B2]\uA9B3?(?:\uA9C0[\uA984-\uA9B2]\uA9B3?)*[\uA980-\uA983\uA9B4-\uA9C0]*|[\uA9D0-\uA9D9]/g) || [];
}
