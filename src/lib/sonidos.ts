/**
 * Tablero de sonidos del Nasa Yuwe (variante de Wila): 4 vocales con sus 8
 * variaciones, las consonantes y los grupos de consonantes más frecuentes.
 * Las grabaciones de cada sonido están pendientes; mientras, cada celda
 * enlaza una palabra con audio donde aparece.
 */
export const VARIACIONES = ["Simple", "Larga", "Interrumpida", "Aspirada", "Nasal", "Nasal larga", "Nasal interrumpida", "Nasal aspirada"] as const
export const VOCALES_BASE = ["a", "e", "i", "u"] as const
export const VOCALES: string[] = ["a", "aa", "a'", "ah", "ã", "ãã", "ã'", "ãh", "e", "ee", "e'", "eh", "ẽ", "ẽẽ", "ẽ'", "ẽh", "i", "ii", "i'", "ih", "ĩ", "ĩĩ", "ĩ'", "ĩh", "u", "uu", "u'", "uh", "ũ", "ũũ", "ũ'", "ũh"]
export const CONSONANTES: string[] = ["b", "d", "f", "g", "h", "j", "k", "l", "m", "n", "p", "s", "t", "v", "w", "x", "y", "z", "ç"]
export const GRUPOS: string[] = ["sx", "nx", "çx", "kh", "kw", "lx", "px", "fx", "th", "tx", "jx", "vx", "zx", "çh", "hç", "hn", "ks", "xk", "xt", "hz", "kl", "pl", "sk", "sp", "xh", "xl", "çt", "çxk"]
