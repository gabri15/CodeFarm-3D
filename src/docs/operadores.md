# Operadores

| Tipo | Operadores |
|---|---|
| Aritmética | `+` `-` `*` `/` `//` `%` `**` |
| Comparación | `==` `!=` `<` `<=` `>` `>=` |
| Lógica | `and` `or` `not` |

`//` es la división entera y `%` su resto. `==` compara; un solo `=` asigna, y es el error más frecuente de todos.

```python
esperar(2 * 5)
if puede_recolectar() and 7 // 2 == 3:
    recolectar()
```

## Cortocircuito

`and` no evalúa el lado derecho si el izquierdo es falso, y `or` no lo hace si es verdadero. Sirve para encadenar una comprobación y una acción en la misma línea.

## Para qué sirve %

`n % 2` vale 0 en los pares y 1 en los impares. Combinado con la [posición](sensores) permite dibujar cualquier patrón que se repita: franjas, tableros, diagonales.

```python sensores
while True:
    if puede_recolectar():
        recolectar()
    if pos_x() % 2 == 0:
        sembrar(Trigo)
    mover(Este)
```
