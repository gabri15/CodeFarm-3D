# Variables

Una variable asocia un nombre a un valor. `=` evalúa lo de la derecha y lo guarda con el nombre de la izquierda.

```python
vueltas = 0
while vueltas < 9:
    recolectar()
    sembrar(Trigo)
    mover(Este)
    vueltas = vueltas + 1
```

`vueltas = vueltas + 1` no es una ecuación: lee el valor actual, le suma uno y lo vuelve a guardar. Se abrevia `vueltas += 1`.

## Estado

Las variables son la memoria del programa. Todo lo que el robot no puede leer con un sensor (por dónde iba, qué vio hace diez celdas, cuántas vueltas lleva) tiene que estar en una.

Cuando detienes el programa, se pierden. Lo que persiste es la granja.
