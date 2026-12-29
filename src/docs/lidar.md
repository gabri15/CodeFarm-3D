# LiDAR

`escanear()` hace un barrido con el sensor del morro y devuelve las posiciones con cultivo maduro a tres celdas o menos, contando pasos y cruzando bordes. Cuesta 2 ciclos.

```python para listas consola
for x, y in escanear():
    print(x, y)
```

Cubre hasta 25 celdas. Recorrerlas una a una para mirarlas costaría 24 ciclos.

## Qué hacer con la lista

Tienes un conjunto de puntos y quieres visitarlos gastando lo mínimo. Es el problema del viajante, y no se conoce ningún método rápido que garantice la mejor ruta.

Ir siempre al más cercano es una heurística razonable: fácil de programar y casi nunca muy mala. ¿Se te ocurre un caso en el que falle?
