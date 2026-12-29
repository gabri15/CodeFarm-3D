// Ejecuta el programa del alumno contra una Granja. No sabe si está en un
// Worker o en Node: así el servidor podrá validar entregas con este mismo código.
import type { PyodideInterface } from 'pyodide'
import { INTEGRADAS, SINTAXIS } from '../sim/arbol.ts'
import { abierto, COMANDOS, CONSTANTES, type Granja, type Valor } from '../sim/granja.ts'
import { explicar, type Crudo } from './explicar.ts'

export type Archivos = Record<string, string>
export interface Lugar {
  archivo: string
  linea: number
}
/** Lo que acaba de hacer el robot, para poder animarlo. */
export interface Accion {
  nombre: string
  arg: unknown
  valor: Valor
  ciclos: number
}
export interface Fallo extends Lugar {
  /** Qué ha pasado y cómo se arregla. */
  explicacion: string
  /** El mensaje de Python tal cual. */
  original: string
  detenido: boolean
}
export interface Oyente {
  alActuar?: (accion: Accion, lugar: Lugar) => void
  alImprimir?: (texto: string) => void
}

const PUENTE = `
import ast, builtins, difflib, importlib, json, linecache, math, os, random, re, sys, traceback

RAIZ = '/granja'
CLAVES = ['while', 'for', 'if', 'elif', 'else', 'def', 'return', 'import', 'from', 'break', 'continue', 'class', 'try', 'except']
# Lo que se cuela al copiar y pegar de un PDF o de una web.
INVISIBLES = {0xa0: ' ', 0x200b: None, 0xfeff: None}

class ErrorDeGranja(RuntimeError):
    """Los nuestros: el mensaje ya viene explicado."""

def _preparar(llamar, comandos, constantes):
    def crear(nombre):
        def comando(*args, **con_nombre):
            if con_nombre:
                raise ErrorDeGranja(f'{nombre}() no admite argumentos con nombre. Escribe solo el valor.')
            marco = sys._getframe(1)
            simples = [a if a is None or isinstance(a, (str, int)) or isinstance(a, float) and math.isfinite(a) else repr(a) for a in args]
            r = json.loads(llamar(nombre, json.dumps(simples), marco.f_code.co_filename, marco.f_lineno))
            if 'error' in r:
                raise ErrorDeGranja(r['error'])
            # JSON no tiene tuplas, y una posición tiene que poder compararse y guardarse en un conjunto.
            return [tuple(p) for p in r['valor']] if isinstance(r['valor'], list) else r['valor']
        comando.__name__ = comando.__qualname__ = nombre
        return comando
    def sin_teclado(*_):
        raise ErrorDeGranja('input() no funciona aquí: el robot no tiene teclado. Escribe el valor en el programa.')
    builtins.input = sin_teclado
    for nombre in json.loads(comandos):
        setattr(builtins, nombre, crear(nombre))
    for nombre, valor in json.loads(constantes).items():
        setattr(builtins, nombre, valor)

def _propios(arbol):
    """Nombres que define el alumno. Puede llamar edad o max a una variable suya."""
    for n in ast.walk(arbol):
        if isinstance(n, ast.Name) and isinstance(n.ctx, ast.Store):
            yield n.id
        elif isinstance(n, ast.arg):
            yield n.arg
        elif isinstance(n, (ast.FunctionDef, ast.ClassDef)):
            yield n.name
        elif isinstance(n, ast.alias):
            yield n.asname or n.name

def _sin_parentesis(arbol, comandos):
    """Un comando suelto, sin (), no hace nada y Python no se queja. Es el despiste típico."""
    comandos = set(comandos) - set(_propios(arbol))
    def suelto(n):
        while isinstance(n, ast.UnaryOp):
            n = n.operand
        return n if isinstance(n, ast.Name) and n.id in comandos else None
    for n in ast.walk(arbol):
        partes = []
        if isinstance(n, ast.Expr):
            partes = [n.value]
        elif isinstance(n, (ast.If, ast.While)):
            partes = [n.test]
        elif isinstance(n, ast.Compare):
            partes = [n.left, *n.comparators]
        elif isinstance(n, ast.BoolOp):
            partes = n.values
        elif isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id == 'print':
            partes = n.args
        for p in partes:
            if hallado := suelto(p):
                return hallado
    return None

def _pide(nombre, reglas):
    """Desbloqueo que falta para usar un nombre integrado, o None."""
    pide = reglas['nombres'].get(nombre)
    # Lo integrado que no está en la lista (eval, open...) permitiría saltarse el árbol.
    if pide is None and nombre not in reglas['libres'] and hasattr(builtins, nombre):
        pide = 'python'
    return pide if pide not in reglas['abiertos'] else None

def _bloqueado(arbol, reglas):
    """Primera construcción que todavía no se ha desbloqueado: (desbloqueo, cómo se escribe, línea)."""
    hallados, propios = [], {'__name__', *_propios(arbol)}
    for n in ast.walk(arbol):
        tipo, texto = type(n).__name__, None
        if isinstance(n, ast.Name) and isinstance(n.ctx, ast.Load):
            pide = None if n.id in propios else 'python' if n.id.startswith('__') else _pide(n.id, reglas)
            texto = n.id
        elif isinstance(n, ast.Attribute):
            pide, texto = 'python' if n.attr.startswith('__') else None, n.attr
        else:
            if isinstance(n, ast.UnaryOp):
                tipo = type(n.op).__name__
            pide = reglas['sintaxis'].get(tipo)
            texto = reglas['escritura'].get(tipo, tipo)
        if pide and pide not in reglas['abiertos'] and hasattr(n, 'lineno'):
            hallados.append((n.lineno, n.col_offset, pide, texto))
    return min(hallados) if hallados else None

def _importados(arbol, archivos):
    for n in ast.walk(arbol):
        nombres = [a.name for a in n.names] if isinstance(n, ast.Import) else [n.module] if isinstance(n, ast.ImportFrom) else []
        yield from (x for x in nombres if x in archivos)

def _parecido(nombre, conocidos):
    iguales = [c for c in conocidos if c.lower() == nombre.lower()]
    return (iguales or difflib.get_close_matches(nombre, conocidos, 1, 0.6) or [None])[0]

def _ejecutar(archivos, principal, comandos, constantes, reglas):
    archivos = {nombre: codigo.translate(INVISIBLES) for nombre, codigo in json.loads(archivos).items()}
    comandos, constantes, reglas = json.loads(comandos), json.loads(constantes), json.loads(reglas)
    os.makedirs(RAIZ, exist_ok=True)
    for viejo in os.listdir(RAIZ):
        if viejo.endswith('.py'):
            os.remove(f'{RAIZ}/{viejo}')
    for nombre, codigo in archivos.items():
        with open(f'{RAIZ}/{nombre}.py', 'w', encoding='utf-8', errors='replace') as f:
            f.write(codigo)
    # Sin .pyc y sin módulos en memoria: cada ejecución usa el código actual.
    sys.dont_write_bytecode = True
    for nombre, modulo in list(sys.modules.items()):
        if (getattr(modulo, '__file__', None) or '').startswith(RAIZ + '/'):
            del sys.modules[nombre]
    importlib.invalidate_caches()
    linecache.clearcache()
    random.seed(reglas['azar'])
    if RAIZ not in sys.path:
        sys.path.insert(0, RAIZ)
    ruta = f'{RAIZ}/{principal}.py'
    # Sin lo bloqueado: así una variable llamada max funciona, y exec = exec no sirve para saltarse el árbol.
    integrados = {k: v for k, v in vars(builtins).items() if k.startswith('__') or not _pide(k, reglas)}
    ambito = {'__name__': '__main__', '__file__': ruta, '__builtins__': integrados}

    def fallo(tipo, mensaje, archivo, linea, sugerencia=None, texto=''):
        return json.dumps({'tipo': tipo, 'mensaje': mensaje, 'archivo': archivo, 'linea': linea or 1, 'sugerencia': sugerencia, 'texto': texto})

    try:
        arbol = compile(archivos[principal], ruta, 'exec', ast.PyCF_ONLY_AST)
        if olvido := _sin_parentesis(arbol, comandos):
            return fallo('SinParentesis', olvido.id, ruta, olvido.lineno)
        pendientes, vistos = [principal], set()
        while pendientes:
            nombre = pendientes.pop()
            if nombre in vistos:
                continue
            vistos.add(nombre)
            suyo = f'{RAIZ}/{nombre}.py'
            rama = arbol if nombre == principal else compile(archivos[nombre], suyo, 'exec', ast.PyCF_ONLY_AST)
            if bloqueo := _bloqueado(rama, reglas):
                linea, _, pide, texto = bloqueo
                return fallo('Bloqueado', f'{pide} {texto}', suyo, linea)
            for otro in _importados(rama, archivos):
                if otro in sys.stdlib_module_names:
                    return fallo('NombreOcupado', otro, suyo, 1)
                pendientes.append(otro)
        exec(compile(arbol, ruta, 'exec'), ambito)
    except KeyboardInterrupt:
        return fallo('Detenido', '', ruta, 1)
    except SystemExit:
        return None
    except SyntaxError as e:
        codigo = archivos.get(os.path.basename(e.filename or ruta)[:-3], '').splitlines()
        texto = codigo[e.lineno - 1] if e.lineno and e.lineno <= len(codigo) else ''
        primera = re.match(r'\\s*([a-z]+)\\b', texto)
        sugerencia = _parecido(primera[1], CLAVES) if primera and primera[1] not in [*CLAVES, 'print'] and texto.rstrip().endswith(':') else None
        return fallo(type(e).__name__, e.msg, e.filename or ruta, e.lineno, sugerencia, texto)
    except BaseException as e:
        # Solo las líneas del alumno, no las de este puente.
        pasos = [p for p in traceback.extract_tb(e.__traceback__) if p.filename.startswith(RAIZ + '/')]
        nombre = getattr(e, 'name', None) if isinstance(e, NameError) else None
        conocidos = [*comandos, *constantes, *(k for k in ambito if not k.startswith('__')), 'print', 'range', 'len', 'True', 'False', 'None', 'while', 'for', 'if', 'else', 'def']
        lugar = pasos[-1] if pasos else None
        if nombre and (pide := _pide(nombre, reglas)):
            return fallo('Bloqueado', f'{pide} {nombre}', lugar.filename, lugar.lineno)
        return fallo(type(e).__name__, str(e), lugar.filename if lugar else ruta, lugar.lineno if lugar else 1, _parecido(nombre, conocidos) if nombre else None)
    finally:
        # fsync entrega también la última línea aunque no acabe en salto.
        for salida in (sys.stdout, sys.stderr):
            salida.flush()
            os.fsync(salida.fileno())
    return None
`

