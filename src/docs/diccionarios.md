# Diccionarios y conjuntos

Un diccionario asocia claves con valores.

```python sensores
sembrado = {}
for _ in range(tamano()):
    sembrado[(pos_x(), pos_y())] = edad()
    mover(Este)

if (0, 0) in sembrado:
    esperar(1)
```

Un conjunto, `{a, b}`, guarda elementos sin repetir y sin orden.

En ambos, buscar cuesta lo mismo con diez elementos que con diez mil: O(1) de media, frente a O(n) en una lista. Por debajo son tablas hash, y por eso las claves tienen que ser inmutables: una tupla vale, una lista no.

## Memoria del terreno

Un diccionario de posiciones te permite recordar qué hay en cada celda sin volver a pasar por ella. Es lo que separa a un robot que da vueltas de uno que planifica.
