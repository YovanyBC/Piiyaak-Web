/**
 * Relatos en Nasa Yuwe con su traducción y audio. El primero viene del
 * prototipo: «Tupa mama», de Yovany Baicue Chaca, con ilustraciones de Üus
 * Peña (los dos hacen parte del equipo y autorizaron su uso en PIIYAAK).
 */
export type Relato = {
  id: string
  titulo: string
  tituloEs: string
  autor: string
  territorioId: string
  portada: string
  audioNasa: string
  audioEs: string | null
  parrafos: { nasa: string; es: string; imagen: string | null }[]
  vocabulario: { nasa: string; es: string }[]
  creditos: { rol: string; nombre: string }[]
}

export const RELATOS: Relato[] = [{
  "id": "tupa-mama",
  "titulo": "Tupa mama",
  "tituloEs": "Araña madre",
  "autor": "Yovany Baicue Chaca",
  "territorioId": "wila",
  "portada": "/relatos/tupa-mama/portada.webp",
  "audioNasa": "/relatos/tupa-mama/nasa-yuwe.mp3",
  "audioEs": "/relatos/tupa-mama/espanol.mp3",
  "parrafos": [
    {
      "nasa": "Maanteya’ —anx taaluul we’wçxa’ na’jĩ’kuk— naa txiwesu’ jiyunximeenas eçxktaa pa’j, sen seenanas çaam tu’sçx. Yu’kh wulas jxa’ pabawẽektaanxu’, txhĩçx çxhab wula txiisya’.",
      "es": "En tiempos pasados —me contaba mi abuelo— a estas tierras llegaron extrañas criaturas, portando peligrosos artefactos de metal. Querían acabar con el bosque para construir una ciudad.",
      "imagen": "/relatos/tupa-mama/parte-1.webp"
    },
    {
      "nasa": "Kwe’sx taaluulwe’sxa’ yupya’ yahyçx, çxhãçxh çxhãçxhaktaa puuyii, yu’ç, txiwen ksxa’wwe’sxç dwe’wya’, nap çaam wejxa’ thaawkkaa çxhãçxhanxu’.",
      "es": "Nuestros abuelos se opusieron y pelearon con valor para defender el agua, la tierra y los espíritus, pero parecía que el metal era más fuerte.",
      "imagen": "/relatos/tupa-mama/parte-2.webp"
    },
    {
      "nasa": "Çxhi’zsu’, vxite txiwehwe’sx nxu’nt deheçkta’, fxtũu ziisu’ txãhnx ẽsenkka ũsu’. Txhitxhkut, nuu u’kan u’junas’ txiitçxa’, txãawe’sx mjĩi çaamçi’ peen uymeektaa.",
      "es": "Bajo la oscuridad, mientras los forasteros dormían cansados, algo se movía entre los árboles. Al amanecer, cuando los intrusos se despertaban, ¡no encontraban sus herramientas!",
      "imagen": "/relatos/tupa-mama/parte-3.webp"
    },
    {
      "nasa": "Isa’ tupa mamakkanxu’, txĩjx yatn, txĩjx luuçxç dwe’wn. Kus isakkaa, çaam duhçi’ wẽzxn u’jçx, khdul ejxkh ãsxi’. Txã’wkkaa pesweeçi’ sxwedmeenu’p deewuya’ ewuu. Txãa pa’katha’w ãçxhpkaçxh naa txiwesa’ dwewe’, kwe’sxa’ tupa mama txiwe pe’la ee thegnastha’w.",
      "es": "En realidad, había sido la araña madre, cuidando su casa y a sus hijos. Cada noche arrastraba los pesados metales y los lanzaba al abismo del Cóndor. Así, logró que los invasores se marcharan para no volver. Por eso, nosotros defendemos este lugar, porque somos guardianes del territorio de Tupa Mama.",
      "imagen": "/relatos/tupa-mama/parte-4.webp"
    }
  ],
  "vocabulario": [
    {
      "nasa": "Txiwe",
      "es": "Tierra"
    },
    {
      "nasa": "Taalul",
      "es": "Abuelo"
    },
    {
      "nasa": "Çaam",
      "es": "Metal"
    },
    {
      "nasa": "Yat",
      "es": "Casa"
    },
    {
      "nasa": "Khdul",
      "es": "Cóndor"
    },
    {
      "nasa": "Wejxa",
      "es": "Viento"
    },
    {
      "nasa": "Tupa",
      "es": "Araña"
    },
    {
      "nasa": "Yu’",
      "es": "Agua"
    },
    {
      "nasa": "Txite",
      "es": "Flor"
    },
    {
      "nasa": "Ã’",
      "es": "Estrella"
    }
  ],
  "creditos": [
    {
      "rol": "Texto y traducción",
      "nombre": "Yovany Baicue Chaca"
    },
    {
      "rol": "Ilustraciones y cubierta del libro",
      "nombre": "Üus Nheraeldxi Virleth Peña Guetio"
    },
    {
      "rol": "Autorización",
      "nombre": "Uso y divulgación en PIIYAAK autorizados: el autor y la ilustradora hacen parte del equipo PIIYAAK"
    },
    {
      "rol": "Corrección de estilo, diseño y diagramación",
      "nombre": "Samuel Sabogal"
    },
    {
      "rol": "Equipo editorial",
      "nombre": "Keratuma Mileidy Domicó, Yana Lucila Lema Otavalo, Samuel Sabogal"
    },
    {
      "rol": "Colección",
      "nombre": "Yiya Piraíbara, volumen 04 de 10 · Red de Creación Intercultural – Mingas de la Imagen"
    },
    {
      "rol": "ISBN",
      "nombre": "978-628-02-6313-7"
    },
    {
      "rol": "Variante",
      "nombre": "Kwẽe Zi'j (Páez, Cauca)"
    }
  ]
}]

export function relatoPorId(id: string) {
  return RELATOS.find((r) => r.id === id) ?? null
}
