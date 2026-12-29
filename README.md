# CodeFarm 3D

Videojuego educativo original para navegador, de automatización agrícola mediante programación. Incorpora un entorno 3D con Babylon.js, seis misiones y doce tecnologías desbloqueables. La partida se guarda localmente.

## Código fuente y distribución

`src/` es la fuente editable del proyecto. `dist/` contiene la distribución generada a partir de `src/`.

```text
src/
  index.html       Interfaz y punto de entrada
  style.css        Estilos adaptables
  app.js           Editor, controles y persistencia
  logic.js         Granja, misiones e intérprete educativo
  progression.js   Árbol tecnológico y requisitos
  world.js         Escena y modelos low-poly de Babylon.js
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

Las pruebas ejercitan las seis misiones, los límites del intérprete, los desbloqueos y la persistencia del árbol tecnológico.

## Ampliación

Añade misiones en `src/logic.js`, nuevas tecnologías en `src/progression.js`, y representa nuevos cultivos en `src/world.js` y `src/fallback.js`. El modelo de simulación está separado del motor gráfico.

El intérprete admite un subconjunto educativo de Python (no ejecuta CPython); las rutinas sin parámetros se desbloquean mediante el árbol tecnológico. No admite importaciones ni bibliotecas externas. El motor principal requiere WebGL, con modo compatible alternativo.

## Progresión

Cada cosecha aporta 1 punto de investigación y completar una misión por primera vez aporta 4 puntos. Las doce tecnologías se adquieren manualmente y desbloquean instrucciones y estructuras sintácticas. Las seis misiones practican secuencias, bucles, condicionales, riego, variables y rutinas reutilizables.
