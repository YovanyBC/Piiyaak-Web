// @ts-nocheck — motor en JS puro del paquete PIIYAAK_implementacion (05_codigo/js/gramatica.js), sin cambios.
// PIIYAAK · Motor de formación de palabras (borrador)
// Basado en la descripción de la estructura de la palabra de la Gramática descriptiva básica
// del nasa yuwe (R. Nieves Oviedo, Universidad del Valle, 2018; datos principalmente de Caldono)
// y en las formas de Kwẽe Zi'j (Wila) aportadas por el equipo PIIYAAK. Los ejemplos de PIIYAAK
// son propios; el libro se usa solo como fuente de la estructura.
// Todo lo que genera es una PROPUESTA: se muestra como tal hasta que un hablante la valide.
// Sin dependencias. ES module.

const V = 'aeiouãẽĩõũëäïü';
const esVocal = c => V.includes(c);
const ngTerminaVPlano = s => esVocal(s.at(-1));
/** Termina en vocal. Cuentan como vocal la interrupta (V') y la aspirada (Vh): deh + ku → dehk. */
export const terminaEnVocal = (s, aspiradaCuenta = true) => {
  let t = s.replace(/'$/, '');
  if (aspiradaCuenta) t = t.replace(new RegExp(`([${V}])h$`), '$1');
  return t.length > 0 && esVocal(t.at(-1));
};

/* ───────── Inventario de morfemas (forma larga / forma corta tras vocal) ───────── */
export const MODOPERSONAL = {
  // [asertivo, suspensivo, interrogativo]; 3.ª persona: PD = predicación dinámica, PE = estativa
  '1s': { ASER: ['thu', 'th'], SUS: ['tka'], INTE: ['nja'] },
  '2s': { ASER: ['gu', 'g'], SUS: ['ga'], INTE: ["ga'"] },
  '3s': { PD: { ASER: ['ku', 'k'], SUS: ['ka'], INTE: ["ka'"] }, PE: { ASER: ["a'", "'"], SUS: ['na'], INTE: ["na'"] } },
  '1p': { ASER: ["tha'w"], SUS: ["tkha'w"], INTE: ["nja'w"] },
  '2p': { ASER: ["i'kwe"], SUS: ['kwe'], INTE: ["kwe'"] },
  '3p': { PD: { ASER: ['txi', 'tx'], SUS: ['txna'], INTE: ["txna'"] }, PE: { ASER: ['ta'], SUS: ['txna'], INTE: ["txna'"] } },
};
export const PERSONAS = { '1s': 'yo', '2s': 'tú', '3s': 'él / ella', '1p': 'nosotros', '2p': 'ustedes', '3p': 'ellos / ellas' };
export const MODOS = { ASER: 'afirma con certeza', SUS: 'supone o deduce', INTE: 'pregunta' };
export const FASES = {
  INT: { f: 'ç', g: 'INT', es: 'en curso (está …-ando)', pe: true, impf: true },
  EXT: { f: 'yã', g: 'EXT', es: 'ya terminado', pe: false },
  PROS: { f: 'yãwa', g: 'PROS', es: 'va a …', pe: true },
  INM: { f: 'yãwayã', g: 'INM', es: 'ya mismo va a …', pe: true },
  INCO: { f: 'çyã', g: 'INCO', es: 'empieza a …', pe: false, impf: true },
};
export const DISTANCIAS = {
  D1: { f: 'ki', es: 'hace poco', pe: false },
  D2: { f: 'ku', es: 'hace un tiempo', pe: false },
  D3: { f: 'ne', es: 'hace mucho / relato antiguo', pe: true },
};
export const VOLICION = { VOL: { f: 'wẽ', es: 'quiere …' }, DES: { f: 'wẽje', es: 'quisiera …' } };
export const DERIV_VERBO = { FACT: { f: 'ka', es: 'hacer que …' }, REF: { f: "ya'", es: 'a sí mismo' }, RECI: { f: 'puutx', es: 'mutuamente' } };
export const DERIV_NOMBRE = {
  DIM: { f: 'kwe', es: 'pequeño' }, COL: { f: "we'sx", es: 'varios (plural)' }, ADI: { f: 'pa', es: 'también' },
  SIMI: { f: "na'w", es: 'como, parecido a' }, REST: { f: 'çxa', es: 'no más, solo' },
};
export const CASOS = {
  TOP: { f: "a'", es: 'tema de la oración (sujeto)' }, OBJ: { f: "a's", es: 'objeto (a …)' }, OBJpl: { f: "txi's", es: 'objeto plural' },
  BEN: { f: 'ji', es: 'para, de (posesión)' }, SOC: { f: 'yakh', es: 'con (compañía)' }, INS: { f: 'uh', es: 'con (instrumento)' },
  INE: { f: 'te', es: 'en' }, INEh: { f: 'ka', es: 'en (horizontal)' }, INEi: { f: 'su', es: 'en (inclinado), por' },
  INEp: { f: 'khe', es: 'en (muy inclinado)' }, ALA: { f: 'na', corto: 'n', es: 'a, hacia' }, ELA: { f: 'ju', es: 'de, desde' },
};

/* ───────── Perfiles: cómo se realizan las uniones ───────── */
// general: lo que describe la gramática. wila: hipótesis de Kwẽe Zi'j a partir de formas del equipo.
export const PERFILES = {
  general: { nombre: 'Gramática general', alargarAspirada: false, factitivoCorto: false, saltilloUneVocal: false, exhortativoLargo: false },
  wila: {
    nombre: "Kwẽe Zi'j (propuesta)",
    alargarAspirada: true,     // deh + wẽ → deewẽ; yahy → yaay (deh + k → dehk se mantiene)
    factitivoCorto: true,      // ka- → k- ante raíz que empieza por consonante + vocal (Kpiiya'j)
    saltilloUneVocal: true,    // Yu' + a' → Yu'a' (sin h)
    exhortativoLargo: true,    // vocal del imperfectivo larga + k (Yaayiik «pensemos»)
    volitivoEstativo: true,    // con wẽ, la 3.ª persona toma la forma estativa (deewẽ' «quiere dormir»)
    tercerPluralEstativo: "kta'", // ellos, forma estativa (deheçkta' «dormían», relato Tupa mama)
    imperativoFusion: true,    // m + p/t/tx/ç/k → b/d/dx/z/g (Pa'j → Ba'j, Txiit → Dxiit, Çuhde → Zuhde, Kaah → Gaah)
    causativoCircunfijo: true, // k- + raíz larga + 'j (Kpiiya'j, Kfxi'ze'j); raíz con vocal inicial: k- + raíz larga + ' (Kiisa')
    prohibitivoSinAspirada: true, // Sxihka → Sxikanu
    casos: { INE: { f: 't' }, OBJ: { f: "sa'" }, ADI: { f: 'p' } }, // Yatt, Kuvxsa', teep (por confirmar)
    agente: 'nas',             // Piiynas (otros territorios: -sa)
    // Referencia inicial del equipo (paradigmas de wẽe «tener hambre» y u'p «estar»); tentativa.
    personas: { '1s': ['th'], '2s': ['g'], '1p': ["tha'w"], '2p': ["i'w"], '3p': { PD: ['ç'], PE: ["ta'"] } },
    imperfectivoSaltillo: true, // uwe'th, ũ'wẽ'th, piiya'th (yo agarro / como / aprendo)
    nasalContagio: true,       // tras raíz con vocal nasal, -tha'w y -ta' se vuelven nasales (wẽethã'w, wẽetã'; u'ptha'w)
    descriptivoACompleto: true, // verbos descriptivos (ser, estar, tener, saber, tener hambre): -a' completo (wẽea', jiia')
    hiatoSinH: true,           // dos vocales distintas se juntan sin h (wẽei'w, wẽemeei'w)
    negacionLarga: true,       // -mee en todas las personas (wẽemeet, wẽemeeg) salvo él con -a' (wẽeme')
    pasado: "ku'",             // pasado (ayer): wẽeku't, wẽeku'g, wẽekuk; nosotros -k; ustedes -ku'w; ellos -ku (wẽekthã'w, wẽekuç)
    futuro: { base: 'je', marca: "'n", personas: { '1s': '', '2s': "i'g", '3s': '', '1p': "kha'w", '2p': "i'w", '3p': '' } },
  },
};

/* ───────── Unión de morfemas ───────── */
function unir(base, m, perfil, reglas) {
  let f = m.f;
  // La aspirada (Vh) cuenta como vocal para sufijos que empiezan por consonante (deh + ku → dehk),
  // no para los que empiezan por vocal (yuh + a' → yuha').
  if (m.corto && terminaEnVocal(base, !esVocal(m.f[0]))) { f = m.corto; reglas.add('Tras vocal, el sufijo toma su forma corta (-thu → -th, -ku → -k, -a\' → -\').'); }
  if (f && esVocal(f[0]) && base) {
    const ult = base.at(-1);
    if (ult === "'") {
      if (!perfil.saltilloUneVocal) { f = 'h' + f; reglas.add("Tras vocal interrupta (V') se intercala h antes de vocal."); }
      else reglas.add("En Kwẽe Zi'j la vocal se une tras el saltillo sin h (Yu'a').");
    } else if (esVocal(ult)) {
      if (ult === f[0]) { f = f.slice(1); reglas.add('Dos vocales iguales seguidas se funden en una.'); }
      else if (perfil.hiatoSinH) { reglas.add("En Kwẽe Zi'j dos vocales distintas se juntan sin h (wẽei'w)."); }
      else { f = 'h' + f; reglas.add('Entre dos vocales distintas puede aparecer h (regla por confirmar en cada caso).'); }
    }
  }
  return base + f;
}

/** Arma una palabra verbal (o predicativa) a partir de una raíz y sus rasgos. */
export function formarVerbo(o, perfilId = 'general') {
  const P = PERFILES[perfilId];
  const reglas = new Set(), avisos = [];
  const raiz = o.raiz.toLowerCase().replace(/[’´]/g, "'");
  const M = [];  // morfemas en orden: {f, corto?, g}
  const modo = o.modo || 'decl';   // decl | IMP | PROH | EXH | INCI | FUT

  if (o.der === 'FACT' && P.causativoCircunfijo) {
    const larga = (o.larga || '').toLowerCase();
    if (!larga) avisos.push('Falta la forma larga de la raíz (la que aparece al agregar piezas: piiy → piiya, fxi\'z → fxi\'ze).');
    const base = larga || raiz;
    const vocalInicial = esVocal(base[0]);
    M.push({ f: 'k', g: 'FACT' }); M.push({ f: base, g: 'RAÍZ' }); M.push({ f: vocalInicial ? "'" : "'j", g: 'FACT' });
    reglas.add(vocalInicial ? "Hacer que…: k- + raíz larga + ' (Kiisa')." : "Hacer que…: k- + raíz larga + 'j (Kpiiya'j, Kfxi'ze'j).");
    if (o.nominal) { M.push({ f: P.agente, g: 'NOM' }); }
    avisos.push('La conjugación de las formas con «hacer que…» todavía no está documentada; se muestra la forma base.');
    return cerrar(M, P, reglas, avisos, { ...o, sinAlargar: true });
  }
  if (o.der) {
    const d = DERIV_VERBO[o.der];
    let f = d.f;
    if (o.der === 'FACT' && P.factitivoCorto && /^[^aeiouãẽĩõũ'][aeiouãẽĩõũ]/.test(raiz)) { f = 'k'; reglas.add('El factitivo ka- pierde la vocal ante raíz que empieza por consonante y vocal.'); }
    M.push({ f, g: o.der });
  }
  if (modo === 'IMP') {
    if (P.imperativoFusion) {
      const FUS = [['tx', 'dx'], ['px', 'bx'], ['kx', 'gx'], ['çx', 'zx'], ['ç', 'z'], ['p', 'b'], ['t', 'd'], ['k', 'g']];
      const hit = FUS.find(([a]) => raiz.startsWith(a) && !raiz.startsWith(a + 'h'));
      if (esVocal(raiz[0])) { M.push({ f: 'm', g: 'IMP' }); M.push({ f: raiz, g: 'RAÍZ' }); reglas.add('Verbo que empieza por vocal: se antepone m- (Aph → Maph, Ezee → Mezee).'); }
      else if (hit) { M.push({ f: hit[1] + raiz.slice(hit[0].length), g: 'IMP+RAÍZ' }); reglas.add(`La m- del imperativo se funde con la consonante inicial: ${hit[0]} → ${hit[1]} (Pa'j → Ba'j, Txiit → Dxiit, Çuhde → Zuhde, Kaah → Gaah).`); }
      else if (raiz.startsWith('b')) { M.push({ f: raiz.replace(new RegExp(`([${V}])`), '$1$1'), g: 'IMP+RAÍZ' }); reglas.add('Si empieza por b, se alarga la primera vocal (Bele → Beele).'); }
      else { M.push({ f: 'm', g: 'IMP' }); M.push({ f: raiz, g: 'RAÍZ' }); reglas.add('Con otras consonantes se antepone m- (Deewuu → Mdeewuu).'); if (!/^(d)/.test(raiz)) avisos.push('Todavía no hay ejemplos de imperativo con esta consonante inicial.'); }
    } else {
      M.push({ f: 'm', g: 'IMP' }); M.push({ f: raiz, g: 'RAÍZ' });
    }
    if (o.plural) M.push({ f: 'we', g: 'IMP.PL' });
    return cerrar(M, P, reglas, avisos, { ...o, sinAlargar: true });
  }
  M.push({ f: raiz, g: 'RAÍZ' });
  if (modo === 'PROH') {
    if (P.prohibitivoSinAspirada && new RegExp(`[${V}]h[^${V}]`).test(raiz)) { M[M.length - 1].f = raiz.replace(new RegExp(`([${V}])h(?=[^${V}])`), '$1'); reglas.add('Ante -nu, la vocal aspirada de la raíz pierde la h (Sxihka → Sxikanu).'); }
    const r0 = M[M.length - 1];
    if (P.prohibitivoSinAspirada && new RegExp(`([${V}])h$`).test(r0.f)) { r0.f = r0.f.replace(new RegExp(`([${V}])h$`), '$1$1'); M.push({ f: 'nuu', g: 'PROH' }); reglas.add('Raíz que termina en vocal aspirada: la vocal se alarga y queda -nuu (Deh → Deenuu).'); return cerrar(M, P, reglas, avisos, { ...o, sinAlargar: true }); }
    M.push({ f: 'nu', g: 'PROH' }); return cerrar(M, P, reglas, avisos, { ...o, sinAlargar: true });
  }
  if (modo === 'SEC') { M.push({ f: 'çx', g: 'SEC' }); reglas.add('-çx: habiendo hecho algo antes (Ũ\'çx …).'); return cerrar(M, P, reglas, avisos, o); }
  if (modo === 'INCI') { M.push({ f: "ya'", g: 'INCI' }); return cerrar(M, P, reglas, avisos, o); }

  if (o.vol) M.push({ f: VOLICION[o.vol].f, g: o.vol });

  // aspecto obligatorio
  const fase = o.fase ? FASES[o.fase] : null;
  let asp = o.aspecto || 'AOR';
  if (fase?.impf || modo === 'EXH' || modo === 'FUT') asp = 'IMPF';
  if (asp === 'IMPF') {
    let v = o.impf;
    if (!v && /(x|y)$/.test(raiz)) { v = 'i'; reglas.add('Si la raíz termina en consonante palatalizada o en y, el imperfectivo es i (Yahy → Yaayiik).'); }
    if (!v) { avisos.push('Falta la vocal del imperfectivo de esta raíz (cada raíz tiene la suya). Se muestra como V.'); v = 'V'; }
    if (modo === 'EXH' && P.exhortativoLargo && v !== 'V') { v = v + v; reglas.add("En Kwẽe Zi'j, el exhortativo alarga la vocal del imperfectivo (Yaayiik)."); }
    M.push({ f: v, g: 'IMPF' });
  } else M.push({ f: '', g: 'AOR', cero: true });

  if (fase) M.push({ f: fase.f, g: fase.g });
  if (o.neg) M.push({ f: 'me', g: 'NEG' });
  const dist = o.dist ? DISTANCIAS[o.dist] : null;
  const pers0 = o.persona || '3s';
  if (dist) {
    let f = dist.f;
    if (o.dist === 'D2' && P.pasado) { f = pers0 === '1p' ? 'k' : (pers0 === '3p' || pers0 === '3s') ? 'ku' : P.pasado; reglas.add("Pasado (ayer, hace un tiempo): -ku' + persona (wẽeku't); él -kuk, nosotros -ktha'w, ustedes -ku'w, ellos -kuç."); }
    if (o.dist === 'D2' && P.pasado && o.estativo && o.impf && !o.continuo && !o.neg && !fase && !ngTerminaVPlano(raiz)) {
      M.push({ f: o.impf, g: 'IMPF' }); reglas.add("Verbo descriptivo que termina en consonante: en pasado aparece su vocal (u'p → u'pukuk, u'puku'th); con -yu' no (u'pku'thyu'). Por confirmar con más verbos.");
    }
    M.push({ f, g: o.dist });
  }

  if (modo === 'EXH') {
    M.push(P.exhortativoLargo ? { f: 'k', g: 'EXH' } : { f: 'ka', g: 'EXH' });
    return cerrar(M, P, reglas, avisos, o);
  }
  if (modo === 'FUT') {
    if (P.futuro) {
      const pf = o.persona || '1s';
      const r = M.find(m => m.g === 'RAÍZ'); if (!o.neg) { const b = c => c.normalize('NFD')[0]; const a2 = r.f.slice(-2); if (a2.length === 2 && esVocal(a2[0]) && esVocal(a2[1]) && b(a2[0]) === b(a2[1])) r.f = r.f.slice(0, -1); }
      const i = M.findIndex(m => m.g === 'IMPF'); if (i >= 0) M.splice(i, 1);
      if (o.neg) {
        const neg = M.find(m => m.g === 'NEG'); if (neg) neg.f = pf === '1s' ? 'me' : 'mee';
        M.push({ f: pf === '1s' ? "'n" : pf === '3p' ? 'çn' : 'n', g: 'FUT' });
      } else {
        const rf = M.find(m => m.g === 'RAÍZ').f; const tv = esVocal(rf.at(-1));
        M.push({ f: tv ? P.futuro.base : P.futuro.base.slice(1), g: 'FUT' }); if (!tv) reglas.add("Tras consonante el futuro no lleva j (deh → dehe'n); tras vocal sí (wẽ → wẽje'n)."); M.push({ f: pf === '3p' ? 'çn' : P.futuro.marca, g: 'FUT' });
      }
      const ps = P.futuro.personas[pf]; if (ps) M.push({ f: ps, g: pf.toUpperCase() });
      reglas.add("Futuro: -je'n + persona (wẽje'n, wẽje'ni'g, wẽje'nkha'w); en negativo -me'n / -meen… (referencia inicial).");
      return cerrar(M, P, reglas, avisos, { ...o, sinAlargar: true });
    }
    M.push({ f: "'n", g: '1SG.FUT' }); return cerrar(M, P, reglas, avisos, o);
  }

  // modopersonal
  const pers = o.persona || '3s', md = o.modoConoc || 'ASER';
  let par;
  if (pers === '3s' || pers === '3p') {
    let pe;
    if (dist) pe = dist.pe;
    else if (fase) pe = fase.pe;
    else if (o.vol && P.volitivoEstativo) { pe = true; reglas.add("En Kwẽe Zi'j, con wẽ («querer») la 3.ª persona toma la forma estativa (deewẽ')."); }
    else pe = !!o.estativo && asp === 'AOR';
    if (o.clase === 'N' || o.nominal) pe = true;
    par = MODOPERSONAL[pers][pe ? 'PE' : 'PD'][md];

    reglas.add(pe ? 'Tercera persona con predicación estativa (es, está, tiene, va a…).' : 'Tercera persona con predicación dinámica (acción).');
  } else par = MODOPERSONAL[pers][md];
  if (P.personas && md === 'ASER' && P.personas[pers]) {
    const w = P.personas[pers];
    if (Array.isArray(w)) par = w;
    else if (pers === '3p') {
      const pe3 = par === MODOPERSONAL['3p'].PE.ASER || par[0] === "kta'";
      par = pe3 ? (M.at(-1).g === 'INT' ? ["kta'"] : w.PE) : w.PD;
    }
    if (P.nasalContagio && (pers === '1p' || (pers === '3p' && par[0] === "ta'")) && /\u0303/.test(raiz.normalize('NFD'))) {
      par = [par[0].replace('a', 'ã')]; reglas.add("La nasal de la raíz se contagia: -tha'w → -thã'w, -ta' → -tã' (wẽethã'w).");
    }
    if (o.dist === 'D2' && pers === '2p' && P.pasado) par = ['w'];
    reglas.add("Persona en Kwẽe Zi'j: yo -t, tú -g, nosotros -tha'w, ustedes -i'w, ellos -ta' (tentativo).");
  }
  if (P.descriptivoACompleto && pers === '3s' && o.estativo && !o.nominal && o.clase !== 'N' && !o.vol && !o.neg && par[0] === "a'" && !dist) {
    par = ["a'"]; reglas.add("Verbo descriptivo: en presente de él / ella lleva -a' completo (wẽea', jiia', u'pa').");
  }
  if (o.neg && P.negacionLarga) {
    const neg = M.find(m => m.g === 'NEG');
    if (neg && !(pers === '3s' && par[0] === "a'")) { neg.f = 'mee'; reglas.add('La negación se alarga (-mee) en todas las personas salvo él con -a\': wẽemeet, wẽemeeg, wẽeme\'.'); }
  }
  if (P.imperfectivoSaltillo && asp === 'IMPF' && pers === '1s' && !fase && !o.neg && !dist && M.at(-1).g === 'IMPF') {
    M.at(-1).f += "'"; reglas.add("Yo + imperfectivo (lo que hago siempre): saltillo antes de -th (uwe'th «yo agarro»; uweth «acabo de agarrar»). Por confirmar.");
  }
  M.push({ f: par[0], corto: par[1], g: `${pers.toUpperCase()}.${md}` });
  if (o.continuo) { M.push({ f: "yu'", g: 'CONT' }); reglas.add("-yu' al final: en curso en el pasado (estaba, tenía): upyu', wẽeku'tyu' (referencia inicial)."); }
  return cerrar(M, P, reglas, avisos, o);
}

/** Arma un nombre: raíz + derivación + caso, o nombre predicativo («es casa», «soy gente»). */
export function formarNombre(o, perfilId = 'general') {
  const P = PERFILES[perfilId];
  const reglas = new Set(), avisos = [];
  const M = [{ f: o.raiz.replace(/[’´]/g, "'"), g: 'RAÍZ' }];
  if (o.clase === 'V' || o.clase === 'Q') {
    const ag = P.agente || 'sa';
    M.push({ f: ag, g: 'NOM' }); reglas.add(`Raíces verbales y de cualidad necesitan -${ag} («el que …») para funcionar como nombre${P.agente ? ' (Piiynas)' : ''}.`);
  }
  for (const d of o.der || []) M.push({ f: (d === 'ADI' && P.casos?.ADI) ? P.casos.ADI.f : DERIV_NOMBRE[d].f, g: d });
  if (o.caso) {
    const c = (P.casos && P.casos[o.caso]) || CASOS[o.caso];
    if (P.casos && P.casos[o.caso]) reglas.add(`En Kwẽe Zi'j: -${c.f} (${({ INE: 'Yatt, en la casa', OBJ: "Kuvxsa', a la flauta", ADI: 'teep, ahí también' })[o.caso]}). Por confirmar con más palabras.`);
    M.push({ f: c.f, corto: c.corto, g: o.caso });
  }
  else if (o.persona) return formarVerbo({ ...o, raiz: M.map(m => m.f).join(''), nominal: true, der: null }, perfilId);
  return cerrar(M, P, reglas, avisos, o);
}

function cerrar(M, P, reglas, avisos, o) {
  let forma = '';
  for (const m of M) forma = m.cero ? forma : unir(forma, m, P, reglas);
  if (P.alargarAspirada && !o.sinAlargar) {
    const antes = forma;
    forma = forma.replace(new RegExp(`([${V}])h(?=[wny][${V}])`, 'g'), '$1$1');
    if (forma !== antes) reglas.add('Vocal aspirada ante w, n o y + vocal se vuelve larga (deh → deewẽ, yahy → yaay); ante k, t o m se mantiene (dehku\'t, dehmeet).');
  }
  forma = forma.charAt(0).toUpperCase() + forma.slice(1);
  return { forma, morfemas: M.map(m => ({ f: m.cero ? 'ø' : m.f, g: m.g })), reglas: [...reglas], avisos };
}

/** Glosa interlineal: «deh-wẽ-ø-a'» / «dormir-VOL-AOR-3S.ASER». */
export const glosa = (r, significado) => ({
  segmentos: r.morfemas.map(m => m.f).join('-'),
  etiquetas: r.morfemas.map(m => (m.g === 'RAÍZ' ? significado : m.g)).join('-'),
});
