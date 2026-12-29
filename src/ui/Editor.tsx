import { acceptCompletion, type CompletionContext } from '@codemirror/autocomplete'
import { localCompletionSource, pythonLanguage } from '@codemirror/lang-python'
import { LanguageSupport, syntaxHighlighting } from '@codemirror/language'
import CodeMirror, { Decoration, EditorView, keymap, Prec, StateEffect, StateField, tooltips } from '@uiw/react-codemirror'
import { useEffect, useMemo, useRef } from 'react'
import { useAlmacen } from '../almacen.ts'
import type { Motor } from '../python/motor.ts'
import { INTEGRADAS, type Mejora } from '../sim/arbol.ts'
import { abierto, COMANDOS, CONSTANTES } from '../sim/granja.ts'
import { colores } from './resaltado.ts'

interface Marcas {
  activa: number | null
  fallo: number | null
}
const marcar = StateEffect.define<Marcas>()
const marcas = StateField.define({
  create: () => Decoration.none,
  update(valor, tr) {
    for (const e of tr.effects)
      if (e.is(marcar)) {
        const linea = e.value.activa ?? e.value.fallo
        if (!linea || linea > tr.state.doc.lines) return Decoration.none
        return Decoration.set(Decoration.line({ class: e.value.activa ? 'linea-activa' : 'linea-fallo' }).range(tr.state.doc.line(linea).from))
      }
    return tr.docChanged ? Decoration.none : valor
  },
  provide: (campo) => EditorView.decorations.from(campo),
})

const PALABRAS: Record<string, Mejora> = {
  while: 'bucle', break: 'bucle', continue: 'bucle', if: 'condicion', else: 'condicion', elif: 'condicion', not: 'condicion', and: 'operadores', or: 'operadores',
  for: 'para', in: 'para', def: 'funciones', return: 'funciones', import: 'modulos', from: 'modulos', class: 'python', try: 'python', except: 'python',
}
const TODAS: { requiere: Mejora | null; label: string; type: string; detail?: string; info?: string; apply?: string }[] = [
  ...Object.entries(COMANDOS).map(([label, c]) => ({ requiere: c.requiere, label, type: 'function', detail: c.ciclos === '0' ? 'sensor' : `${c.ciclos} c`, info: c.ayuda, apply: c.args ? undefined : c.firma })),
  ...Object.entries(CONSTANTES).map(([label, c]) => ({ requiere: c.requiere, label, type: 'constant' })),
  ...Object.entries(INTEGRADAS).map(([label, requiere]) => ({ requiere, label, type: 'function' })),
  ...Object.entries(PALABRAS).map(([label, requiere]) => ({ requiere, label, type: 'keyword' })),
  ...['True', 'False', 'None'].map((label) => ({ requiere: null, label, type: 'constant' })),
]

const opciones = { tabSize: 4, foldGutter: false, highlightActiveLine: false, highlightActiveLineGutter: false, highlightSelectionMatches: false }

interface Props {
  motor: Motor
  /** Nombre del archivo, para saber si la línea en curso es suya. */
  archivo: string
  codigo: string
  bloqueado: boolean
  alCambiar: (c: string) => void
}

export function Editor({ motor, archivo, codigo, bloqueado, alCambiar }: Props) {
  const vista = useRef<EditorView | null>(null)
  // Se suscribe aquí, y no más arriba, para que cada acción del robot no repinte la pantalla entera.
  const activa = useAlmacen(motor, (v) => (v.lugar?.archivo === archivo ? v.lugar.linea : null))
  const fallo = useAlmacen(motor, (v) => (v.fallo?.archivo === archivo ? v.fallo.linea : null))
  const extensiones = useMemo(
    () => [
      new LanguageSupport(pythonLanguage, [
        pythonLanguage.data.of({ autocomplete: localCompletionSource }),
        pythonLanguage.data.of({
          autocomplete: (ctx: CompletionContext) => {
            const palabra = ctx.matchBefore(/\w+/)
            if (!palabra && !ctx.explicit) return null
            // Solo se sugiere lo que ya se puede usar.
            return { from: palabra?.from ?? ctx.pos, options: TODAS.filter((s) => abierto(motor.vista.estado, s.requiere)) }
          },
        }),
      ]),
      syntaxHighlighting(colores),
      marcas,
      Prec.highest(keymap.of([{ key: 'Tab', run: acceptCompletion }])),
      // Fuera de la ventana: si no, la lista de sugerencias saldría recortada. En un elemento
      // propio y sin tamaño: colgada de body, su contenedor tapaba el terreno y dejaba la cámara muerta.
      tooltips({ parent: document.getElementById('flotantes')! }),
    ],
    [motor],
  )
  useEffect(() => {
    const v = vista.current
    v?.dispatch({ effects: marcar.of({ activa, fallo }) })
    // Un fotograma después, cuando el cuadro del error ya ha encogido el editor.
    if (v && fallo && fallo <= v.state.doc.lines) requestAnimationFrame(() => v.dispatch({ effects: EditorView.scrollIntoView(v.state.doc.line(fallo).from, { y: 'center' }) }))
  }, [activa, fallo])
  return (
    <CodeMirror
      className="editor"
      theme="none"
      height="100%"
      value={codigo}
      readOnly={bloqueado}
      indentWithTab
      basicSetup={opciones}
      extensions={extensiones}
      onCreateEditor={(v) => void (vista.current = v)}
      onChange={alCambiar}
    />
  )
}
