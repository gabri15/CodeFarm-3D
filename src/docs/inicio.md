# Primer programa

Controlas un robot cuadrúpedo desde código. El terreno es una cuadrícula y el robot ocupa siempre una celda. Un programa es una secuencia de instrucciones que se ejecuta de arriba abajo, una por línea.

```python
recolectar()
mover(Este)
recolectar()
```

`recolectar` y `mover` son funciones. Los paréntesis son lo que las ejecuta: `recolectar()` recoge el cultivo de la celda y `mover(Este)` recibe un argumento, la dirección. Las otras son `Norte`, `Sur` y `Oeste`. Python distingue mayúsculas de minúsculas.

## Ciclos

Cada acción cuesta un ciclo. Los cultivos crecen con los ciclos, no con el reloj, así que lo que mide la calidad de un programa es cuántos gasta.

## Sembrar

La granja está madura al llegar, pero lo que se recoge no vuelve a salir solo.

```python
recolectar()
sembrar(Trigo)
mover(Este)
```

El trigo no cuesta nada y madura en 10 ciclos. Si lo recolectas antes, lo pierdes. Los bordes del terreno están conectados: al salir por el este se entra por el oeste.

## Para empezar

Escribe un programa que recoja al menos 5 de trigo y pulsa ▶ en la barra de su ventana. Con eso puedes abrir el [árbol](arbol) y desbloquear [los bucles](bucle). Hasta entonces tendrás que repetirte.

Con ▷ se ejecuta paso a paso: una acción por pulsación. Al escribir aparecen sugerencias; Tab acepta la primera.

Las ventanas se arrastran por la barra. Si sueltas una justo debajo de otra, se quedan acopladas.
