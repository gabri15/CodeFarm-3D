# Listas y tuplas

Una lista guarda varios valores en orden. Se accede por índice, desde 0.

```python sensores
pendientes = []
for _ in range(tamano()):
    if not puede_recolectar():
        pendientes.append(pos_x())
    mover(Este)
```

| Expresión | Qué hace |
|---|---|
| `len(l)` | Número de elementos |
| `l[0]` `l[-1]` | Primero y último |
| `l.append(x)` | Añade al final |
| `l.pop(0)` | Saca el primero y lo devuelve |
| `min(l)` `max(l)` `sorted(l)` | Mínimo, máximo y copia ordenada |

Una tupla, `(x, y)`, es una lista que no se modifica. Es la forma natural de representar una posición.

```python
objetivos = [(0, 2), (2, 1), (1, 0)]
objetivos.reverse()
for x, y in objetivos:
    esperar(1)
```

## Elegir bien la estructura

Buscar en una lista con `in` la recorre entera. Si vas a hacerlo muchas veces, lo que necesitas es un [conjunto](diccionarios).
