# CodeFarm 3D
Prototipo educativo original para navegador, sin servidor ni registro. La partida guarda los programas, las misiones completadas y el nivel seleccionado en localStorage.

## Arquitectura
- `dist/logic.js`: modelo de parcela de 8 × 8, misiones, parser e intérprete cooperativo de un subconjunto de Python.
- `dist/world.js`: escena Babylon.js, representación low-poly, cámara y modelos procedurales.
- `dist/fallback.js`: proyección isométrica mediante Canvas 2D para dispositivos sin WebGL.
- `dist/app.js`: editor, ejecución/pausa/paso, persistencia y coordinación de vistas.
- `dist/index.html`, `dist/style.css`: interfaz adaptable.
- `dist/vendor/babylon.js`: distribución oficial del motor Babylon.js, licencia Apache-2.0.

Para ampliar: añade una misión en `missions`, define las condiciones de inicio y éxito en Farm, añade comandos en Farm.call, y agrega modelos de cultivos en FarmView.makePlant. El modelo no depende de Babylon.js. El intérprete no ejecuta JS arbitrario; limita los pasos a 15.000 por ejecución.
El prototipo no ejecuta CPython ni admite imports, clases o librerías; las rutinas propias sin parámetros se desbloquean mediante el árbol tecnológico. El render principal requiere WebGL.

## Progresión
`dist/progression.js` contiene las doce tecnologías, costes, dependencias, requisitos de misiones y verificación previa del AST. Cada cosecha aporta 1 PI y cada primera misión completada aporta 4 PI. El estado se conserva en localStorage; se migra el progreso de la primera versión. Las seis misiones practican secuencias, for, if, riego, while/variables y rutinas sin parámetros. Las tecnologías se adquieren manualmente; no basta con escribir la sintaxis bloqueada.


## Ejecutar en local

Con Python 3 instalado, desde la raíz del repositorio:

```bash
python -m http.server 8000 --directory dist
```

Abre http://localhost:8000 en el navegador. Babylon.js está incluido, por lo que no se requiere descargar dependencias ni compilar.

## Pruebas automáticas

Con Node.js instalado, ejecuta desde la raíz:

```bash
node test.cjs
```
