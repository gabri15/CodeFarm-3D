// El árbol de desbloqueos: cultivos, mejoras de la granja y partes de Python.
// Nada viene regalado, ni siquiera los bucles. Cada nodo se paga con lo que se cosecha.

export const RECURSOS = ['trigo', 'fruta', 'maiz', 'azafran'] as const
export type Recurso = (typeof RECURSOS)[number]
export type Coste = Partial<Record<Recurso, number>>

export const IDS = [
  'bucle', 'velocidad', 'terreno', 'rinde', 'condicion', 'consola', 'operadores', 'sensores', 'variables', 'para',
  'funciones', 'listas', 'modulos', 'diccionarios', 'python', 'frutal', 'maiz', 'azafran', 'lidar',
] as const
export type Mejora = (typeof IDS)[number]

export interface Nodo {
  /** null: cuelga del programa inicial. */
  padre: Mejora | null
  nombre: string
  clase: 'python' | 'cultivo' | 'granja'
  /** Lo que se ve en la ficha del árbol. */
  muestra: string
  efecto: string
  max: number
  coste: (nivel: number) => Coste
}

const n = Math.round

export const ARBOL: Record<Mejora, Nodo> = {
  bucle: { padre: null, nombre: 'Bucle while', clase: 'python', muestra: 'while', efecto: 'Repite un bloque mientras se cumpla una condición. Incluye break y continue.', max: 1, coste: () => ({ trigo: 5 }) },
  velocidad: { padre: 'bucle', nombre: 'Velocidad', clase: 'granja', muestra: 'velocidad', efecto: 'Los ciclos duran un 28 % menos.', max: 8, coste: (k) => ({ trigo: n(10 * 2 ** k), ...(k > 2 && { fruta: n(60 * 2.3 ** (k - 3)) }) }) },
  terreno: { padre: 'bucle', nombre: 'Terreno', clase: 'granja', muestra: 'terreno', efecto: 'Una fila y una columna más.', max: 7, coste: (k) => ({ trigo: n(20 * 2 ** k), ...(k > 0 && { fruta: n(40 * 2.3 ** (k - 1)) }), ...(k > 3 && { maiz: n(80 * 2.2 ** (k - 4)) }) }) },
  rinde: { padre: 'terreno', nombre: 'Rendimiento del trigo', clase: 'cultivo', muestra: 'trigo', efecto: 'Una unidad más por cada trigo recolectado.', max: 5, coste: (k) => ({ trigo: n(30 * 2.5 ** k) }) },
  condicion: { padre: 'bucle', nombre: 'Condicional', clase: 'python', muestra: 'if  else', efecto: 'Ejecuta un bloque solo si se cumple una condición. Añade not y el sensor puede_recolectar().', max: 1, coste: () => ({ trigo: 15 }) },
  consola: { padre: 'condicion', nombre: 'Consola', clase: 'python', muestra: 'print()', efecto: 'Escribe en la ventana de salida. Añade ciclo() y cantidad().', max: 1, coste: () => ({ trigo: 20 }) },
  operadores: { padre: 'condicion', nombre: 'Operadores', clase: 'python', muestra: '+  %  ==  and', efecto: 'Aritmética, comparaciones y lógica.', max: 1, coste: () => ({ trigo: 30 }) },
  sensores: { padre: 'operadores', nombre: 'Sensores', clase: 'python', muestra: 'pos_x()', efecto: 'Posición del robot, tamaño del terreno y estado de la celda.', max: 1, coste: () => ({ trigo: 40 }) },
  variables: { padre: 'operadores', nombre: 'Variables', clase: 'python', muestra: 'x = 0', efecto: 'Guarda valores con nombre.', max: 1, coste: () => ({ trigo: 60 }) },
  para: { padre: 'variables', nombre: 'Bucle for', clase: 'python', muestra: 'for  range', efecto: 'Recorre una secuencia o repite un número exacto de veces.', max: 1, coste: () => ({ trigo: 100 }) },
  funciones: { padre: 'variables', nombre: 'Funciones', clase: 'python', muestra: 'def f():', efecto: 'Define tus propias órdenes, con parámetros y return.', max: 1, coste: () => ({ trigo: 120, fruta: 60 }) },
  listas: { padre: 'para', nombre: 'Listas y tuplas', clase: 'python', muestra: '[a, b]', efecto: 'Colecciones ordenadas. Añade len, min, max, sum y sorted.', max: 1, coste: () => ({ trigo: 120, fruta: 200 }) },
  modulos: { padre: 'funciones', nombre: 'Módulos', clase: 'python', muestra: 'import', efecto: 'Reparte el programa en varios archivos y usa la biblioteca estándar.', max: 1, coste: () => ({ trigo: 200, fruta: 400 }) },
  diccionarios: { padre: 'listas', nombre: 'Diccionarios y conjuntos', clase: 'python', muestra: '{k: v}', efecto: 'Asocia claves con valores y busca en tiempo constante.', max: 1, coste: () => ({ maiz: 200 }) },
  python: { padre: 'modulos', nombre: 'Python completo', clase: 'python', muestra: 'class  try', efecto: 'Clases, excepciones, generadores y todo lo demás.', max: 1, coste: () => ({ azafran: 50 }) },
  frutal: { padre: 'condicion', nombre: 'Frutal', clase: 'cultivo', muestra: 'frutal', efecto: 'Rinde cinco veces más en suelo fértil. Añade es_fertil(). Cada nivel suma cosecha.', max: 4, coste: (k) => (k ? { trigo: n(60 * 2 ** k), fruta: n(150 * 3 ** (k - 1)) } : { trigo: 50 }) },
  maiz: { padre: 'frutal', nombre: 'Maíz', clase: 'cultivo', muestra: 'maíz', efecto: 'Se poliniza por el viento: rinde más junto a otro maíz maduro. Cada nivel suma cosecha.', max: 4, coste: (k) => (k ? { fruta: n(500 * 2.4 ** (k - 1)), maiz: n(120 * 2.8 ** (k - 1)) } : { trigo: 150, fruta: 250 }) },
  azafran: { padre: 'maiz', nombre: 'Azafrán', clase: 'cultivo', muestra: 'azafrán', efecto: 'Florece en un momento imprevisible y dura poco. Cada nivel suma cosecha.', max: 4, coste: (k) => (k ? { maiz: n(600 * 2.4 ** (k - 1)), azafran: n(25 * 2.4 ** (k - 1)) } : { fruta: 900, maiz: 300 }) },
  lidar: { padre: 'maiz', nombre: 'LiDAR', clase: 'granja', muestra: 'escanear()', efecto: 'Localiza lo que está maduro a tres celdas o menos.', max: 1, coste: () => ({ fruta: 600, maiz: 150 }) },
}

