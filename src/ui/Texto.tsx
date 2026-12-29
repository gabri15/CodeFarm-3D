import { pythonLanguage } from '@codemirror/lang-python'
import { highlightCode } from '@lezer/highlight'
import { Fragment, useMemo, type ReactNode } from 'react'
import { colores } from './resaltado.ts'

/** Código Python de solo lectura, con los colores del editor. */
export function Codigo({ children, enLinea }: { children: string; enLinea?: boolean }) {
  const trozos = useMemo(() => {
    const salida: ReactNode[] = []
    highlightCode(
      children,
      pythonLanguage.parser.parse(children),
      colores,
      (t, c) => salida.push(<span key={salida.length} className={c}>{t}</span>),
      () => salida.push('\n'),
    )
    return salida
  }, [children])
  return enLinea ? <code>{trozos}</code> : <pre className="ejemplo">{trozos}</pre>
}

/** `código`, **negrita** y [enlaces](pagina). */
export function EnLinea({ children, alIr }: { children: string; alIr?: (pagina: string) => void }) {
  return children.split(/(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/).map((t, i) => {
    if (t.startsWith('`')) return <Codigo key={i} enLinea>{t.slice(1, -1)}</Codigo>
    if (t.startsWith('**')) return <strong key={i}>{t.slice(2, -2)}</strong>
    const enlace = t.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
    if (enlace) return <button key={i} className="enlace" onClick={() => alIr?.(enlace[2])}>{enlace[1]}</button>
    return <Fragment key={i}>{t}</Fragment>
  })
}

/** El Markdown que usan las páginas de src/docs: títulos, párrafos, tablas y código. */
export function Markdown({ children, alIr }: { children: string; alIr: (pagina: string) => void }) {
  return useMemo(
    () =>
      bloques(children).map((b, i) => {
        if (b.startsWith('```')) return <Codigo key={i}>{b.replace(/^```.*\n/, '').replace(/\n?```$/, '')}</Codigo>
        if (b.startsWith('# ')) return <h1 key={i}>{b.slice(2)}</h1>
        if (b.startsWith('## ')) return <h2 key={i}>{b.slice(3)}</h2>
        if (b.startsWith('|')) {
          const [cabeza, , ...filas] = b.split('\n').map((f) => f.split('|').slice(1, -1).map((c) => c.trim()))
          return (
            <table key={i}>
              {cabeza.some(Boolean) && <thead><tr>{cabeza.map((c, k) => <th key={k}>{c}</th>)}</tr></thead>}
              <tbody>{filas.map((f, j) => <tr key={j}>{f.map((c, k) => <td key={k}><EnLinea alIr={alIr}>{c}</EnLinea></td>)}</tr>)}</tbody>
            </table>
          )
        }
        return <p key={i}><EnLinea alIr={alIr}>{b}</EnLinea></p>
      }),
    [children, alIr],
  )
}

/** Separa por líneas en blanco, sin partir los bloques de código. */
function bloques(texto: string): string[] {
  const salida: string[] = []
  let dentro = false
  let nuevo = true
  for (const linea of texto.replaceAll('\r\n', '\n').split('\n')) {
    const valla = linea.startsWith('```')
    if (!dentro && !linea.trim()) {
      nuevo = true
      continue
    }
    if (nuevo || (valla && !dentro)) salida.push(linea)
    else salida[salida.length - 1] += `\n${linea}`
    nuevo = false
    if (valla) {
      dentro = !dentro
      nuevo = !dentro
    }
  }
  return salida
}
