/**
 * Los sufijos y prefijos de un territorio a otro: Kwẽe Zi'j (reglas del equipo
 * PIIYAAK), Uswal Çxhab / Caldono (R. Nieves Oviedo, «Gramática descriptiva
 * básica del nasa yuwe», 2018) y Tierradentro (ejemplos del Diccionario Nasa
 * Yuwe – Castellano, 2005). Ninguno es «el correcto»: son formas de decir lo
 * mismo según el territorio.
 *
 * Donde Tierradentro no tiene ejemplo propio se usa la forma de Caldono, por
 * cercanía, y se dice. Si un hablante dice otra cosa, vale lo que dice.
 */

export type Celda = {
  forma: string
  /** Forma tras vocal (um-thu / wete-th). */
  corta?: string
  ejemplo?: string
  /** Página de la fuente. */
  pag?: string
}
export type TerritorioGramatica = "wila" | "caldono" | "tierradentro"
export type Equivalencia = {
  id: string
  grupo: "persona" | "tiempo" | "fase" | "voluntad" | "negacion" | "modo" | "derivacion-verbo" | "derivacion-nombre" | "caso"
  significado: string
  /** «grupo|rasgo» de la tabla Morfema que corresponden a esta fila. */
  claves: string[]
  wila: Celda | null
  caldono: Celda | null
  tierradentro: Celda | null
  nota?: string
}

const c = (forma: string, corta?: string, ejemplo?: string, pag?: string): Celda => ({ forma, corta, ejemplo, pag })

