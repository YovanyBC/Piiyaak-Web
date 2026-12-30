import type { Metadata } from "next"
import Link from "next/link"
import { Breadcrumbs } from "@/components/breadcrumbs"

export const metadata: Metadata = {
  title: "Cómo se forman los verbos en Kwẽe Zi'j",
  description: "Reglas de los verbos en Nasa Yuwe de Kwẽe Zi'j: persona, cómo ocurre la acción, cuándo pasó, negación y querer. Equipo PIIYAAK.",
  alternates: { canonical: "/gramatica/verbos" },
}

/** Una forma en Nasa Yuwe con su traducción. */
function F({ n, es }: { n: string; es?: string }) {
  return (
    <span className="whitespace-nowrap">
      <span lang="pbb" className="font-semibold text-primary">
        {n}
      </span>
      {es && <span className="text-muted-foreground"> ({es})</span>}
    </span>
  )
}

function Lista({ items }: { items: [string, string?][] }) {
  return (
    <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
      {items.map(([n, es]) => (
        <F key={n} n={n} es={es} />
      ))}
    </p>
  )
}

function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="font-serif text-2xl font-bold text-primary">{titulo}</h2>
      <div className="mt-2 space-y-2 text-sm leading-relaxed">{children}</div>
    </section>
  )
}