/** Cómo se escribe cada construcción, para nombrarla en los avisos. */
const ESCRITURA: Record<string, string> = {
  While: 'while', Break: 'break', Continue: 'continue', If: 'if', IfExp: 'if', Not: 'not', BinOp: 'los operadores', Compare: 'las comparaciones', BoolOp: 'and / or', USub: 'el signo -',
  Assign: 'la asignación =', AugAssign: 'la asignación', AnnAssign: 'la asignación', NamedExpr: ':=', For: 'for', FunctionDef: 'def', Return: 'return', Lambda: 'lambda',
  List: 'la lista []', Tuple: 'la tupla (,)', Subscript: 'el índice []', ListComp: 'la lista por comprensión', Dict: 'el diccionario {}', Set: 'el conjunto {}',
  Import: 'import', ImportFrom: 'import', JoinedStr: 'la cadena f', ClassDef: 'class', Try: 'try', With: 'with', Raise: 'raise', GeneratorExp: 'un generador',
  Delete: 'del', Starred: 'el asterisco *', DictComp: 'el diccionario por comprensión', SetComp: 'el conjunto por comprensión', Global: 'global', Nonlocal: 'nonlocal', Assert: 'assert', Match: 'match', TypeAlias: 'type', TemplateStr: 'la cadena t',
  Yield: 'yield', YieldFrom: 'yield', TryStar: 'try', AsyncFunctionDef: 'async', AsyncFor: 'async', AsyncWith: 'async', Await: 'await',
}