export const EQUIVALENCIAS: Equivalencia[] = [
  // Persona
  { id: "yo", grupo: "persona", significado: "yo", claves: ["persona|1S.ASER"], wila: c("th", undefined, "Dehth — acabo de dormir"), caldono: c("thu", "th", "umthu — tejí", "87"), tierradentro: c("thu", undefined, "yu' awuçthu — estoy vaciando agua", "22"), nota: "En el diccionario de Tierradentro también aparece -th (yuhth, vengo; wẽjçth, quiero)." },
  { id: "tu", grupo: "persona", significado: "tú", claves: ["persona|2S.ASER"], wila: c("g", undefined, "Uweg — acabas de agarrar"), caldono: c("gu", "g", "walag — creciste", "87"), tierradentro: c("gu", "g", "açxame yuuçgu — no lo estás haciendo bien", "14") },
  { id: "el", grupo: "persona", significado: "él / ella (acción)", claves: ["persona|3S.PD.ASER"], wila: c("k", undefined, "Dehk — acaba de dormir"), caldono: c("ku", "k", "kitek — floreció", "87"), tierradentro: c("ku", "k", "alkukwe pebeek — chilló el perrito", "16") },
  { id: "el-estado", grupo: "persona", significado: "él / ella (cómo es, dónde está)", claves: ["persona|3S.PE.ASER"], wila: c("a'", "'", "U'pa' — está"), caldono: c("a'", "'", "ũsa' — está", "88"), tierradentro: c("a'", "'", "kakwe aka' — duele el cuerpo", "31") },
  { id: "nosotros", grupo: "persona", significado: "nosotros", claves: ["persona|1P.ASER"], wila: c("tha'w", undefined, "U'ptha'w — estamos"), caldono: c("tha'w", undefined, undefined, "81"), tierradentro: null },
  { id: "ustedes", grupo: "persona", significado: "ustedes", claves: ["persona|2P", "persona|2P.ASER"], wila: c("i'w", "'w", "Dehku'w — ustedes durmieron"), caldono: c("i'kwe", undefined, undefined, "81"), tierradentro: c("i'kwe", "'kwe"), nota: "Tierradentro: propuesta del equipo por confirmar (Dehku'kwe — ustedes durmieron). El diccionario no trae un ejemplo." },
  { id: "ellos", grupo: "persona", significado: "ellos / ellas (acción)", claves: ["persona|3P", "persona|3P.PD.ASER"], wila: c("ç", undefined, "Dehe'ç — duermen"), caldono: c("txi", "tx", "açxakitx — se calentaron", "96"), tierradentro: c("tx", undefined, "pwesa'jxa' kiite'tx — comienzan a jugar", "51") },
  { id: "ellos-estado", grupo: "persona", significado: "ellos / ellas (cómo son, dónde están)", claves: ["persona|3P-DESC", "persona|3P.PE.ASER"], wila: c("ta'", undefined, "U'pta' — están"), caldono: c("ta", undefined, undefined, "81"), tierradentro: c("ta'", undefined, "kũh abta' — son varios surcos", "16") },
  { id: "pregunta-ustedes", grupo: "persona", significado: "ustedes (pregunta)", claves: ["persona|2P.INTE"], wila: null, caldono: c("kwe'", undefined, undefined, "81"), tierradentro: c("kwe'", undefined, "¿uuçmekwe'? — ¿cómo están?", "180") },
  { id: "pregunta-tu", grupo: "persona", significado: "tú (pregunta)", claves: ["persona|2S.INTE"], wila: null, caldono: c("ga'", undefined, "yuhuga' — ¿vienes?", "82"), tierradentro: null },
  { id: "pregunta-el", grupo: "persona", significado: "él / ella (pregunta)", claves: ["persona|3S.PE.INTE", "persona|3S.PD.INTE"], wila: null, caldono: c("na' / ka'", undefined, "ũsna' — ¿está?", "96"), tierradentro: null },
  { id: "suponer", grupo: "persona", significado: "suponer: parece que yo…, tú…, él…", claves: ["persona|1S.SUS", "persona|2S.SUS", "persona|3S.PD.SUS", "persona|3S.PE.SUS", "persona|1P.SUS", "persona|2P.SUS", "persona|3P.PD.SUS", "persona|3P.PE.SUS"], wila: null, caldono: c("tka, ga, ka / na, tkha'w, kwe, txna", undefined, undefined, "81"), tierradentro: null },

  // Tiempo
  { id: "presente", grupo: "tiempo", significado: "lo hace (presente)", claves: ["tiempo|PRES"], wila: c("'", undefined, "Dehe'th — duermo"), caldono: c("", undefined, "umuth — tejo", "87"), tierradentro: c("'", undefined, "avxi'k — él escupe", "21"), nota: "Kwẽe Zi'j y Tierradentro: vocal propia + saltillo. En Caldono la vocal sola ya dice que lo hace." },
  { id: "reciente", grupo: "tiempo", significado: "hace poco", claves: ["tiempo|REC", "tiempo|D1"], wila: c("txi'", undefined, "Dehtxi'th — dormí"), caldono: c("ki", undefined, "umkith — tejí hace poco", "95"), tierradentro: null, nota: "Por estudiar." },
  { id: "lejano", grupo: "tiempo", significado: "hace días, hace tiempo", claves: ["tiempo|PAS", "tiempo|D2"], wila: c("ku'", undefined, "Dehku'th — dormí"), caldono: c("ku", undefined, "umkuth — tejí hace varios días", "95"), tierradentro: null, nota: "Por estudiar." },
  { id: "relato", grupo: "tiempo", significado: "hace mucho (relatos antiguos)", claves: ["tiempo|D3"], wila: null, caldono: c("ne", undefined, "putawẽnetka — debí haber olido", "95"), tierradentro: null },
  { id: "futuro", grupo: "tiempo", significado: "futuro: lo haré", claves: ["tiempo|FUT"], wila: c("je … 'n"), caldono: c("'n", undefined, "umu'n — tejeré (solo «yo»)", "83"), tierradentro: c("'jna'w", undefined, "pu'çxhi'jna'w — ayudaremos (nosotros)", "43"), nota: "El libro solo trae «yo». El diccionario de Tierradentro trae «nosotros». Por estudiar juntos." },

  // Fase
  { id: "proceso", grupo: "fase", significado: "lo está haciendo ahora", claves: ["fase|PROC", "fase|INT"], wila: c("ç", undefined, "Thẽguuçth — estoy mirando"), caldono: c("ç", undefined, "umuça' — está tejiendo", "92"), tierradentro: c("ç", undefined, "wa'ta atxajaça' — está poniendo la montura", "20"), nota: "Él / ella lleva -a' después de -ç: piiyaaça', umuça', atxajaça'. En Kwẽe Zi'j es lo que se está viendo; si no se vio y ya pasó, piiyaaçk." },
  { id: "posicion", grupo: "fase", significado: "haciendo (-ndo)", claves: ["fase|GER"], wila: c("n", undefined, "Dehn ũsth — ya estoy durmiendo"), caldono: c("na", "n", "umna u'pa' — está tejiendo", "98"), tierradentro: c("na", "n", "mutxi ahna pe'tek — amaneció cocinando el mote", "15") },
  { id: "terminado", grupo: "fase", significado: "ya lo terminó", claves: ["fase|EXT"], wila: null, caldono: c("yã", undefined, "umyãk — ya tejió", "92"), tierradentro: null },
  { id: "va-a", grupo: "fase", significado: "va a hacerlo", claves: ["fase|PROS"], wila: null, caldono: c("yãwa", undefined, "umyãwa' — va a tejer", "91"), tierradentro: null },
  { id: "ya-mismo", grupo: "fase", significado: "ya mismo va a hacerlo", claves: ["fase|INM"], wila: null, caldono: c("yãwayã", undefined, "umyãwayã' — ya no más va a tejer", "92"), tierradentro: null },
  { id: "empieza", grupo: "fase", significado: "empieza a hacerlo", claves: ["fase|INCO"], wila: null, caldono: c("çyã", undefined, "umuçyãk — empieza a tejer", "92"), tierradentro: null },
  { id: "hecho", grupo: "fase", significado: "ya hecho (tejido, cosido)", claves: [], wila: null, caldono: c("nxi", undefined, "umnxi — tejido", "93"), tierradentro: c("ni", undefined, "athni — vestido", "20") },
  { id: "todavia", grupo: "fase", significado: "todavía, aún, desde", claves: ["fase|AUN"], wila: c("ii", undefined, "Anxiith — todavía soy yo"), caldono: null, tierradentro: null },
  { id: "estaba", grupo: "fase", significado: "en curso en el pasado", claves: ["fase|CONT"], wila: c("yu'"), caldono: null, tierradentro: null },

  // Querer y negar
  { id: "querer", grupo: "voluntad", significado: "querer hacerlo", claves: ["voluntad|VOL"], wila: c("wẽe", undefined, "Thẽgwẽeth — quiero mirar"), caldono: c("wẽ", undefined, "umwẽth — quiero tejer", "89"), tierradentro: c("wẽe", undefined, "wẽje-, wẽe- — querer, desear", "195") },
  { id: "quisiera", grupo: "voluntad", significado: "quisiera", claves: ["voluntad|DES"], wila: null, caldono: c("wẽje", undefined, "ĩkhewẽjeth — quisiera tragar", "89"), tierradentro: c("wẽj", undefined, "pu'çxh wẽjçth — quiero ayudarles", "195") },
  { id: "no", grupo: "negacion", significado: "no", claves: ["negacion|NEG"], wila: c("mee", undefined, "Dehmeeku'th — no dormí"), caldono: c("me", undefined, "ummekith — no he tejido", "95"), tierradentro: c("me", undefined, "ãjamet — no pude", "24") },
  { id: "no-el", grupo: "negacion", significado: "no (él / ella)", claves: ["negacion|NEG-3S"], wila: c("me'", undefined, "U'pme' — no está"), caldono: c("me'", undefined, undefined, "97"), tierradentro: c("me'", undefined, "wẽt kaau'ju'ju'çme' — no lo deja andar tranquilo", "42") },

  // Órdenes
  { id: "orden", grupo: "modo", significado: "orden: ¡hazlo!", claves: ["modo|IMP"], wila: c("m-"), caldono: c("m-", undefined, "mweçxa — ¡bese!", "86"), tierradentro: c("m-", undefined, "kmisa's math — ponte la camisa", "19") },
  { id: "orden-ustedes", grupo: "modo", significado: "orden a varios: ¡háganlo!", claves: [], wila: null, caldono: c("m- … we", undefined, "mku'jwe — ¡bailen!", "85"), tierradentro: c("m- … we", undefined, "me'newe — ¡lloren ustedes!", "110") },
  { id: "prohibir", grupo: "modo", significado: "no lo hagas", claves: ["modo|PROH"], wila: c("nu"), caldono: c("nu", undefined, "wuwunu — ¡no corra!", "85"), tierradentro: c("nu", undefined, "avxnu — no escupa", "21") },
  { id: "invitar", grupo: "modo", significado: "invitación: hagámoslo", claves: ["modo|EXH"], wila: c("uuk / iik / aak"), caldono: c("ka", undefined, "we'weka — hablemos", "85"), tierradentro: c("ka", undefined, "mehka — camine, vamos", "108") },
  { id: "pues", grupo: "modo", significado: "pues (refuerza lo dicho)", claves: ["modo|PUES"], wila: c("tx", undefined, "Dehe'thtx — pues duermo"), caldono: null, tierradentro: null },
  { id: "de-pronto", grupo: "modo", significado: "de pronto, como que", claves: [], wila: null, caldono: c("kxi", undefined, "umkukxi — como que ella tejió", "89"), tierradentro: null },
  { id: "ciertamente", grupo: "modo", significado: "ciertamente, de verdad", claves: [], wila: null, caldono: null, tierradentro: c("dxih", undefined, "tata uudxihk — ciertamente murió papá", "75") },

  // Cambian el verbo
  { id: "para", grupo: "derivacion-verbo", significado: "para hacerlo, a hacerlo", claves: ["derivacion-verbo|FIN"], wila: c("ya'", undefined, "pweese'jya' — a jugar"), caldono: c("ya'", undefined, "ezya' — a pescar", "133"), tierradentro: c("ya'", undefined, "dehya' ãjamet — no pude dormir", "24") },
  { id: "hay-que", grupo: "derivacion-verbo", significado: "es para…, hay que…", claves: [], wila: null, caldono: null, tierradentro: c("wa'ja'", undefined, "skuutxh adxi'jwa'ja' — es para secar el trigo", "17") },
  { id: "hacer-que", grupo: "derivacion-verbo", significado: "hacer que otro lo haga", claves: ["derivacion-verbo|FACT"], wila: c("k- … 'j"), caldono: c("ka-", undefined, "kapembek — lo hizo llorar", "50"), tierradentro: c("ka- / k- … 'j", undefined, "ka'ne'j- — hacer llorar", "36"), nota: "Tierradentro se parece aquí más a Kwẽe Zi'j: empieza con k- y termina en -'j." },
  { id: "a-si", grupo: "derivacion-verbo", significado: "a sí mismo", claves: ["derivacion-verbo|REF"], wila: null, caldono: c("ya'-", undefined, undefined, "68"), tierradentro: null },
  { id: "entre-si", grupo: "derivacion-verbo", significado: "uno al otro", claves: ["derivacion-verbo|RECI"], wila: null, caldono: c("puutx- / puukx-", undefined, undefined, "68"), tierradentro: c("puutx", undefined, "puutx we'we- — conversar", "145") },

  // Con nombres
  { id: "el-que", grupo: "derivacion-nombre", significado: "el que lo hace", claves: ["derivacion-nombre|NOM"], wila: c("nas", undefined, "ku'jnas — bailarín"), caldono: c("sa", undefined, "mjisa — trabajador", "84"), tierradentro: c("sa", undefined, "ku'jsa — bailarín", "63") },
  { id: "tambien", grupo: "derivacion-nombre", significado: "también", claves: ["derivacion-nombre|ADI"], wila: c("p"), caldono: c("wa", undefined, undefined, "67"), tierradentro: c("pa", undefined, undefined, "123") },
  { id: "pequeno", grupo: "derivacion-nombre", significado: "pequeño", claves: ["derivacion-nombre|DIM"], wila: c("kwe"), caldono: c("kwe"), tierradentro: c("kwe", undefined, "alkukwe — perrito", "16") },
  { id: "varios", grupo: "derivacion-nombre", significado: "varios", claves: ["derivacion-nombre|COL"], wila: c("we'sx", undefined, "luuçxwe'sx — los niños"), caldono: c("we'sx", undefined, undefined, "81"), tierradentro: c("we'sx", undefined, "kavxilduwe'sx — los cabildantes", "31") },
  { id: "como", grupo: "derivacion-nombre", significado: "como, parecido a", claves: ["derivacion-nombre|SIMI"], wila: null, caldono: c("na'w", undefined, "piçna'w — como varón", "67"), tierradentro: null },
  { id: "solo", grupo: "derivacion-nombre", significado: "no más, solo", claves: ["derivacion-nombre|REST"], wila: null, caldono: c("çxa", undefined, "nxaçxa — yuca no más", "68"), tierradentro: null },

  // Lugar y relación
  { id: "tema", grupo: "caso", significado: "de quién se habla", claves: ["caso|TOP"], wila: c("a'", "'", "Yata' wula' — la casa es grande"), caldono: c("a'", "'", undefined, "96"), tierradentro: c("a'", "'", "paala' yu'as peeawu'k — el sacerdote unge con agua", "133") },
  { id: "objeto", grupo: "caso", significado: "a quién, a qué", claves: ["caso|OBJ"], wila: c("sa'"), caldono: c("a's", "'s", undefined, "100"), tierradentro: c("a's", "'s", "vxiitxa's math — tranque la puerta", "19") },
  { id: "en", grupo: "caso", significado: "en", claves: ["caso|INE"], wila: c("t", undefined, "yatku'th — yo solía estar en la casa"), caldono: c("te", undefined, "yatte dehk — durmió en la casa", "65"), tierradentro: c("te", undefined, "belxte — en el pañal", "29") },
  { id: "hacia", grupo: "caso", significado: "hacia", claves: ["caso|ALA"], wila: null, caldono: c("na", "n", "yatna — hacia la casa", "50"), tierradentro: null },
  { id: "desde", grupo: "caso", significado: "de, desde", claves: ["caso|ELA"], wila: null, caldono: c("ju", undefined, undefined, "100"), tierradentro: c("ju", undefined, "kakanaju yuhth — vengo de allá arriba", "31") },
  { id: "con-algo", grupo: "caso", significado: "con (una herramienta)", claves: ["caso|INS"], wila: null, caldono: c("uh", undefined, undefined, "100"), tierradentro: c("ju", undefined, "fxtũjuk pekwe — le pegó con el palo", "96") },
  { id: "con-alguien", grupo: "caso", significado: "con (alguien)", claves: ["caso|SOC"], wila: null, caldono: c("yakh", undefined, undefined, "100"), tierradentro: c("yakh", undefined, "i'kwe'sx yakh — con ustedes", "88") },
  { id: "para-alguien", grupo: "caso", significado: "para (alguien)", claves: ["caso|BEN"], wila: null, caldono: c("ji", undefined, undefined, "100"), tierradentro: c("jĩ", undefined, "i'kwe'sx jĩ — para ustedes", "88") },
]

