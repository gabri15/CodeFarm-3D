# CodeFarm 3D

Videojuego educativo original para navegador, de automatización agrícola mediante programación. Incorpora un entorno 3D con Babylon.js, doce misiones, un árbol de veinticuatro tecnologías, editor con autocompletado y efectos de sonido. La partida se guarda localmente.

## Código fuente y distribución

`src/` es la fuente editable del proyecto. `dist/` contiene la distribución generada a partir de `src/`.

```text
src/
  index.html       Interfaz y punto de entrada
  style.css        Estilos adaptables
  interpreter.js   Intérprete educativo de Python
  missions.js      Las doce misiones: parcela, objetivo, pista y explicación
  logic.js         Simulación de la granja y comandos del robot
  progression.js   Árbol tecnológico, explicaciones y requisitos
  autocomplete.js  Catálogo de comandos y sugerencias
  editor.js        Editor: colores, línea en ejecución y sugerencias
  sound.js         Efectos sintetizados con Web Audio
  world.js         Escena, crecimiento animado y partículas (Babylon.js)
  app.js           Interfaz, ejecución y persistencia
  fallback.js      Render isométrico para navegadores sin WebGL
  vendor/          Babylon.js y su licencia Apache-2.0
scripts/
  build.cjs        Generador de dist/
test.cjs           Pruebas automáticas del código fuente
package.json       Comandos de construcción y pruebas
dist/              Distribución lista para ejecutar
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

Las pruebas resuelven las doce misiones usando solo las tecnologías que exige cada una, y comprueban que los puntos obtenidos bastan sin repetir misiones. También cubren el lenguaje, los mensajes de error, el árbol, el autocompletado y las partidas dañadas.

## Ampliación

- **Misiones:** añade un objeto en `src/missions.js` y sus tecnologías en `missionNeeds` (`src/progression.js`).
- **Tecnologías:** añádelas en `src/progression.js`. `lesson` y `example` se muestran al desbloquearlas.
- **Comandos:** impleméntalos en `src/logic.js`, asígnalos a una tecnología en `src/progression.js` y descríbelos en `src/autocomplete.js`; de ahí salen las sugerencias y la guía.
- **Cultivos:** decláralos en `crops` (`src/logic.js`) y dibújalos en `src/world.js` y `src/fallback.js`.

El intérprete admite un subconjunto educativo de Python (no ejecuta CPython): `for`, `while`, `if/elif/else`, funciones con parámetros y `return`, variables locales y `global`, listas y operadores aritméticos y lógicos. No admite importaciones ni bibliotecas externas. El motor principal requiere WebGL, con modo compatible alternativo.

## Progresión

Cada cultivo recogido aporta 1 punto de investigación y completar una misión por primera vez aporta 4. Las tecnologías se adquieren en cuatro ramas: automatización, agronomía, datos e ingeniería del robot. Al desbloquear una tecnología o completar una misión aparece una explicación. El control de velocidad es una mejora: «Motor ágil» lo activa hasta 2× y «Motor turbo» hasta 5×.
