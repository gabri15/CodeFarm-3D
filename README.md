# 🚜 CodeFarm 3D

> 🌱 Aprende a programar en Python cultivando una granja 3D. Tú escribes el código y NEO 🤖 lo ejecuta.

## 🎮 Probar el juego

### 👉 https://gabri15.github.io/CodeFarm-3D/

Funciona en el navegador, sin instalar nada, y muestra siempre la última versión de `main`.

🌍 Abrir en un idioma concreto: [🇪🇸 Español](https://gabri15.github.io/CodeFarm-3D/?lang=es) · [🇬🇧 English](https://gabri15.github.io/CodeFarm-3D/?lang=en) · [🇫🇷 Français](https://gabri15.github.io/CodeFarm-3D/?lang=fr)

## 📚 Contenido

[Características](#-características) · [Cómo se juega](#-cómo-se-juega) · [Misiones](#-misiones) · [Árbol de progreso](#-árbol-de-progreso) · [Logros](#-logros) · [Cultivos](#-cultivos) · [Comandos](#-comandos) · [Idiomas](#-idiomas) · [Tecnologías](#-tecnologías-utilizadas) · [Arquitectura](#-arquitectura) · [Desarrollo](#-desarrollo) · [Publicación](#-publicación-automática) · [Historial](#-historial-de-cambios)

## ✨ Características

- 🗺️ **25 misiones** en 4 capítulos, con explicación, pasos, pistas y solución.
- 🌳 **30 tecnologías** con funciones y mejoras, cada una con su explicación.
- 🏆 **24 logros** y ⭐ **75 estrellas**.
- 🌍 **3 idiomas** en la interfaz, la ayuda y los errores.
- ⌨️ **Editor** con colores, autocompletado y línea en ejecución resaltada.
- 🎃 **Cultivos con reglas propias**, laberintos y calabazas gigantes.
- 🔊 **Sonidos** y crecimiento animado de las plantas.
- 🎨 **Personalización** de NEO con colores y sombreros.
- 💾 **Guardado automático** en el navegador, sin cuentas.
- 📱 **Diseño adaptable** y vista 2D si no hay WebGL.

## 🎯 Cómo se juega

1. 📖 Lee la explicación de la misión.
2. ⌨️ Escribe el programa. Con **Ctrl + Espacio** ves los comandos disponibles.
3. ▶️ Pulsa **Ejecutar** (o **Ctrl + Intro**) y mira qué hace NEO.
4. ⭐ Consigue tres estrellas: completar la misión, gastar pocos ciclos y usar pocas líneas.
5. 🔬 Gasta los puntos de investigación (PI) en el árbol de progreso.

```python
for i in range(6):
    if puede_recolectar():
        recolectar()
    mover(Este)
```

💡 Cada misión da 8 PI y cada estrella nueva, 1 más. También se gana 1 PI por cada 5 cultivos, hasta 5 por programa.

## 🧭 Misiones

### 🌱 Capítulo 1: Primeros pasos

| N.º | Misión | Qué se aprende | Objetivo |
| --- | --- | --- | --- |
| 1 | **Hola, NEO** | Tu primera instrucción | Hierba recogida (1) |
| 2 | **En marcha** | Secuencias | Hierba recogida (4) |
| 3 | **Nada de repetir** | Bucles for | Hierba recogida (6) |
| 4 | **Toda la pradera** | Bucles anidados | Hierba recogida (16) |
| 5 | **Primeras semillas** | Sembrar y esperar | Arbustos recogidos (5) |
| 6 | **Manos a la tierra** | Preparar el terreno | Zanahorias recogidas (5) |

### 🧭 Capítulo 2: Decidir y contar

| N.º | Misión | Qué se aprende | Objetivo |
| --- | --- | --- | --- |
| 7 | **¿Está maduro?** | Condicionales | Maíz recogido (13) |
| 8 | **Plantas sedientas** | Riego | Zanahorias recogidas (6) |
| 9 | **Dibujar con arbustos** | Coordenadas | Arbustos en la diagonal (5) |
| 10 | **Cuenta conmigo** | Variables | Mazorcas exactas (10) |
| 11 | **En su punto** | Bucles while | Lechugas recogidas (5) |
| 12 | **Bosque de ajedrez** | Pares e impares | Madera recogida (24) en 100 ciclos como máximo |

### 🧩 Capítulo 3: Organizar el trabajo

| N.º | Misión | Qué se aprende | Objetivo |
| --- | --- | --- | --- |
| 13 | **Inventa una orden** | Funciones | Maíz recogido (36) |
| 14 | **Una función, dos cultivos** | Parámetros | Maíz y zanahorias (12) |
| 15 | **Cada planta, lo suyo** | Varias opciones | Maíz y zanahorias (24) |
| 16 | **El plan de siembra** | Listas | Variedades recogidas (6) |
| 17 | **La calabaza gigante** | Reintentar hasta lograrlo | Tamaño de la calabaza (3) |
| 18 | **El doble de maíz** | Optimizar | Mazorcas recogidas (12) en 40 ciclos como máximo |

### 🧠 Capítulo 4: Algoritmos

| N.º | Misión | Qué se aprende | Objetivo |
| --- | --- | --- | --- |
| 19 | **El girasol campeón** | Buscar el máximo | Girasol campeón (1) |
| 20 | **Ruta por satélite** | Listas de coordenadas | Plantas localizadas (10) en 45 ciclos como máximo |
| 21 | **De mayor a menor** | Recorrer en orden | Girasoles en orden (6) |
| 22 | **Cactus en fila** | Ordenar | Cactus recogidos (36) |
| 23 | **El pasillo** | Detectar muros | Tesoro (1) |
| 24 | **El gran laberinto** | La regla de la mano derecha | Tesoro (1) |
| 25 | **La granja maestra** | Proyecto final | Pedido completado (28) en 220 ciclos como máximo |

## 🌳 Árbol de progreso

🎯 Se empieza con **Control básico** (`recolectar` y `mover`) y se avanza por cuatro ramas.

### 🔁 Automatización

| Tecnología | Desbloquea | Coste | Requiere |
| --- | --- | --- | --- |
| **Repetición** | `for` `range` `pass` | 5 PI | Control básico |
| **Decisiones** | `if` `else` `puede_recolectar` `not` | 5 PI | Repetición |
| **Repetir mientras** | `while` | 7 PI | Decisiones, Variables |
| **Funciones** | `def` `global` | 8 PI | Repetir mientras |
| **Parámetros** | `def nombre(valor)` `return` | 7 PI | Funciones |
| **Varias opciones** | `elif` | 4 PI | Decisiones, Posición |
| **Depuración** | `print` `break` `continue` | 4 PI | Repetición |

### 🌿 Agronomía

| Tecnología | Desbloquea | Coste | Requiere |
| --- | --- | --- | --- |
| **Siembra** | `sembrar` `esperar` | 5 PI | Control básico |
| **Arado** | `arar` | 5 PI | Siembra |
| **Riego** | `regar` | 6 PI | Arado |
| **Árboles** | Dan tres unidades de madera. | 6 PI | Siembra |
| **Reconocer plantas** | `cultivo` `madurez` | 6 PI | Arado, Decisiones |
| **Calabazas** | Caprichosas, pero se fusionan. | 8 PI | Reconocer plantas |
| **Abono** | `abonar` | 7 PI | Riego |
| **Cactus** | `intercambiar` | 8 PI | Medir |
| **Semillas selectas** | Todo lo sembrado madura un ciclo antes. | 9 PI | Abono |

### 📊 Datos y sensores

| Tecnología | Desbloquea | Coste | Requiere |
| --- | --- | --- | --- |
| **Posición** | `pos_x` `pos_y` `tamano` | 5 PI | Control básico |
| **Variables** | `=` `+=` | 6 PI | Posición |
| **Cálculo y lógica** | `%` `//` `and` `or` `min` `max` `abs` `int` `str` | 6 PI | Variables |
| **Listas** | `[ ]` `len` `append` `pop` `in` | 8 PI | Variables, Repetición |
| **Medir** | `medir` | 8 PI | Listas |
| **Inventario y reloj** | `inventario` `ciclo` | 5 PI | Variables |

### 🤖 Ingeniería de NEO

| Tecnología | Desbloquea | Coste | Requiere |
| --- | --- | --- | --- |
| **Motor ágil** | Muestra el control de velocidad. | 7 PI | Control básico |
| **Taller de pintura** | Elige el color de NEO. | 3 PI | Control básico |
| **Sombrerería** | Cuatro sombreros para NEO. | 5 PI | Taller de pintura |
| **Motor turbo** | Velocidad 5×. | 10 PI | Motor ágil, Repetición |
| **GPS** | `ir_a` | 8 PI | Posición |
| **Radar** | `explorar` | 6 PI | GPS, Decisiones |
| **Explorador de laberintos** | `puede_mover` | 9 PI | GPS, Repetir mientras |

## 🏆 Logros

|  | Logro | Descripción |
| --- | --- | --- |
| 👋 | **Hola, mundo** | Has ejecutado tu primer programa. Todos los programadores empezaron así. |
| 🩹 | **Errar es humano** | Tu programa ha dado un error. El mensaje dice la línea y el motivo: leerlo con calma es media solución. |
| 🌀 | **Bucle infinito** | Tu programa no terminaba nunca y NEO lo ha parado. Revisa qué debería cambiar dentro del bucle. |
| 🌿 | **Jardinero** | Has plantado un arbusto. Crece sobre césped y da madera. |
| 🥕 | **¿Qué hay de nuevo?** | Has plantado una zanahoria. Necesita tierra arada. |
| 🌳 | **Guardabosques** | Has plantado un árbol. Da el triple, pero necesita espacio. |
| 🎃 | **Noche de calabazas** | Has plantado una calabaza. Una de cada cuatro se pudre. |
| 🌻 | **Mirando al sol** | Has recogido un girasol. Sus pétalos se miden con un sensor. |
| 🥀 | **Huele raro** | Se te ha podrido una planta. Las lechugas no esperan y las calabazas son caprichosas. |
| 🏆 | **Récord de la feria** | Has recogido una calabaza gigante. Cuanto mayor es el cuadrado, más multiplica. |
| 🌵 | **Todo en orden** | Has recogido una fila entera de cactus ordenados. |
| 🧱 | **¡Ay!** | NEO se ha chocado con un muro. Puedes comprobar el paso antes de moverte. |
| 🗝️ | **Hilo de Ariadna** | Has resuelto el gran laberinto con un algoritmo. |
| 🧩 | **Inventor** | Has usado una función creada por ti. |
| 🌾 | **Pajar lleno** | Has recogido 50 de hierba. |
| 🧺 | **Cesta llena** | Has recogido 100 unidades en total. |
| 🚜 | **Agricultura a gran escala** | Has recogido 500 unidades en total. |
| ⭐ | **Trabajo redondo** | Has conseguido las tres estrellas de una misión: completa, rápida y breve. |
| 🌟 | **Constelación** | Has reunido 30 estrellas. |
| 💫 | **Galaxia** | Tienes todas las estrellas. No hay programa que se te resista. |
| 🔬 | **Investigador** | Has desbloqueado 10 tecnologías. |
| 🧠 | **Sabelotodo** | Has completado el árbol tecnológico. |
| 🌱 | **Raíces** | Has terminado el primer capítulo. |
| 👑 | **Leyenda de la granja** | Has completado las 25 misiones. |

## 🌾 Cultivos

|  | Planta | Ciclos hasta madurar | Particularidad |
| --- | --- | --- | --- |
| 🌾 | Hierba | 4 | Crece sola en el césped |
| 🌿 | Arbusto | 4 | Crece sobre césped |
| 🥕 | Zanahoria | 5 | Necesita tierra arada |
| 🌽 | Maíz | 4 | Necesita tierra arada |
| 🥬 | Lechuga | 4 | Se pudre si se deja madura más de 24 ciclos |
| 🌳 | Árbol | 7 | Da 3 unidades; pegado a otros árboles crece más despacio |
| 🎃 | Calabaza | 6 | 1 de cada 4 se pudre; las sanas se fusionan en una gigante |
| 🌻 | Girasol | 5 | Tiene de 7 a 15 pétalos, que se pueden medir |
| 🌵 | Cactus | 5 | Una fila ordenada multiplica la cosecha |

🗝️ En los laberintos, además, hay un **tesoro** escondido.

## 🧰 Comandos

Los nombres en español y en inglés funcionan siempre, sea cual sea el idioma elegido.

| Español | Inglés | Qué hace |
| --- | --- | --- |
| `recolectar()` | `harvest()` | Recoge la planta madura de la casilla. Gasta 1 ciclo. |
| `mover(dirección)` | `move()` | Avanza una casilla. Gasta 1 ciclo. Fuera de los laberintos, los bordes se conectan. |
| `sembrar("cultivo")` | `plant()` | Planta el cultivo que indiques. Gasta 1 ciclo. |
| `esperar(ciclos)` | `wait()` | Deja pasar de 1 a 25 ciclos. |
| `arar()` | `till()` | Convierte el césped en tierra de cultivo. Gasta 1 ciclo. |
| `regar()` | `water()` | Adelanta dos etapas el crecimiento. Gasta 1 ciclo. |
| `abonar()` | `fertilize()` | La planta dará el doble. Gasta 1 ciclo. |
| `intercambiar(dirección)` | `swap()` | Cambia la planta por la vecina. Gasta 1 ciclo. |
| `ir_a(x, y)` | `go_to()` | Viaja a la columna x y la fila y. Gasta 2 ciclos. |
| `puede_recolectar()` | `can_harvest()` | True si la planta está madura. No gasta ciclos. |
| `puede_mover(dirección)` | `can_move()` | True si no hay un muro en esa dirección. |
| `explorar(dirección)` | `scout()` | True si la casilla vecina tiene una planta madura. |
| `cultivo()` | `crop()` | Nombre de la planta: "hierba", "maiz", "podrida", "vacio"... |
| `madurez()` | `ripeness()` | Etapas que ha crecido la planta. |
| `medir(dirección)` | `measure()` | Tamaño de la planta actual o de la vecina. |
| `pos_x()` | `pos_x()` | Columna de NEO, desde 0. |
| `pos_y()` | `pos_y()` | Fila de NEO, desde 0. |
| `tamano()` | `world_size()` | Casillas por lado de la parcela. |
| `inventario("cultivo")` | `stock()` | Unidades recogidas, en total o de un cultivo. |
| `ciclo()` | `tick_count()` | Ciclos transcurridos. |

🐍 **Python admitido:** `for`, `while`, `if/elif/else`, funciones con parámetros y `return`, `global`, `break`, `continue`, listas, `print`, `range`, `len`, `min`, `max`, `abs`, `int`, `str` y operadores aritméticos y lógicos.

⚠️ Es un intérprete educativo propio, no CPython: no admite importaciones, clases ni diccionarios.

## 🌍 Idiomas

| Idioma | Interfaz, misiones y errores | Comandos en los ejemplos |
| --- | --- | --- |
| 🇪🇸 Español | ✅ | Español: `recolectar()` |
| 🇬🇧 Inglés | ✅ | Inglés: `harvest()` |
| 🇫🇷 Francés | ✅ | Inglés: `harvest()` |

🔎 El juego detecta el idioma del navegador. Se puede cambiar en la cabecera y se recuerda para la próxima vez.

## 🔧 Tecnologías utilizadas

| | Tecnología | Para qué |
| --- | --- | --- |
| 🧱 | HTML, CSS y JavaScript nativos | Toda la interfaz, sin frameworks ni transpilación |
| 🧊 | Babylon.js (WebGL) | Escena 3D, sombras y partículas |
| 🖼️ | Canvas 2D | Vista alternativa sin WebGL |
| 🔊 | Web Audio API | Sonidos sintetizados, sin archivos de audio |
| 💾 | localStorage | Partida, idioma y sonido |
| 🟢 | Node.js 18 o posterior | Construcción y pruebas, sin dependencias de npm |
| ⚙️ | GitHub Actions y GitHub Pages | Pruebas y publicación |

## 📐 Arquitectura

La simulación no depende del navegador: por eso las pruebas pueden jugar la campaña entera en Node.js.

```mermaid
flowchart TD
    E["⌨️ Editor<br/>editor.js · autocomplete.js"] -->|código| P["🐍 Intérprete<br/>interpreter.js"]
    P --> V["🌳 Validación<br/>progression.js"]
    V -->|programa permitido| F["🌾 Simulación<br/>logic.js"]
    M["🗺️ Misiones<br/>missions.js"] --> F
    F -->|sucesos| A["🎛️ Aplicación<br/>app.js"]
    A --> W["🧊 Vista 3D o 2D<br/>world.js · fallback.js"]
    A --> S["🔊 Sonido<br/>sound.js"]
    A --> G["💾 localStorage"]
    I["🌍 Textos<br/>i18n.js · i18n/"] --> A
```

1. ⌨️ El **editor** entrega el código al **intérprete**, que lo convierte en un árbol sintáctico.
2. 🌳 La **progresión** comprueba que solo se usan tecnologías desbloqueadas.
3. 🌾 El intérprete ejecuta el programa paso a paso sobre la **simulación**, con un límite de 15.000 pasos para detener bucles infinitos.
4. 🎛️ Tras cada acción, la **aplicación** actualiza la escena, el sonido, los objetivos y la partida.

```text
📁 src/                Fuente editable
   index.html          Interfaz y punto de entrada
   style.css           Estilos adaptables
   app.js              Interfaz, ejecución y persistencia
   i18n.js             Idiomas y nombres de los comandos
   i18n/               Textos: es.js, en.js y fr.js
   interpreter.js      Intérprete educativo de Python
   missions.js         Parcela, objetivo, código inicial y solución
   logic.js            Simulación de la granja y comandos de NEO
   progression.js      Árbol, estrellas, logros y partida guardada
   autocomplete.js     Catálogo de comandos y sugerencias
   editor.js           Colores, línea en ejecución y sugerencias
   sound.js            Efectos de sonido
   world.js            Escena 3D
   fallback.js         Vista 2D
   vendor/             Babylon.js y su licencia Apache-2.0
📁 dist/               Distribución generada desde src/
📁 scripts/build.cjs   Generador de dist/
📁 .github/workflows/  Pruebas y publicación
🧪 test.cjs            Pruebas automáticas
```

## 💻 Desarrollo

Requisitos: Node.js 18 o posterior y Python 3, solo para el servidor local de ejemplo.

```bash
git clone https://github.com/gabri15/CodeFarm-3D.git
cd CodeFarm-3D
npm run build
python3 -m http.server 8000 --directory dist
```

🌐 Abre http://localhost:8000. Modifica siempre `src/` y vuelve a ejecutar `npm run build`.

### 🧪 Pruebas

```bash
npm test
```

Resuelven las 25 misiones en los tres idiomas usando solo las tecnologías que exige cada una, y comprueban que los puntos bastan sin repetir misiones. También cubren los textos, las mecánicas, el lenguaje, el árbol, los logros, el autocompletado y las partidas dañadas.

### 🧩 Ampliar el juego

- 🗺️ **Misiones:** añade un objeto en `src/missions.js`, con sus tecnologías en `needs`, y sus textos en `src/i18n/`.
- 🌳 **Tecnologías y logros:** añádelos en `src/progression.js` y descríbelos en `src/i18n/`.
- 🧰 **Comandos:** impleméntalos en `src/logic.js`, ponles nombre en inglés en `src/i18n.js`, asígnalos a una tecnología en `unlocks` y añade su ficha en `src/autocomplete.js`.
- 🌾 **Cultivos:** decláralos en `crops` (`src/logic.js`) y dibújalos en `src/world.js` y `src/fallback.js`.
- 🌍 **Idiomas:** copia `src/i18n/en.js`, tradúcelo y añádelo a `src/i18n.js` y a `src/index.html`.

## 🚀 Publicación automática

🔄 Cada cambio en `main` pasa las pruebas y, si van bien, se publica en GitHub Pages con `.github/workflows/pages.yml`. En las pull requests se ejecutan las pruebas, sin publicar.

📌 En una copia del repositorio, activa **Settings → Pages → Source: GitHub Actions**. Con una cuenta gratuita, el repositorio debe ser público.

## 📝 Historial de cambios

### 🚀 3.0: campaña de 25 misiones
- La campaña pasa de 12 a 25 misiones, con explicación, pasos, pistas, solución y tres estrellas (completar, ciclos y líneas).
- Plantas nuevas: hierba, arbustos, árboles, girasoles y cactus. Las lechugas y las calabazas se pueden pudrir.
- Mecánicas nuevas: arar, medir, intercambiar, calabaza gigante, cactus ordenados y laberintos con tesoro.
- El árbol pasa de 24 a 30 tecnologías y se añaden 24 logros y los sombreros de NEO.
- Interfaz, mensajes de error y ayuda en español, inglés y francés; comandos en español y en inglés.
- Cada ejecución empieza con la granja recién preparada.
- Las partidas anteriores conservan tecnologías, puntos y color; la campaña empieza de nuevo.
- Publicación automática en GitHub Pages.

### ✨ 2.0: editor, árbol y sonido
- La campaña pasa de 6 a 12 misiones y el árbol, de 12 a 24 tecnologías, con una rama para mejorar a NEO.
- Editor bajo la granja, con colores, línea en ejecución y autocompletado de los comandos desbloqueados.
- La velocidad se desbloquea en el árbol.
- Explicación al desbloquear tecnologías, abrir ramas y completar misiones.
- Efectos de sonido y crecimiento animado de los cultivos.
- Intérprete reescrito: `elif`, `return`, parámetros, listas y errores más claros.

### 🩹 Correcciones iniciales
- La brújula y el movimiento coinciden en la vista 3D.
- `and`, `or` y `not` se comportan como en Python, y `#` se admite dentro de los textos.
- Una partida guardada dañada ya no impide arrancar el juego.

## 💡 Inspiración

Algunas mecánicas se inspiran en *The Farmer Was Replaced*. Los textos, el código y los gráficos son propios, y el proyecto no está relacionado con sus autores.
