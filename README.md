# CodeFarm 3D

## ▶ Probar el juego

**https://gabri15.github.io/CodeFarm-3D/**

Funciona en el navegador, sin instalar nada. La dirección muestra siempre la última versión de `main`. Para abrirlo en un idioma concreto, añade `?lang=es`, `?lang=en` o `?lang=fr`.

## Qué es

Videojuego educativo para aprender a programar en Python cultivando una granja 3D. Escribes el código, NEO lo ejecuta.

- **25 misiones** en cuatro capítulos, de la primera instrucción a ordenar cactus y salir de un laberinto. Cada una explica la idea, los pasos y lo aprendido, y tiene pistas y tres estrellas.
- **30 tecnologías** en cuatro ramas. Cada función se explica, con un ejemplo, al desbloquearla.
- **24 logros**, sonidos, colores y sombreros.
- **Diez tipos de planta y objetos** con sus propias reglas: las lechugas se pudren, los árboles necesitan espacio y las calabazas se fusionan.
- **Español, inglés y francés.** Los comandos funcionan en español (`recolectar()`) y en inglés (`harvest()`).

La partida se guarda en el navegador.

## Publicación automática

Cada cambio en `main` pasa las pruebas y se publica en GitHub Pages con `.github/workflows/pages.yml`. Pages ya está activado en este repositorio. En una copia, actívalo en **Settings → Pages → Source: GitHub Actions**; con una cuenta gratuita, el repositorio debe ser público. En las pull requests se ejecutan las pruebas, sin publicar.

## Código fuente

`src/` es la fuente editable. `dist/` se genera a partir de ella con `npm run build`.

```text
src/
  index.html       Interfaz y punto de entrada
  style.css        Estilos adaptables
  i18n.js          Idiomas y nombres de los comandos
  i18n/            Textos: es.js, en.js y fr.js
  interpreter.js   Intérprete educativo de Python
  missions.js      Las 25 misiones: parcela, objetivo, código inicial y solución
  logic.js         Simulación de la granja y comandos del robot
  progression.js   Árbol, estrellas, logros y partida guardada
  autocomplete.js  Catálogo de comandos y sugerencias
  editor.js        Editor: colores, línea en ejecución y sugerencias
  sound.js         Efectos sintetizados con Web Audio
  world.js         Escena 3D (Babylon.js)
  fallback.js      Vista 2D para navegadores sin WebGL
  app.js           Interfaz, ejecución y persistencia
  vendor/          Babylon.js y su licencia Apache-2.0
scripts/build.cjs  Generador de dist/
test.cjs           Pruebas automáticas
```

El proyecto utiliza HTML, CSS y JavaScript nativos, sin transpilar ni minificar el código propio. La biblioteca Babylon.js se distribuye con el proyecto. No se necesitan dependencias de npm para construirlo.

## Desarrollo y ejecución

Requisitos: Node.js 18 o posterior y Python 3 (para el servidor local de ejemplo).

```bash
git clone https://github.com/gabri15/CodeFarm-3D.git
cd CodeFarm-3D
npm run build
python -m http.server 8000 --directory dist
```

Abre http://localhost:8000. Para editar el juego, modifica `src/` y vuelve a ejecutar `npm run build`. También se puede servir directamente `src/` durante el desarrollo.

## Pruebas

```bash
npm test
```

Las pruebas resuelven las 25 misiones en los tres idiomas usando solo las tecnologías que exige cada una, y comprueban que los puntos bastan sin repetir misiones. También cubren los textos de cada idioma, las mecánicas, el lenguaje, el árbol, los logros, el autocompletado y las partidas dañadas.

## Ampliación

- **Misiones:** añade un objeto en `src/missions.js`, con sus tecnologías en `needs`, y sus textos en `src/i18n/*.js`.
- **Tecnologías y logros:** añádelos en `src/progression.js` y descríbelos en `src/i18n/*.js`.
- **Comandos:** impleméntalos en `src/logic.js`, ponles nombre en inglés en `src/i18n.js`, asígnalos a una tecnología en `unlocks` y añade su ficha en `src/autocomplete.js`.
- **Cultivos:** decláralos en `crops` (`src/logic.js`) y dibújalos en `src/world.js` y `src/fallback.js`.
- **Idiomas:** copia `src/i18n/en.js`, tradúcelo y añádelo a `src/i18n.js` y a `src/index.html`. Las pruebas avisan si falta algún texto.

El intérprete admite un subconjunto de Python (no ejecuta CPython): `for`, `while`, `if/elif/else`, funciones con parámetros y `return`, variables locales y `global`, listas y operadores aritméticos y lógicos. No admite importaciones.

## Historial de cambios

### 3.0: campaña de 25 misiones
- La campaña pasa de 12 a 25 misiones, con explicación, pasos, pistas, solución y tres estrellas (completar, ciclos y líneas).
- Plantas nuevas: hierba, arbustos, árboles, girasoles y cactus. Las lechugas y las calabazas se pueden pudrir.
- Mecánicas nuevas: arar, medir, intercambiar, calabaza gigante, cactus ordenados y laberintos con tesoro.
- El árbol pasa de 24 a 30 tecnologías y se añaden 24 logros y los sombreros de NEO.
- Interfaz, mensajes de error y ayuda en español, inglés y francés; comandos en español y en inglés.
- Cada ejecución empieza con la granja recién preparada.
- Las partidas anteriores conservan tecnologías, puntos y color; la campaña empieza de nuevo.
- Publicación automática en GitHub Pages.

### 2.0: editor, árbol y sonido
- La campaña pasa de 6 a 12 misiones y el árbol, de 12 a 24 tecnologías, con una rama para mejorar a NEO.
- Editor bajo la granja, con colores, línea en ejecución y autocompletado de los comandos desbloqueados.
- La velocidad se desbloquea en el árbol.
- Explicación al desbloquear tecnologías, abrir ramas y completar misiones.
- Efectos de sonido y crecimiento animado de los cultivos.
- Intérprete reescrito: `elif`, `return`, parámetros, listas y errores más claros.

### Correcciones iniciales
- La brújula y el movimiento coinciden en la vista 3D.
- `and`, `or` y `not` se comportan como en Python, y `#` se admite dentro de los textos.
- Una partida guardada dañada ya no impide arrancar el juego.

## Inspiración

Algunas mecánicas se inspiran en *The Farmer Was Replaced*. Los textos, el código y los gráficos son propios, y el proyecto no está relacionado con sus autores.