/** /gramatica/verbos — reglas de los verbos en Kwẽe Zi'j (equipo PIIYAAK). */
export default function VerbosPage() {
  return (
    <main id="contenido" className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6">
      <Breadcrumbs items={[{ label: "Inicio", href: "/" }, { label: "Sufijos y prefijos", href: "/gramatica/piezas" }, { label: "Cómo se forman los verbos" }]} />
      <h1 className="font-serif text-4xl font-bold text-primary">Cómo se forman los verbos en Kwẽe Zi&apos;j</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Estas reglas las reunió el equipo PIIYAAK con un hablante de Wila (30 de diciembre de 2026). Son del Nasa Yuwe de Kwẽe Zi&apos;j: en otros
        territorios las piezas pueden ser distintas. Lo marcado «por estudiar» falta confirmarlo. Si un hablante lo dice de otra manera, vale lo
        que dice el hablante. Puedes probarlas en{" "}
        <Link href="/gramatica/formar" className="font-medium text-primary underline underline-offset-2">
          Formar palabras
        </Link>
        .
      </p>

      <Seccion titulo="1. Quién lo hace">
        <p>Al final del verbo va una pieza que dice quién lo hace.</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            Yo <F n="-th" /> · tú <F n="-g" /> · nosotros <F n="-tha'w" /> · ustedes <F n="-i'w" />
          </li>
          <li>
            Él / ella: <F n="-k" /> en los verbos de acción, <F n="-a'" /> en los descriptivos.
          </li>
          <li>
            Ellos / ellas: <F n="-ç" /> en los verbos de acción, <F n="-ta'" /> en los descriptivos.
          </li>
        </ul>
        <p>
          Si la raíz termina en vocal nasal, la nasal pasa también a la terminación: <F n="wẽethã'w" />, <F n="wẽetã'" />. Si no, se queda igual:{" "}
          <F n="u'ptha'w" />, <F n="u'pta'" />, <F n="wẽzi'tha'w" />.
        </p>
      </Seccion>

      <Seccion titulo="2. Dos clases de verbos">
        <p>
          <strong>Descriptivos</strong> (ser, estar, tener, saber, tener hambre, estar acostado: <F n="a'" />, <F n="u'p" />, <F n="ji'p" />,{" "}
          <F n="jii" />, <F n="wẽe" />, <F n="ũs" />): con él / ella llevan <F n="-a'" /> completo.
        </p>
        <Lista items={[["u'pa'", "está"], ["ji'pa'", "tiene"], ["jiia'", "sabe"], ["wẽea'", "tiene hambre"]]} />
        <p>
          <strong>De acción</strong> (dormir, comer, aprender, reír, pensar, vivir, hablar, ir, cerrar, sembrar, contar, mirar, bailar, jugar,
          agarrar…): con él / ella llevan <F n="-k" />.
        </p>
      </Seccion>

      <Seccion titulo="3. Cómo ocurre la acción">
        <p>
          <strong>Acaba de (cumplida):</strong> raíz + persona.
        </p>
        <Lista items={[["dehth", "acabo de dormir"], ["dehk", "acaba de dormir"], ["uweth", "acabo de agarrar"], ["uweg", "acabas de agarrar"]]} />
        <p>
          <strong>Lo hace (presente):</strong> vocal propia del verbo + saltillo + persona, en todas las personas. Con <F n="-tx" /> al final se
          refuerza: <F n="dehe'thtx" es="pues duermo" />.
        </p>
        <Lista items={[["dehe'th", "duermo"], ["uwe'g", "tú agarras"], ["uwe'ç", "ellos agarran"], ["wẽzi'tha'w", "amamos"]]} />
        <p>
          <strong>En proceso, con principio y final:</strong> vocal + <F n="ç" /> + persona.
        </p>
        <Lista items={[["deheçth", "me estoy durmiendo: me acuesto, se me cierran los ojos"], ["piiyaçth"], ["theguçth"], ["uweçth"]]} />
        <p>
          <strong>Ya está en la posición:</strong> <F n="-n" /> + <F n="ũs" />: <F n="dehn ũsth" es="ya estoy acostado durmiendo" />.
        </p>
        <p>
          <strong>Costumbre o «estaba haciendo»:</strong> vocal + saltillo + <F n="ku'" /> + persona.
        </p>
        <Lista items={[["dehe'ku'th"], ["uwe'kuk"], ["u'pu'kuk", "él estaba"], ["ji'pu'ku'th", "yo lo tenía"]]} />
        <p>
          <strong>Pasado cumplido de los descriptivos:</strong> vocal + <F n="ku'" /> + persona.
        </p>
        <Lista items={[["u'puku'th", "estuve"], ["ji'puku'th", "tuve"], ["u'pukuk", "él estuvo"]]} />
        <p className="text-muted-foreground">
          Vocal propia de cada verbo: deh e · theg u · ku&apos;j u · piiy a · isa a · uh a · aph a · sxihka a (<F n="sxika'th" />) · yahy i (
          <F n="yaayi'k" />) · fxi&apos;z e · we&apos;w e · u&apos;j e (<F n="u'jwe'th" />) · pweese&apos;j e · uwe e · ũ&apos; wẽ · u&apos;p u · ũs u ·
          ji&apos;p u · jii u (<F n="jiyu-" />).
        </p>
      </Seccion>

      <Seccion titulo="4. Cuándo pasó">
        <p>Además de la forma sin marca, hay dos piezas de tiempo pasado. Su sentido exacto está por estudiar.</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>Pasado reciente</strong> <F n="-txi'" />: <F n="dehtxi'th" />, <F n="dehtxi'k" />, <F n="dehmeetxi'th" />. En el uso común se
            oye para lo que pasó desde la noche anterior: <F n="Kusiitxi'k deh" es="durmió desde anoche" />.
          </li>
          <li>
            <strong>Pasado lejano</strong> <F n="-ku'" />: <F n="dehku'th" />, <F n="piiyku'th" />, <F n="dehmeeku'th" />. Con las personas: <F n="dehkuk" />,{" "}
            <F n="dehktha'w" />, <F n="dehku'w" />, <F n="dehkuç" />. Se escribe <F n="kuk" /> aunque tras j suene «khuk» (<F n="ku'jkuk" />).
          </li>
          <li>
            <F n="-ku'" /> también marca lo que no se ve: <F n="ji'pth" es="lo tengo aquí" />, <F n="ji'pku'th" es="lo tengo en otro lado" />.
          </li>
        </ul>
        <p className="text-muted-foreground">
          Algunas lenguas del mundo separan el pasado de hoy del pasado anterior a la última noche. Falta estudiar con los mayores si esa es la regla
          del Nasa Yuwe de Kwẽe Zi&apos;j.
        </p>
      </Seccion>

      <Seccion titulo="5. El marcador puede ir en la primera palabra">
        <p>
          El tiempo con la persona puede pegarse a la primera palabra de la oración, y el verbo queda sin él:{" "}
          <F n="Yattku'th u'pu'" es="yo solía estar en la casa" />, <F n="Kusiitxi'k deh" es="durmió desde anoche" />. Se escribe pegado, como se dice;
          si se separa o no, lo decidirá la comunidad.
        </p>
      </Seccion>

      <Seccion titulo="6. Negación">
        <p>
          <F n="-mee" /> en todas las personas: <F n="wẽemeeth" />, <F n="dehmeeku'th" />, <F n="dehmeetxi'th" />. Con él / ella en los descriptivos:{" "}
          <F n="-me'" /> (<F n="wẽeme'" />, <F n="u'pme'" />). Sin verbo: <F n="meeth" es="no estoy" />, <F n="meea'" es="no está" />,{" "}
          <F n="meeta'" es="no están" />.
        </p>
      </Seccion>

      <Seccion titulo="7. Querer">
        <p>
          Raíz + <F n="wẽe" /> + persona: <F n="deewẽeth" es="quiero dormir" />, <F n="yaaywẽeth" />, <F n="piiywẽeth" />, <F n="thegwẽeth" />. Con él / ella,
          wẽe + a&apos; se dice <F n="wẽ'" />: <F n="deewẽ'" />, <F n="ũ'wẽ'" es="quiere comer" />. <F n="Ũ'wẽea'" es="quiere comer comida" />. Al
          separar o leer despacio: dee · wẽe · a&apos;.
        </p>
      </Seccion>

      <Seccion titulo="Otras notas">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            El número no siempre se marca: <F n="Luuçxa'" /> sirve para «el niño» y «los niños»; <F n="luuçxwe'sxa'" /> se usa solo cuando hace falta
            precisar.
          </li>
          <li>
            Saber y entender: <F n="jii" /> (saber) va en presente: <F n="jiik" es="él sabe, de otra persona" />. Para el pasado se usa <F n="jiyu" />{" "}
            (entender): <F n="jiyuk" es="acaba de entender" />, <F n="jiyukuk" es="entendió" />.
          </li>
        </ul>
      </Seccion>

      <p className="mt-10 text-xs text-muted-foreground">
        Fuente: equipo PIIYAAK, hablante de Wila (Kwẽe Zi&apos;j), 30-12-2026. Ver también{" "}
        <Link href="/gramatica/piezas" className="underline underline-offset-2">
          Sufijos y prefijos
        </Link>{" "}
        y{" "}
        <Link href="/revision/ejemplos" className="underline underline-offset-2">
          Revisar ejemplos
        </Link>
        .
      </p>
    </main>
  )
}
