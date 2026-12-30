# 🚜 CodeFarm 3D

> 🌱 Aprende a programar en Python cultivando una granja 3D. Tú escribes el código y NEO 🤖 lo ejecuta.

## 🎮 Probar el juego

### 👉 https://gabri15.github.io/CodeFarm-3D/

Funciona en el navegador, sin instalar nada, y muestra siempre la última versión de `main`.

🌍 Abrir en un idioma concreto: [🇪🇸 Español](https://gabri15.github.io/CodeFarm-3D/?lang=es) · [🇬🇧 English](https://gabri15.github.io/CodeFarm-3D/?lang=en) · [🇫🇷 Français](https://gabri15.github.io/CodeFarm-3D/?lang=fr) · [🇵🇹 Português](https://gabri15.github.io/CodeFarm-3D/?lang=pt)

## 📚 Contenido

[Características](#-características) · [Cómo se juega](#-cómo-se-juega) · [Misiones](#-misiones) · [Árbol de progreso](#-árbol-de-progreso) · [Logros](#-logros) · [Recompensas](#-recompensas) · [Tienda](#-tienda-y-banderas) · [Reto diario](#-reto-diario) · [El Laboratorio](#-el-laboratorio) · [Cultivos](#-cultivos) · [Comandos](#-comandos) · [Idiomas](#-idiomas) · [Tecnologías](#-tecnologías-utilizadas) · [Arquitectura](#-arquitectura) · [Desarrollo](#-desarrollo) · [Publicación](#-publicación-automática) · [Historial](#-historial-de-cambios)

## ✨ Características

- 🗺️ **25 misiones** en 4 capítulos, con explicación, pasos, pistas y solución.
- 🌳 **30 tecnologías** con funciones y mejoras, cada una con su explicación.
- 🏆 **30 logros** y ⭐ **75 estrellas**.
- 🌍 **4 idiomas** en la interfaz, la ayuda y los errores.
- ⌨️ **Editor** con colores, autocompletado y línea en ejecución resaltada.
- 🎃 **Cultivos con reglas propias**, laberintos y calabazas gigantes.
- 🎵 **Música relajante** original que el juego compone mientras suena. El altavoz alterna entre música y efectos, solo efectos y silencio.
- 🔊 **Sonidos** y crecimiento animado de las plantas.
- 🛒 **Tienda** para gastar la cosecha en adornos y en el aspecto de NEO, y 🚩 **banderas** que se ganan cultivando.
- 📅 **Reto diario** con racha y un aspecto de campeón a los 7 días.
- 🧪 **El Laboratorio:** retos de algoritmos sueltos, para hacer en cualquier orden.
- 🤖 **NEO con carácter:** saluda, celebra, se extraña y se duerme. También se personaliza en su taller, con más de cien opciones.
- 💾 **Guardado automático** en el navegador y, si se activan las cuentas, también en la nube.
- 📱 **Diseño adaptable** y vista 2D si no hay WebGL.

## 🎯 Cómo se juega

1. 📖 Lee la explicación de la misión.
2. ⌨️ Escribe el programa. Con **Ctrl + Espacio** ves los comandos disponibles.
3. ▶️ Pulsa **Ejecutar** (o **Ctrl + Intro**) y mira qué hace NEO.
4. ⭐ Consigue tres estrellas: completar la misión, gastar pocos ciclos y usar pocas líneas. Si miras la solución, esa misión se queda en una.
5. 🔬 Gasta los puntos de investigación (PI) en el árbol de progreso.

```python
for i in range(6):
    if puede_recolectar():
        recolectar()
    mover(Este)
```

💡 Resolver una misión da 5 PI, que pagan lo que piden las siguientes, y cada estrella más da 1, para las mejoras. Con las 75 estrellas se paga el árbol justo.

🧭 La casilla (0, 0) está abajo a la izquierda: `mover(Este)` va a la derecha y `mover(Norte)`, hacia arriba. La parcela mide lo que pide cada misión.

## 🧭 Misiones

### 🌱 Capítulo 1: Primeros pasos

| N.º | Misión | Qué se aprende | Objetivo |
| --- | --- | --- | --- |
| 1 | **Hola, NEO** | Tu primera instrucción | Hierba recogida (1) |
| 2 | **En marcha** | Secuencias | Hierba recogida (4) |
| 3 | **Nada de repetir** | Bucles for | Hierba recogida (6) |
| 4 | **Toda la pradera** | Bucles anidados | Hierba recogida (16) |
| 5 | **Primeras semillas** | Sembrar y recoger | Arbustos recogidos (5) |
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

🎯 Se empieza con **Control básico** (`recolectar` y `mover`) y cada rama sale de la tecnología que necesita. Arriba va lo que las misiones piden antes.

### 🔁 Automatización

| Tecnología | Desbloquea | Coste | Requiere |
| --- | --- | --- | --- |
| **Repetición** | `for` `range` `pass` | 6 PI | Control básico |
| **Decisiones** | `if` `else` `puede_recolectar` `not` | 5 PI | Repetición |
| **Repetir mientras** | `while` | 5 PI | Decisiones, Variables |
| **Funciones** | `def` `global` | 5 PI | Repetir mientras |
| **Parámetros** | `def nombre(valor)` `return` | 5 PI | Funciones |
| **Varias opciones** | `elif` | 4 PI | Decisiones, Posición |
| **Depuración** | `print` `break` `continue` `marcar` | 5 PI | Repetición |

### 🌿 Agronomía

| Tecnología | Desbloquea | Coste | Requiere |
| --- | --- | --- | --- |
| **Siembra** | `sembrar` `esperar` | 6 PI | Control básico |
| **Arado** | `arar` | 5 PI | Siembra |
| **Riego** | `regar` | 4 PI | Arado |
| **Árboles** | Dan tres unidades de madera. | 4 PI | Siembra |
| **Reconocer plantas** | `cultivo` `madurez` | 4 PI | Arado, Decisiones |
| **Calabazas** | Caprichosas, pero se fusionan. | 4 PI | Reconocer plantas |
| **Abono** | `abonar` | 4 PI | Riego |
| **Cactus** | `intercambiar` | 6 PI | Medir |
| **Semillas selectas** | Todo lo sembrado madura un ciclo antes. | 20 PI | Abono |

### 📊 Datos y sensores

| Tecnología | Desbloquea | Coste | Requiere |
| --- | --- | --- | --- |
| **Posición** | `pos_x` `pos_y` `tamano` | 5 PI | Control básico |
| **Variables** | `=` `+=` | 5 PI | Posición |
| **Cálculo y lógica** | `%` `//` `and` `or` `min` `max` `abs` `int` `str` | 5 PI | Variables |
| **Listas** | `[ ]` `len` `append` `pop` `in` | 6 PI | Variables, Repetición |
| **Medir** | `medir` | 5 PI | Listas |
| **Inventario y reloj** | `inventario` `ciclo` | 8 PI | Variables |

### 🤖 Ingeniería de NEO

| Tecnología | Desbloquea | Coste | Requiere |
| --- | --- | --- | --- |
| **Motor ágil** | Muestra el control de velocidad. | 5 PI | Control básico |
| **Taller de pintura** | Cinco colores más para NEO. | 4 PI | Control básico |
| **Sombrerería** | Cuatro sombreros para NEO. | 6 PI | Taller de pintura |
| **Motor turbo** | Velocidad 5×. | 12 PI | Motor ágil, Repetición |
| **GPS** | `ir_a` | 5 PI | Posición |
| **Radar** | `explorar` | 10 PI | GPS, Decisiones |
| **Explorador de laberintos** | `puede_mover` | 7 PI | GPS, Repetir mientras |

## 🏆 Logros

|  | Logro | Cómo se consigue |
| --- | --- | --- |
| 👋 | **Hola, mundo** | Escribe cualquier programa y pulsa Ejecutar. |
| 🩹 | **Errar es humano** | Ejecuta un programa que tenga un error. |
| 🌀 | **Bucle infinito** | Ejecuta un bucle while que no termine nunca. |
| 🌿 | **Jardinero** | Desbloquea «Siembra» y planta un arbusto. |
| 🥕 | **¿Qué hay de nuevo?** | Desbloquea «Arado», ara una casilla y siembra una zanahoria. |
| 🌳 | **Guardabosques** | Desbloquea «Árboles» y planta uno. |
| 🎃 | **Noche de calabazas** | Desbloquea «Calabazas» y siembra una en tierra arada. |
| 🌻 | **Mirando al sol** | Recoge un girasol maduro. Los hay en la misión 19. |
| 🥀 | **Huele raro** | Deja madura una lechuga demasiado tiempo o siembra calabazas hasta que una salga mala. |
| 🏆 | **Récord de la feria** | Consigue un cuadrado de 3×3 calabazas sanas y recógelo. |
| 🌵 | **Todo en orden** | Ordena seis cactus de menor a mayor y recoge uno. Prueba en la misión 22. |
| 🧱 | **¡Ay!** | Intenta atravesar un muro en un laberinto. |
| 🗝️ | **Hilo de Ariadna** | Completa la misión 24, «El gran laberinto». |
| 🧩 | **Inventor** | Crea una función con def y llámala. |
| 🌾 | **Pajar lleno** | Recoge 50 de hierba en total, sumando todos tus programas. |
| 🧺 | **Cesta llena** | Recoge 100 unidades en total, de cualquier planta. |
| 🚜 | **Agricultura a gran escala** | Recoge 500 unidades en total, de cualquier planta. |
| ⭐ | **Trabajo redondo** | Completa una misión sin pasarte de los ciclos ni de las líneas indicados. |
| 🌟 | **Constelación** | Reúne 30 estrellas entre todas las misiones. |
| 💫 | **Galaxia** | Consigue las tres estrellas en las 25 misiones. |
| 🔬 | **Investigador** | Ten 10 tecnologías en el árbol de progreso. |
| 🧠 | **Sabelotodo** | Desbloquea las 30 tecnologías del árbol. |
| 🌱 | **Raíces** | Completa la misión 6, «Manos a la tierra». |
| 👑 | **Leyenda de la granja** | Completa las 25 misiones. |
| 🛒 | **De compras** | Compra cualquier cosa en la tienda. |
| 🏡 | **La granja más bonita** | Compra en la tienda todos los adornos para la granja. |
| 🚩 | **Abanderado** | Consigue cinco banderas. En la tienda ves cuánto falta para cada una. |
| 📅 | **Cita diaria** | Supera el reto diario. |
| 🔥 | **Semana perfecta** | Supera el reto diario siete días seguidos. |
| 💎 | **Eres el mejor** | Consigue las 75 estrellas y supera el reto diario siete días seguidos. |

## 🎁 Recompensas

| Lo que haces | Lo que ganas |
| --- | --- |
| ✅ Completar una misión por primera vez | 4 puntos de investigación (PI), más el de la primera estrella |
| ⭐ Conseguir una estrella nueva (completar, ciclos o líneas) | 1 PI por estrella, hasta 75 estrellas |
| 🌾 Cosechar | La cosecha va a la despensa, para la tienda |
| 📅 Ganar el reto diario | 6 PI, una vez al día, y un día más de racha |
| 🔥 Ganar 7 retos en 7 días seguidos | Aspecto de **NEO campeón**, para siempre |
| 🚩 Reunir suficientes unidades de una cosecha | La bandera de esa cosecha |
| 👑 Tener las 75 estrellas y haber logrado la racha de 7 días | La **bandera VIP**, para siempre |
| 🏆 Cumplir la condición de un logro | El logro queda en tu colección |

**¿En qué se gastan?** Los PI desbloquean tecnologías en el [árbol de progreso](#-árbol-de-progreso). La cosecha se gasta en la [tienda](#-tienda-y-banderas).

## 🛒 Tienda y banderas

La cosecha se guarda en la despensa y sirve para comprar. Los adornos se pueden poner y quitar cuando se quiera.

|  | Artículo | Precio | Descripción |
| --- | --- | --- | --- |
| 🌷 | **Macizos de flores** | 🌾 15 | Color alrededor de la valla. |
| 🐔 | **Gallinas** | 🌾 10 · 🌽 12 | Tres gallinas que pasean y picotean. |
| 👒 | **Espantapájaros** | 🌾 20 · 🥕 5 | Vigila el huerto con su sombrero de paja. |
| 🪣 | **Pozo** | 🌿 5 · 🌳 9 | De piedra, con tejado y cubo. |
| 🐑 | **Ovejas** | 🌾 25 · 🥬 4 | Dos ovejas que pastan junto a la parcela. |
| 🐝 | **Colmenas** | 🌳 6 · 🌻 2 | Con abejas que revolotean. |
| 🌬️ | **Molino de viento** | 🌳 15 · 🌽 40 | Sus aspas giran detrás del granero. |
| 🏆 | **Calabaza de oro** | 🎃 27 · 🌵 20 | Un monumento para granjeros expertos. |

🤖 **Taller de NEO** (en el menú): 104 opciones para que cada robot sea distinto. Pintura, detalles, acabado, ojos y su luz, cabeza, base, sombrero, cara, cuello, espalda y compañero. Se prueban antes de comprarlas y se pagan con la cosecha. Algunas llegan con el árbol (cinco colores y cuatro sombreros) o con un logro: la medalla, el birrete y la coraza de campeón. El aspecto se ve en la clasificación.

🚩 **Banderas:** se eligen en el taller, y también se puede ir sin ninguna. NEO empieza con la original, roja y blanca. También se pueden elegir desde el principio tres divertidas: 🔥 llamas, 🏴‍☠️ robopirata y 🦆 pato a reacción. Además, consigue una por cada cosecha: 🌾 20 · 🌿 5 · 🥕 10 · 🌽 25 · 🥬 5 · 🌳 12 · 🎃 10 · 🌻 3 · 🌵 20 · 💎 1. Cuenta todo lo recogido, aunque ya se haya gastado. También puede cambiar sola según lo último que se recoja.

👑 **Bandera VIP:** la máxima distinción. Exige las 75 estrellas y ganar 7 retos diarios seguidos.

🏠 La bandera de [ESALAB](https://esalab.es) ondea en el tejado del granero. Al pulsarla se abre su web.

## 📅 Reto diario

1. 📅 Pulsa **Jugar el reto de hoy** en el panel izquierdo.
2. 🧩 Lee la explicación y resuélvelo. Puedes pedir pistas y repetirlo las veces que quieras.
3. 🔥 Al ganarlo sumas 6 PI y un día de racha. Repetirlo el mismo día no suma más.

- **Es distinto cada día:** se genera con la fecha y cambia a medianoche. Ese día es el mismo para todo el mundo.
- **Se juega en igualdad:** durante el reto todos tienen todos los comandos, aunque no los hayan desbloqueado. Hay pistas, pero no solución.
- **Premio de los 7 días:** NEO estrena una coraza dorada con aro de energía y estela de chispas. Se puede cambiar en el taller de NEO.
- **Si se salta un día,** la racha vuelve a empezar, pero lo que ya se ha ganado no se pierde.

Son problemas de algoritmo, del nivel de la misión 15 en adelante: el enunciado dice qué se pide, no cómo hacerlo. Al terminar, el programa se prueba en 5 parcelas con las mismas reglas y otro reparto, así que no sirve anotar posiciones a mano. Si falla en una, NEO te lleva a ella.

| Reto | Qué hay que resolver | Variantes |
| --- | --- | --- |
| Por riguroso orden | Cortar girasoles por tamaño con ciclos limitados | 2 |
| La pareja exacta | Encontrar los dos que suman, o se llevan, una cantidad | 2 |
| Doble corona | Los mayores, o menores, de su fila y su columna a la vez | 2 |
| Buenas vecinas | Contar vecinas antes de que la cosecha cambie la cuenta | 3 |
| La racha más larga | La serie de plantas iguales más larga, por filas o columnas | 2 |
| El mosaico | Completar un dibujo por simetría o por giro | 3 |
| El censo | Lo más escaso, o abundante, de cada fila o columna | 4 |
| Sigue la pista | Cada girasol dice dónde está el siguiente | 2 |
| Piezas únicas | Separar los tamaños únicos de los repetidos | 2 |
| Ida y vuelta | Volver del laberinto por el camino más corto | 1 |
| La mancha | Recorrer el maíz conectado con NEO | 2 |

Cada 11 días salen las 11 familias, en un orden nuevo, y cada una vuelve con su siguiente variante.

## 🧪 El Laboratorio

Retos de algoritmos en el panel de la campaña. Se eligen en cualquier orden y todos los comandos están abiertos desde el principio.

| Reto | Qué hay que hacer | Qué se aprende |
| --- | --- | --- |
| **Las torres revueltas** | Apilar cinco cactus repartidos en tres torres con los movimientos mínimos | Recursión |
| **Las nueve reinas** | Plantar nueve arbustos sin que compartan fila, columna ni diagonal; dos ya están puestos | Vuelta atrás |
| **Barro hasta las ruedas** | Llegar al tesoro por el camino más barato | Algoritmo de Dijkstra |

- **Cada reto explica las reglas, no la solución.** Hay tres pistas. Al superarlo se cuenta qué técnica es y se enseña otra solución para comparar.
- **El programa tiene que servir siempre:** al resolver la parcela, se prueba solo en otras cuatro al azar. Si falla en una, se puede abrir para ver qué pasa.
- **Marcas personales:** ciclos, pasos de cálculo y líneas. No da PI ni estrellas, así que no afecta a la campaña.

## 👤 Cuentas y clasificación

Con [Supabase](https://supabase.com) configurado, cada jugador entra con correo y contraseña, o con Google, y sigue su partida en cualquier ordenador.

- 💾 **Guardado automático:** cada pocos segundos, y también sin conexión. Si hay dos partidas distintas, el jugador elige cuál conservar.
- 🏅 **Clasificación:** en el menú. Solo aparece quien elige un alias, y puede dejar de aparecer cuando quiera.
  - 🧱 **Muro de la fama:** quienes han acabado las 25 misiones, por orden de llegada y con una frase libre.
  - 📅 **Reto del día:** tabla por ciclos, sumando las cinco parcelas. Si hay empate, cuentan las líneas.
  - 🏆 **Liga semanal:** grupos de hasta 30 y cinco divisiones, de lunes a domingo (hora UTC). Cada estrella nueva da 5 puntos, hasta 100 a la semana; cada reto, 20, y hasta 10 más según los ciclos. Sube un tercio del grupo y baja un sexto. Si la semana anterior jugaron 30 o menos, todas las divisiones comparten grupo.
- 📈 **Comparar:** al superar una misión se ve, sin nombres, cuántos ciclos y líneas gastan los demás. Hacen falta al menos 5 jugadores.
- 📊 **Panel de administración:** en `admin.html`, solo para administradores. Muestra la clasificación por estrellas, misiones, retos, racha, compras, logros y tiempo de juego, y el detalle de cada jugador. También permite retirar a alguien de la clasificación y dar de baja a un jugador con todos sus datos.
- 🔌 **Sin configurar,** el juego funciona sin cuentas y guarda la partida en el navegador.

📘 Cómo activarlo: [docs/CUENTAS.md](docs/CUENTAS.md).

## 🌾 Cultivos

|  | Planta | Ciclos hasta madurar | Particularidad |
| --- | --- | --- | --- |
| 🌾 | Hierba | 10 | Rebrota sola en el césped después de cortarla |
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
| `pos_x()` | `pos_x()` | Columna de NEO, desde 0, contando desde el oeste. |
| `pos_y()` | `pos_y()` | Fila de NEO, desde 0, contando desde el sur. |
| `tamano()` | `world_size()` | Casillas por lado de la parcela. |
| `inventario("cultivo")` | `stock()` | Unidades recogidas, en total o de un cultivo. |
| `ciclo()` | `tick_count()` | Ciclos transcurridos. |
| `marcar(x, y, color)` | `mark()` | Pinta una casilla para ver lo que piensa el programa. Colores de 1 a 4; 0 borra. No gasta ciclos. |
| `coste(x, y)` | `cost()` | Solo en El Laboratorio: ciclos que cuesta entrar en una casilla. |
| `torre(n)` | `tower()` | Solo en El Laboratorio: lista con los tamaños de una torre. |
| `pasar(desde, hasta)` | `transfer()` | Solo en El Laboratorio: mueve el último cactus de una torre a otra. Gasta 1 ciclo. |

🐍 **Python admitido:** `for`, `while`, `if/elif/else`, funciones con parámetros, valores por defecto y `return`, `global`, `break`, `continue`, listas, tuplas, diccionarios, tramos (`l[1:3]`), listas por comprensión, cadenas f, `a if c else b`, los métodos habituales de listas, textos y diccionarios, y `print`, `range`, `len`, `min`, `max`, `sum`, `sorted`, `enumerate`, `zip`, `round`, `abs`, `int`, `float`, `str` y `bool`.

⚠️ Es un intérprete educativo propio, no CPython: no admite importaciones, clases, excepciones ni `lambda`. Los decimales exactos se escriben sin `.0` (`4 / 2` da `2`).

## 🌍 Idiomas

| Idioma | Interfaz, misiones y errores | Comandos en los ejemplos |
| --- | --- | --- |
| 🇪🇸 Español | ✅ | Español: `recolectar()` |
| 🇬🇧 Inglés | ✅ | Inglés: `harvest()` |
| 🇫🇷 Francés | ✅ | Inglés: `harvest()` |
| 🇵🇹 Portugués | ✅ | Inglés: `harvest()` |

🔎 El juego detecta el idioma del navegador. Se puede cambiar al entrar o en la ventana de la cuenta (👤) y se recuerda para la próxima vez.

## 🔧 Tecnologías utilizadas

| | Tecnología | Para qué |
| --- | --- | --- |
| 🧱 | HTML, CSS y JavaScript nativos | Toda la interfaz, sin frameworks ni transpilación |
| 🧊 | Babylon.js (WebGL) | Escena 3D, sombras y partículas |
| 🖼️ | Canvas 2D | Vista alternativa sin WebGL |
| 🔊 | Web Audio API | Música y sonidos sintetizados, sin archivos de audio |
| 💾 | localStorage | Partida, idioma y sonido |
| 👤 | Supabase (opcional) | Cuentas, partidas en la nube y clasificación |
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
3. 🌾 El intérprete ejecuta el programa paso a paso sobre la **simulación**, con un límite de 100.000 pasos para detener bucles infinitos.
4. 🎛️ Tras cada acción, la **aplicación** actualiza la escena, el sonido, los objetivos y la partida.

```text
📁 src/                Fuente editable
   index.html          Interfaz y punto de entrada
   sistema.css         Estilos del juego
   style.css           Estilos de la administración y la política de privacidad
   fonts/              Atkinson Hyperlegible (OFL 1.1)
   app.js              Interfaz, ejecución y persistencia
   i18n.js             Idiomas y nombres de los comandos
   i18n/               Textos: es.js, en.js, fr.js y pt.js
   interpreter.js      Intérprete educativo de Python
   missions.js         Parcela, objetivo, código inicial y solución
   market.js           Tienda, banderas y racha
   skins.js            Catálogo de aspectos de NEO: precios y partes
   skins_textos.js     Nombres de los aspectos, en los cuatro idiomas
   neo.js              Monta a NEO con su aspecto y saca sus retratos
   taller.js           Interfaz del taller de NEO
   daily.js            Generador del reto diario
   laboratorio.js      Retos de El Laboratorio y su comprobación
   laboratorio_textos.js Textos de El Laboratorio, en los cuatro idiomas
   laboratorio_ui.js   Interfaz de El Laboratorio
   fama.js             Clasificación: muro, reto, liga y comparación
   fama_textos.js      Textos de la clasificación, en los cuatro idiomas
   yard.js             Interfaz de la tienda, el reto y el bocadillo de NEO
   tour.js             Visita guiada de la primera vez
   config.js           Dirección y clave pública de Supabase
   cloud.js            Cuentas, sincronización y tiempo de juego
   manual.js           Manual del jardinero: una ficha por planta
   admin.html/js/css   Panel de administración
   privacy.html/js     Política de privacidad
   logic.js            Simulación de la granja y comandos de NEO
   progression.js      Árbol, estrellas, logros y partida guardada
   economia.js         Precios del árbol y puntos de investigación
   parcela.js          Medidas de cada parcela y orientación
   arbol.js            Dibujo del árbol de progreso
   objetivo.js         Cartel y marcas del objetivo sobre los cultivos
   interfaz.js         Distribución de la pantalla
   textos.js           Textos de la interfaz, en los cuatro idiomas
   autocomplete.js     Catálogo de comandos y sugerencias
   editor.js           Colores, línea en ejecución y sugerencias
   music.js            Música de fondo generada
   sound.js            Efectos de sonido
   flag.js             Dibujos de las banderas
   world.js            Escena 3D: motor, animaciones y decorado
   mundo.js            Escena 3D: modelos, terreno, cámara y plano
   modelos.js          Convierte modelos_datos.js en mallas
   iconos.js           Iconos de la interfaz y de los cultivos
   fallback.js         Vista 2D
   vendor/             Babylon.js (Apache-2.0) y el cliente de Supabase (MIT)
📁 dist/               Distribución generada desde src/ (no se guarda en git)
📁 scripts/build.cjs   Generador de dist/
📁 scripts/check-cloud.cjs Comprueba Supabase al publicar
📁 supabase/schema.sql Tablas, permisos y funciones de las cuentas
📁 docs/CUENTAS.md     Guía para activar las cuentas
📁 .github/workflows/  Pruebas y publicación
🧪 test.cjs            Pruebas automáticas
🧪 test-granja.cjs     Pruebas de la economía, las parcelas y los textos
🧪 test-laboratorio.cjs Pruebas de El Laboratorio
🧪 test-fama.cjs       Pruebas de la clasificación
```

## 💻 Desarrollo

Requisitos: Node.js 18 o posterior y Python 3, solo para el servidor local de ejemplo.

```bash
git clone https://github.com/gabri15/CodeFarm-3D.git
cd CodeFarm-3D
python3 -m http.server 8000 --directory src
```

🌐 Abre http://localhost:8000. Con http://localhost:8000/?todo se abre todo, sin guardar nada. Modifica siempre `src/` y recarga la página. `npm run build` genera `dist/`, que es lo que publica GitHub Actions; para probar en local no hace falta.

### 🧪 Pruebas

```bash
npm test
```

Resuelven las 25 misiones en los cuatro idiomas usando solo las tecnologías que exige cada una, y comprueban que los puntos bastan sin repetir misiones. También cubren los textos, las mecánicas, el lenguaje, el árbol, los logros, el autocompletado y las partidas dañadas.

### 🧩 Ampliar el juego

- 🗺️ **Misiones:** añade un objeto en `src/missions.js`, con sus tecnologías en `needs` y un ejemplo en `example`, su medida en `src/parcela.js`, su objetivo en `src/objetivo.js` y sus textos en `src/i18n/`.
- 🧪 **Retos de El Laboratorio:** añade un generador en `src/laboratorio.js` y sus textos en `src/laboratorio_textos.js`. Debe dar una parcela distinta y con solución para cada número.
- 🌳 **Tecnologías y logros:** añádelos en `src/progression.js`, ponles precio en `src/economia.js` y descríbelos en `src/i18n/`.
- 🧰 **Comandos:** impleméntalos en `src/logic.js`, ponles nombre en inglés en `src/i18n.js`, asígnalos a una tecnología en `unlocks` y añade su ficha en `src/autocomplete.js`.
- 🌾 **Cultivos:** decláralos en `crops` (`src/logic.js`) y dibújalos en `src/world.js` y `src/fallback.js`.
- 🌍 **Idiomas:** copia `src/i18n/en.js`, tradúcelo y añádelo a `src/i18n.js`, `src/index.html`, `src/admin.html` y `src/privacy.html`.

## 🚀 Publicación automática

🔄 Cada cambio en `main` pasa las pruebas y, si van bien, se publica en GitHub Pages con `.github/workflows/pages.yml`. En las pull requests se ejecutan las pruebas, sin publicar.

📌 En una copia del repositorio, activa **Settings → Pages → Source: GitHub Actions**. Con una cuenta gratuita, el repositorio debe ser público.

## 📝 Historial de cambios

### 🤖 3.6: taller de NEO
- 104 opciones de aspecto que se pagan con la cosecha, con vista previa que gira.
- La bandera se puede quitar o cambiar por mochila, capa, alas, propulsor y más.
- En la clasificación, cada jugador sale con su propio NEO.

### 🌾 3.5: gráficos e interfaz nuevos
- Modelos nuevos para NEO, los cultivos, los árboles, el granero y los adornos.
- La granja ocupa toda la pantalla, con el código debajo y las ventanas en el centro.
- El objetivo se señala sobre los cultivos y el avance sale sobre NEO.
- El árbol es una jerarquía por requisitos, y los puntos ya no sobran.
- Cada misión tiene una parcela a su medida, y NEO empieza abajo a la izquierda.
- La bandera de NEO ya no le atraviesa la cabeza.

### 👤 3.4: cuentas y clasificación
- Música de fondo original y relajante.
- Idioma portugués.
- Baja de jugadores desde el panel de administración.
- Política de privacidad enlazada en la pantalla de entrada.
- Si un programa usa una tecnología bloqueada, su nombre en la terminal lleva a ella en el árbol. Lo mismo ocurre con cada «Requiere» del árbol.
- Visita guiada por la pantalla la primera vez que se entra. Se puede repetir desde la guía de comandos.
- Registro y entrada con correo y contraseña o con Google.
- La partida se guarda en la cuenta y se puede seguir en otro ordenador.
- Panel de administración con clasificación, tiempo de juego, retos y compras.

### 🐍 3.3: más Python y juego más limpio
- El intérprete admite tuplas, diccionarios, tramos, listas por comprensión, cadenas f, valores por defecto y muchas más funciones y métodos.
- Los cálculos ya no esperan al ritmo de la animación: un programa que solo calcula termina al momento.
- El reto diario es el mismo para todos, con todos los comandos abiertos.
- Ver la solución avisa antes y deja la misión en una estrella.

### 🛒 3.2: tienda, reto diario y un NEO con carácter
- Tienda con 11 artículos que se pagan con la cosecha.
- Banderas que se consiguen según lo recogido.
- Reto diario con racha y aspecto de campeón a los 7 días seguidos.
- NEO tiene brazos, saluda, se rasca la cabeza ante un error, comenta la jugada y se duerme si nadie lo usa.
- Bandera VIP para quien logra todas las estrellas y la semana perfecta. La de ESALAB pasa al granero y se añaden tres divertidas, libres desde el principio.
- 6 logros nuevos.

### 🚩 3.1: paisaje y bandera
- NEO lleva un mástil con antena y una bandera que ondea con el logotipo de [ESALAB](https://esalab.es).
- La plataforma flotante es ahora un valle con relieve, bosque, camino, estanque, granero y silo.
- La hierba muestra tres estados: rastrojo recién cortado, brotes verdes y espigas doradas listas para cortar. Rebrota en 10 ciclos en vez de 4.
- Un programa vacío ya no se ejecuta ni da el primer logro.
- Los logros pendientes explican cómo conseguirlos al pasar el ratón, tocarlos o usar el teclado.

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
