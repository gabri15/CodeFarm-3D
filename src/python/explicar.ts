// Convierte los errores de Python en una explicación útil: qué regla se ha incumplido y cómo se arregla.
import { ARBOL, textoCoste, type Mejora } from '../sim/arbol.ts'

export interface Crudo {
  tipo: string
  mensaje: string
  archivo: string
  linea: number
  sugerencia: string | null
  /** La línea del error, si es de sintaxis. */
  texto: string
}

/** Costumbres de otros lenguajes que Python solo contesta con «invalid syntax». Se miran en la línea del error. */
const DE_FUERA: [RegExp, string][] = [
  [/^\s*else\s+if\b/, 'En Python, `else if` se escribe `elif`.'],
  [/^\s*for\s*\(.*;/, 'El `for` de Python recorre una secuencia: `for i in range(3):`.'],
  [/^\s*(function|void)\b/, 'Las funciones se definen con `def nombre():`.'],
  [/^\s*(if|elif|else|while|for|def)\b.*\{\s*$|^\s*\}/, 'En Python los bloques no llevan llaves: la línea termina en `:` y lo de dentro va sangrado.'],
  [/^\s*\/[/*]/, 'Los comentarios empiezan por `#`.'],
  [/^\s*(if|elif|while)\b.*\bthen\b/, 'Python no usa `then`: la condición termina en `:`.'],
  [/^\s*do\b/, 'Python no tiene `do`. Usa `while True:` y sal con `break`.'],
  [/&&|\|\|/, '`&&` y `||` se escriben `and` y `or`.'],
  [/\+\+|--/, '`++` y `--` no existen en Python. Usa `+= 1` o `-= 1`.'],
  [/!(?!=)/, '`!` no niega en Python: se escribe `not`.'],
]

/** De la más concreta a la más general. `$1` es lo que captura la expresión. */
const REGLAS: [RegExp, string][] = [
  [/^ErrorDeGranja: (.+)/, '$1'], // Ya vienen explicados desde sim/granja.ts
  [/^SinParentesis: (.+)/, '`$1` sin paréntesis nombra la función, pero no la llama. Escribe `$1()`.'],
  [/^NombreOcupado: (.+)/, '`$1` ya es un módulo de Python. Ponle otro nombre a tu archivo.'],
  [/^SyntaxError: expected ':'/, 'Falta `:` al final. Las líneas que abren un bloque (`while`, `for`, `if`, `else`, `def`) terminan en dos puntos.'],
  [/^IndentationError: expected an indented block after '(\w+)'/, 'El bloque de `$1` está vacío. Lo que pertenece al bloque va sangrado un nivel (Tab).'],
  [/^IndentationError: expected an indented block/, 'Esta línea debería ir sangrada un nivel (Tab).'],
  [/^IndentationError: unexpected indent/, 'Sangría de más: ninguna línea anterior abre un bloque aquí.'],
  [/^(IndentationError: unindent|TabError)/, 'La sangría no coincide con la de ningún bloque abierto.'],
  [/^SyntaxError: '(.)' was never closed/, '`$1` se abre y no se cierra.'],
  [/^SyntaxError: unmatched '(.)'/, '`$1` se cierra sin haberse abierto.'],
  [/^SyntaxError: unterminated string/, 'Cadena sin cerrar: faltan las comillas finales.'],
  [/^SyntaxError: invalid character '[“”‘’«»]'/, 'Comillas tipográficas, seguramente de copiar y pegar. En Python son rectas: `"`.'],
  [/^SyntaxError: Missing parentheses in call to 'print'/, '`print` es una función: `print("hola")`.'],
  [/^SyntaxError: '(\w+)' outside function/, '`$1` solo puede ir dentro de una función.'],
  [/^SyntaxError: '(\w+)' (outside|not properly in) loop/, '`$1` solo puede ir dentro de un bucle.'],
  [/^SyntaxError: cannot assign to/, 'A la izquierda de `=` va el nombre de una variable. Para comparar se usa `==`.'],
  [/^SyntaxError: .*instead of '='/, '`=` asigna; para comparar se usa `==`.'],
  [/^SyntaxError: .*forgot a comma/, 'Falta una coma entre dos valores, o algún signo entre ellos.'],
  [/^SyntaxError/, 'Python no puede analizar esta línea. Revisa los signos y que haya una sola instrucción por línea.'],
  [/^NameError: name '(.+?)'/, '`$1` no está definido.'],
  [/^UnboundLocalError.*'(.+?)'/, '`$1` se usa antes de asignarle un valor. Dentro de una función, asignar crea una variable local, que tapa a lo que se llame igual fuera.'],
  [/^ZeroDivisionError/, 'División entre cero.'],
  [/^IndexError/, 'Índice fuera de rango. El primero es el 0 y el último, `len(lista) - 1`.'],
  [/^KeyError: (.+)/, 'El diccionario no tiene la clave $1.'],
  [/^TypeError: (\w+)\(\) missing/, 'A la llamada `$1()` le faltan argumentos.'],
  [/^TypeError: (\w+)\(\) takes/, 'La llamada `$1()` lleva argumentos de más.'],
  [/^(Type|Attribute)Error: .*NoneType/, 'Uno de los valores es `None`, que significa «nada». Lo devuelven las funciones sin resultado, como `mover()`, y `cultivo()` o `edad()` en una celda vacía.'],
  [/^TypeError: '(\w+)' object is not callable/, 'Esto es un valor de tipo `$1`, no una función, y lleva paréntesis. Si una variable tuya se llama como una función, cámbiale el nombre.'],
  [/^TypeError: 'int' object is not iterable/, 'Un entero no se puede recorrer. Para repetir n veces, `range(n)`.'],
  [/^TypeError: .*cannot be interpreted as an integer/, 'Aquí hace falta un entero. Para dividir sin decimales, `//`; para convertir, `int(valor)`.'],
  [/^TypeError: can only concatenate str/, 'No se puede concatenar texto con un número. Usa `print(texto, numero)` o `str(numero)`.'],
  [/^TypeError: unsupported operand/, 'Los dos lados del operador son de tipos incompatibles.'],
  [/^TypeError: '.+' not supported between/, 'Esos dos valores son de tipos distintos y no se pueden ordenar.'],
  [/^(TypeError: cannot unpack|ValueError: .*values to unpack)/, 'El número de variables no coincide con el de valores que se reparten.'],
  [/^TypeError/, 'Un valor no es del tipo que se espera aquí.'],
  [/^ValueError: invalid literal for int\(\) with base 10: (.+)/, '$1 no se puede convertir en un entero.'],
  [/^AttributeError: module '(.+?)' has no attribute '(.+?)'/, 'El módulo `$1` no tiene `$2`.'],
  [/^AttributeError: '(.+?)' object has no attribute '(.+?)'/, 'Los valores de tipo `$1` no tienen `$2`.'],
  [/^ModuleNotFoundError: No module named '(.+?)'/, 'No existe ningún archivo ni módulo `$1`.'],
  [/^(ImportError|AttributeError): .*partially initialized module/, 'Dos archivos se importan el uno al otro. Pasa lo que comparten a un tercero.'],
  [/^ImportError: cannot import name '(.+?)' from '(.+?)'/, '`$2` no define `$1`.'],
  [/^RecursionError/, 'Recursión sin caso base: la función se llama a sí misma indefinidamente.'],
  [/^RuntimeError: .*changed size during iteration/, 'No se pueden añadir ni quitar elementos mientras se recorre la colección. Recorre una copia: `list(coleccion)`.'],
  [/^MemoryError/, 'El programa pide más memoria de la que hay. Busca una colección que crezca sin parar.'],
  [/^AssertionError/, 'La condición de `assert` es falsa.'],
  [/^(\w+)/, 'El programa se ha parado con un error `$1`.'],
]

export function explicar({ tipo, mensaje, sugerencia, texto }: Crudo): { explicacion: string; original: string } {
  if (tipo === 'Bloqueado') {
    const corte = mensaje.indexOf(' ')
    const que = mensaje.slice(corte + 1)
    const nodo = ARBOL[mensaje.slice(0, corte) as Mejora]
    return { explicacion: `Falta desbloquear ${/ /.test(que) ? que : `\`${que}\``}. Es «${nodo.nombre}», en el árbol: ${textoCoste(nodo.coste(0))}.`, original: '' }
  }
  const original = `${tipo}: ${mensaje}`
  const propio = /^(ErrorDeGranja|SinParentesis|NombreOcupado)$/.test(tipo)
  const deFuera = tipo === 'SyntaxError' && DE_FUERA.find(([patron]) => patron.test(texto))
  if (deFuera) return { explicacion: deFuera[1], original }
  const [patron, regla] = REGLAS.find(([p]) => p.test(original))!
  const hallado = original.match(patron)!
  const explicacion = regla.replace(/\$([12])/g, (_, k) => hallado[k])
  return {
    explicacion: sugerencia && sugerencia !== hallado[1] ? `${explicacion} ¿Querías decir \`${sugerencia}\`?` : explicacion,
    original: propio ? '' : original,
  }
}