const nombreArchivo = (ruta: string) => ruta.replace(/^.*\//, '').replace(/\.py$/, '')

/** Consultas seguidas, sin gastar un ciclo, a partir de las que el bucle ya no va a terminar. */
const MAX_CONSULTAS = 200_000

/** Devuelve null si termina bien. */
export function ejecutar(
  py: PyodideInterface,
  granja: Granja,
  archivos: Archivos,
  principal: string,
  oyente: Oyente = {},
): Fallo | null {
  let consultas = 0
  const llamar = (nombre: string, args: string, ruta: string, linea: number) => {
    try {
      const lista: unknown[] = JSON.parse(args)
      const { valor, ciclos } = granja.ejecutar(nombre, lista)
      consultas = ciclos ? 0 : consultas + 1
      if (consultas > MAX_CONSULTAS) throw new Error('Este bucle no termina nunca: solo consulta, y mientras se consulta no pasa el tiempo. Añade dentro una acción, por ejemplo esperar(1).')
      if (ciclos) oyente.alActuar?.({ nombre, arg: lista[0], valor, ciclos }, { archivo: nombreArchivo(ruta), linea })
      return JSON.stringify({ valor })
    } catch (e) {
      return JSON.stringify({ error: (e as Error).message })
    }
  }
  py.setStdout({ batched: (t) => oyente.alImprimir?.(t) })
  py.setStderr({ batched: (t) => oyente.alImprimir?.(t) })
  const comandos = JSON.stringify(Object.keys(COMANDOS))
  const constantes = JSON.stringify(Object.fromEntries(Object.entries(CONSTANTES).map(([k, c]) => [k, c.valor])))
  const piden = (o: Record<string, { requiere: string | null }>) => Object.entries(o).map(([k, c]) => [k, c.requiere])
  const propios = [...piden(COMANDOS), ...piden(CONSTANTES)]
  const reglas = JSON.stringify({
    sintaxis: SINTAXIS,
    escritura: ESCRITURA,
    nombres: { ...INTEGRADAS, ...Object.fromEntries(propios.filter(([, pide]) => pide)) },
    libres: propios.map(([nombre]) => nombre),
    // El azar también sale de la semilla: repetir la partida da lo mismo.
    azar: granja.estado.semilla * 1e6 + granja.estado.tick,
    abiertos: Object.keys(granja.estado.mejoras).filter((id) => abierto(granja.estado, id as keyof typeof granja.estado.mejoras)),
  })
  const ambito = py.toPy({})
  try {
    py.runPython(PUENTE, { globals: ambito })
    ambito.get('_preparar')(llamar, comandos, constantes)
    const json = ambito.get('_ejecutar')(JSON.stringify(archivos), principal, comandos, constantes, reglas)
    if (!json) return null
    const crudo: Crudo = JSON.parse(json)
    return {
      archivo: nombreArchivo(crudo.archivo),
      linea: crudo.linea,
      detenido: crudo.tipo === 'Detenido',
      ...explicar(crudo),
    }
  } finally {
    ambito.destroy()
  }
}