/** Qué desbloqueo pide cada construcción de Python (nodos del módulo ast). */
export const SINTAXIS: Record<string, Mejora> = {
  While: 'bucle', Break: 'bucle', Continue: 'bucle',
  If: 'condicion', IfExp: 'condicion', Not: 'condicion',
  BinOp: 'operadores', Compare: 'operadores', BoolOp: 'operadores', USub: 'operadores',
  Assign: 'variables', AugAssign: 'variables', AnnAssign: 'variables', NamedExpr: 'variables',
  For: 'para',
  FunctionDef: 'funciones', Return: 'funciones', Lambda: 'funciones', Global: 'funciones', Nonlocal: 'funciones',
  List: 'listas', Tuple: 'listas', Subscript: 'listas', ListComp: 'listas', Starred: 'listas', Delete: 'listas',
  Dict: 'diccionarios', Set: 'diccionarios', DictComp: 'diccionarios', SetComp: 'diccionarios',
  Import: 'modulos', ImportFrom: 'modulos',
  JoinedStr: 'consola', TemplateStr: 'consola',
  ClassDef: 'python', TypeAlias: 'python', Try: 'python', TryStar: 'python', With: 'python', Raise: 'python', Assert: 'python', Match: 'python', Yield: 'python', YieldFrom: 'python', GeneratorExp: 'python', AsyncFunctionDef: 'python', AsyncFor: 'python', AsyncWith: 'python', Await: 'python',
}

/** Funciones propias de Python. Las que no estén aquí piden «Python completo». */
export const INTEGRADAS: Record<string, Mejora> = {
  print: 'consola', str: 'consola',
  abs: 'operadores', int: 'operadores', float: 'operadores', bool: 'operadores', round: 'operadores', divmod: 'operadores',
  range: 'para',
  len: 'listas', min: 'listas', max: 'listas', sum: 'listas', sorted: 'listas', reversed: 'listas', enumerate: 'listas', zip: 'listas', list: 'listas', tuple: 'listas', any: 'listas', all: 'listas', map: 'listas', filter: 'listas',
  dict: 'diccionarios', set: 'diccionarios', frozenset: 'diccionarios',
}

export const NOMBRE_RECURSO: Record<Recurso, string> = { trigo: 'trigo', fruta: 'fruta', maiz: 'maíz', azafran: 'azafrán' }
export const textoCoste = (c: Coste) => (Object.entries(c) as [Recurso, number][]).map(([r, v]) => `${v} de ${NOMBRE_RECURSO[r]}`).join(' y ')
