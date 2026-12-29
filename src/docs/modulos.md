# Módulos

Cada archivo es un módulo. Con `import` un programa usa lo que define otro.

```python
import random

if random.random() < 0.5:
    mover(Norte)
```

Si tienes un archivo `rutas.py` con una función `ir_a`, puedes traerla así:

`from rutas import ir_a`

Crea archivos con **+**. Al importar un módulo se ejecuta entero una vez, así que en él conviene tener solo definiciones. Lo que deba ocurrir únicamente al ejecutarlo directamente va dentro de `if __name__ == "__main__":`.

## Biblioteca estándar

Es Python real, así que también tienes `math`, `random`, `heapq`, `itertools`, `collections`… `heapq` es una cola de prioridad y `collections.deque` una cola eficiente por ambos extremos.