const VOCAL = /[aeiouãẽĩõũ]$/i
/** Las personas también van cortas tras el saltillo de «lo hace»: avxi'k, no avxi'ku. */
const VOCAL_O_SALTILLO = /[aeiouãẽĩõũ]'?$/i
const porClave = new Map(EQUIVALENCIAS.flatMap((e) => e.claves.map((k) => [k, e] as const)))

/** Celda de un territorio. En Tierradentro, si falta, la de Caldono (por cercanía). */
export function celdaDe(e: Equivalencia, territorio: string): { celda: Celda; porCercania: boolean } | null {
  if (territorio === "tierradentro") {
    if (e.tierradentro) return { celda: e.tierradentro, porCercania: false }
    return e.caldono ? { celda: e.caldono, porCercania: true } : null
  }
  const celda = territorio === "wila" || territorio === "caldono" ? e[territorio] : null
  return celda ? { celda, porCercania: false } : null
}

export const tieneEquivalencias = (territorio: string) => territorio === "caldono" || territorio === "tierradentro"

/**
 * La pieza `clave` («grupo|rasgo») dicha en otro territorio, pegada a `previo`.
 * `claveAntes` es la pieza anterior. Null = no se conoce: no se inventa.
 */
export function piezaEn(clave: string, territorio: string, previo: string, claveAntes: string | null): string | null {
  const e = porClave.get(clave)
  if (!e) return null
  const r = celdaDe(e, territorio)
  if (!r) return null
  // Tras -ç (lo está haciendo): umuça', no umuçk.
  if (tieneEquivalencias(territorio) && claveAntes && porClave.get(claveAntes)?.id === "proceso") {
    if (e.id === "el") return "a'"
    if (e.id === "ellos") return celdaDe(EQUIVALENCIAS.find((x) => x.id === "ellos-estado")!, territorio)!.celda.forma
  }
  const { forma, corta } = r.celda
  // El libro no dice cómo queda -i'kwe tras vocal: en Caldono se deja sin armar.
  if (e.id === "ustedes" && corta === undefined && VOCAL_O_SALTILLO.test(previo)) return null
  // Prefijos, piezas partidas y filas con varias formas no se arman solas.
  if (/[-… /,]/.test(forma)) return null
  return corta !== undefined && (e.grupo === "persona" ? VOCAL_O_SALTILLO : VOCAL).test(previo) ? corta : forma
}

