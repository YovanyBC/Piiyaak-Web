/**
 * Las cartillas impresas de la colección PIIYAAK: qué palabras van en cada
 * página. Lo usan los QR (`piiyaak.com/c/C1-U01`, `/c/C1-U01-P10`).
 * Los códigos son los de la ficha en la plataforma (C-00334 = Yat, Casa).
 */
export type UnidadCartilla = { codigo: string; titulo: string; paginas: Record<string, string[]> }
export type Cartilla = { codigo: string; nombre: string; unidades: UnidadCartilla[] }

export const CARTILLAS: Cartilla[] = [
 {
  "codigo": "C0",
  "nombre": "Taz",
  "unidades": [
   {
    "codigo": "C0-U01",
    "titulo": "Los números del cero al cinco",
    "paginas": {
     "12": ["C-00256", "C-00258", "C-00056", "C-00259", "C-00191", "C-00247"]
    }
   }
  ]
 },
 {
  "codigo": "C1",
  "nombre": "Teeçx",
  "unidades": [
   {
    "codigo": "C1-U01",
    "titulo": "Mi cuerpo",
    "paginas": {
     "10": ["C-00030", "C-00331", "C-00343", "C-00126"],
     "11": ["C-00121", "C-00086", "C-00309", "C-00281"],
     "12": ["C-00346"]
    }
   },
   {
    "codigo": "C1-U02",
    "titulo": "Mi familia",
    "paginas": {
     "14": ["C-00148", "C-00252", "C-00253", "C-00382"],
     "15": ["C-00176", "C-00350", "C-00425", "C-00424"]
    }
   },
   {
    "codigo": "C1-U03",
    "titulo": "Mi casa",
    "paginas": {
     "18": ["C-00334", "C-00080", "C-00336", "C-00155"],
     "19": ["C-00330", "C-00260", "C-00246", "C-00135"]
    }
   },
   {
    "codigo": "C1-U04",
    "titulo": "Cielo y tierra",
    "paginas": {
     "22": ["C-00225", "C-00001", "C-00488", "C-00245"],
     "23": ["C-00173", "C-00323", "C-00284", "C-00175"]
    }
   },
   {
    "codigo": "C1-U05",
    "titulo": "Animales del territorio",
    "paginas": {
     "26": ["C-00007", "C-00158", "C-00084", "C-00088"],
     "27": ["C-00052", "C-00270", "C-00240", "C-00242"]
    }
   },
   {
    "codigo": "C1-U06",
    "titulo": "Colores y números",
    "paginas": {
     "30": ["C-00019", "C-00029", "C-00043", "C-00042"],
     "31": ["C-00256", "C-00258", "C-00056", "C-00259", "C-00191", "C-00247"]
    }
   },
   {
    "codigo": "C1-U07",
    "titulo": "Lo que hago cada día",
    "paginas": {
     "34": ["C-00386", "C-00526", "C-00354", "C-00218"],
     "35": ["C-00152", "C-00233", "C-00413", "C-00306"]
    }
   }
  ]
 },
 {
  "codigo": "C2",
  "nombre": "E'z",
  "unidades": [
   {
    "codigo": "C2-U01",
    "titulo": "Las vocales",
    "paginas": {
     "10": ["C-00084", "C-00058", "C-00005", "C-00300"],
     "11": ["C-00014", "C-00058", "C-00001", "C-00005", "C-00488", "C-00245"],
     "12": ["C-00084", "C-00058", "C-00005", "C-00300"]
    }
   },
   {
    "codigo": "C2-U02",
    "titulo": "Las marcas",
    "paginas": {
     "14": ["C-00001", "C-00052", "C-00155", "C-00005"],
     "15": ["C-00080", "C-00158", "C-00488", "C-00245"]
    }
   },
   {
    "codigo": "C2-U03",
    "titulo": "Mi cuerpo",
    "paginas": {
     "18": ["C-00030", "C-00331", "C-00343", "C-00126"],
     "19": ["C-00313", "C-00262", "C-00086", "C-00309"],
     "20": ["C-00030", "C-00331", "C-00343", "C-00126"]
    }
   },
   {
    "codigo": "C2-U04",
    "titulo": "Animales y plantas",
    "paginas": {
     "22": ["C-00007", "C-00158", "C-00114", "C-00123"],
     "23": ["C-00098", "C-00116", "C-00144", "C-00211"],
     "24": ["C-00007", "C-00084", "C-00300", "C-00223"]
    }
   },
   {
    "codigo": "C2-U05",
    "titulo": "Mi casa",
    "paginas": {
     "26": ["C-00334", "C-00080", "C-00336", "C-00155"],
     "27": ["C-00330", "C-00260", "C-00246", "C-00135"],
     "28": ["C-00155", "C-00080", "C-00334", "C-00336"]
    }
   }
  ]
 },
 {
  "codigo": "C3",
  "nombre": "Tekh",
  "unidades": [
   {
    "codigo": "C3-U01",
    "titulo": "Yo, tú, él",
    "paginas": {
     "10": ["C-00011", "C-00290", "C-00077", "C-00404", "C-00130", "C-00073", "C-00280"],
     "11": ["C-00158", "C-00291", "C-00426"],
     "12": ["C-00073", "C-00130", "C-00077", "C-00011"]
    }
   },
   {
    "codigo": "C3-U02",
    "titulo": "Mi familia",
    "paginas": {
     "14": ["C-00148", "C-00252", "C-00253", "C-00382"],
     "15": ["C-00176", "C-00350", "C-00425", "C-00424"]
    }
   },
   {
    "codigo": "C3-U03",
    "titulo": "Cómo es",
    "paginas": {
     "18": ["C-00007", "C-00004", "C-00013"],
     "19": ["C-00009", "C-00012", "C-00003"]
    }
   },
   {
    "codigo": "C3-U04",
    "titulo": "Qué tiene, dónde está",
    "paginas": {
     "22": ["C-00009", "C-00158", "C-00114", "C-00242"],
     "23": ["C-00007", "C-00097", "C-00013", "C-00488"],
     "24": ["C-00330", "C-00214"]
    }
   },
   {
    "codigo": "C3-U05",
    "titulo": "Mis primeras frases",
    "paginas": {
     "26": ["C-00488", "C-00003", "C-00007", "C-00013"],
     "28": ["C-00007", "C-00158", "C-00013"]
    }
   }
  ]
 },
 {
  "codigo": "C4",
  "nombre": "Pahz",
  "unidades": [
   {
    "codigo": "C4-U01",
    "titulo": "Lo que acaba de pasar",
    "paginas": {
     "10": ["C-00007", "C-00166"],
     "11": ["C-00166", "C-00207"]
    }
   },
   {
    "codigo": "C4-U02",
    "titulo": "Tiempos y negación",
    "paginas": {}
   },
   {
    "codigo": "C4-U03",
    "titulo": "Lo que hago cada día",
    "paginas": {
     "18": ["C-00386", "C-00526", "C-00354", "C-00218"],
     "19": ["C-00152", "C-00233", "C-00413", "C-00306"],
     "20": ["C-00526", "C-00386", "C-00354", "C-00152"]
    }
   },
   {
    "codigo": "C4-U04",
    "titulo": "Tupa mama",
    "paginas": { "23": ["C-00284", "C-00253", "C-00027", "C-00334", "C-00821", "C-00323", "C-00270", "C-00336", "C-00283", "C-00488"] }
   },
   {
    "codigo": "C4-U05",
    "titulo": "Mi relato",
    "paginas": {}
   }
  ]
 },
 {
  "codigo": "C5",
  "nombre": "Tahç",
  "unidades": [
   {
    "codigo": "C5-U01",
    "titulo": "Leer",
    "paginas": { "11": ["C-00284", "C-00253", "C-00027", "C-00334", "C-00821", "C-00323", "C-00270", "C-00336", "C-00283", "C-00488"] }
   },
   {
    "codigo": "C5-U02",
    "titulo": "Escribir",
    "paginas": {}
   },
   {
    "codigo": "C5-U03",
    "titulo": "Enseñar",
    "paginas": {}
   },
   {
    "codigo": "C5-U04",
    "titulo": "Cuidar la palabra",
    "paginas": {}
   },
   {
    "codigo": "C5-U05",
    "titulo": "Lo que sabemos",
    "paginas": {}
   }
  ]
 }
]
