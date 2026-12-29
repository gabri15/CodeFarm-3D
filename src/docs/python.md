# Python completo

Sin restricciones: clases, excepciones, generadores, gestores de contexto y todas las funciones integradas.

```python
class Tarea:
    def __init__(self, x, y, prioridad):
        self.x = x
        self.y = y
        self.prioridad = prioridad

    def __lt__(self, otra):
        return self.prioridad < otra.prioridad
```

Con `__lt__` definido, las tareas se pueden ordenar y meter en un `heapq`.

A partir de aquí el límite ya no es el lenguaje.