/**
 * Raíces que cambian al decir «lo hace», según el diccionario de Tierradentro
 * (aph-, aphaa-). Las demás conservan la vocal del ejemplo.
 */
export const TEMA_TIERRADENTRO: Record<string, string> = {
  aph: "aphaa", // cerrar, pág 18
  uwe: "uwee", // agarrar, pág 179
  piya: "piyaa", // aprender, pág 137
  uh: "uha", // sembrar, pág 175
  sxihka: "sxika", // reír, pág 157
  "ũ'": "ũ'wa", // comer, pág 184
  jii: "jiyu", // saber, pág 96
  deh: "dehe", // dormir, pág 73
  theg: "thegu", // ver, pág 163
  "ku'j": "ku'ju", // bailar, pág 63
  "wẽdx": "wẽdxi", // querer, pág 193
  "we'we": "we'we", // hablar, pág 194
}

export type Resumen = { faltanEnKwe: Equivalencia[]; soloKwe: Equivalencia[]; soloTierradentro: Equivalencia[]; enTodos: Equivalencia[] }
/** Qué tiene cada lado que el otro no. */
export function comparar(): Resumen {
  return {
    faltanEnKwe: EQUIVALENCIAS.filter((e) => !e.wila && e.caldono),
    soloKwe: EQUIVALENCIAS.filter((e) => e.wila && !e.caldono),
    soloTierradentro: EQUIVALENCIAS.filter((e) => e.tierradentro && !e.caldono && !e.wila),
    enTodos: EQUIVALENCIAS.filter((e) => e.wila && e.caldono),
  }
}
