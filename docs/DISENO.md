# Diseño

## Para quién

Estudiantes de Ingeniería Informática, 18 años o más. Muchos no han programado nunca, pero son adultos y han elegido la carrera. Dos pruebas para cualquier cambio:

- ¿Lo abrirías en clase sin que se rían de ti?
- ¿Le enseña algo a quien no sabe, sin tratarlo como a un niño?

## Aspecto

Un robot cuadrúpedo con LiDAR trabaja un bloque de campo cortado a cuchillo que flota sobre un mar de nubes, con sol bajo de tarde. Nada de mascotas, caras ni colores de juguete.

La idea que lo une todo: **la interfaz está hecha del mismo perfil de acero que enmarca el terreno.** Cada ventana es un marco oscuro con la numeración grabada, y los números de línea van en el marco igual que las coordenadas en el borde del campo.

- **Robot:** hecho a partir de una foto del que tiene el grupo de investigación. Sin marca ni logotipo.
- **Acero y papel:** marcos `--acero`, interior `--papel`. Los colores están al principio de `src/ui/tema.css`. Hay versión oscura en Perfil.
- **Amarillo grano:** lo que está en marcha y lo que se puede pulsar o pagar. No se usa de adorno. **Rojo:** errores, detener y lo que falta para pagar.
- **Código:** los colores salen de los cultivos (azafrán, hoja, maíz) y del acero.
- **Letra:** Iosevka para el código e Iosevka Aile, su hermana proporcional, para el texto.

Lo que ya se rechazó por parecer de plantilla: tarjetas blancas redondeadas, azul como color principal, iconos sueltos sin texto, cristal esmerilado y sombras grises blandas.

## Escena

- **Luz:** un sol (`SOL` en `Cielo.tsx`) que comparten la sombra, el terreno y las nubes.
- **Nubes:** tienen volumen. Se calculan a media resolución y, con la cámara quieta, 20 veces por segundo. Es lo más caro de la escena: si va lento en portátiles, empieza por ahí.
- **Tierra:** surcos y terrones en la malla y grano fino en el material (`materialTierra`).
- **Cultivos:** el robot no los atraviesa. Aparta los tallos y se levantan cuando se va (`pisada` en `util.ts`). Las plantas altas crecen en las esquinas de la celda.

## Ventanas

La distribución sigue a la de The Farmer Was Replaced, porque funciona: el terreno ocupa toda la pantalla y todo lo demás flota encima. Es solo la disposición; el aspecto, los textos y las reglas son nuestros.

- Cada archivo es una ventana. ▶ y ▷ están en su barra, y pasan a ■ y ❚❚ mientras corre.
- Se arrastran por la barra, se pliegan, cambian de tamaño y se acoplan: al soltar una debajo de otra se mueven juntas.
- La documentación es otra ventana, con botón de volver.
- Arriba a la izquierda, las existencias. Arriba a la derecha, archivo nuevo, salida, perfil, documentación y árbol.

## Textos

- Precisos y cortos. Se usa el término correcto (iteración, ámbito, precondición) y se explica la primera vez.
- Sin felicitaciones, sin diminutivos y sin personaje que hable.
- Un error dice qué regla se ha roto y cómo se arregla. Debajo, el mensaje original de Python.
- Se dejan preguntas abiertas en lugar de la solución óptima. Los ejemplos funcionan, pero se pueden mejorar.

## Movimiento

El Worker dice cuánto dura cada acción y la animación ocupa justo ese tiempo. El estado se lee en cada fotograma, sin pasar por React. Si algo va a tirones, busca quién repinta la pantalla en cada acción: `useAlmacen` debe elegir lo mínimo.

## Modelos

El cuerpo, el muslo y la tibia son tres modelos de Meshy; `Robot.tsx` los monta y calcula la postura de cada pata. `arte/modelos.json` guarda cómo se pidieron y `arte/aligerar.py` los prepara para la web. Ahí mismo se engrosan las patas (`GROSOR`), porque Meshy las saca demasiado finas. El cuerpo venía con un hombro más largo que el otro y sin motores detrás: se refleja la mitad buena y se copian sus motores (`simetrizar`). Los cultivos y el terreno se generan con código.
