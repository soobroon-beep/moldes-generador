# Generador de Moldes Gaby's

App de uso familiar: se sube la foto de una figura de fieltro y sale el molde para plotter de 60 cm, a tamaño real, con cada pieza completa, su nombre, cantidad y color.

## Cómo trabaja (`motor.js`)

1. **Siluetas.** El recortador (MobileSAM, corre en el navegador) saca todas las siluetas de la foto completa y de cuatro acercamientos.
2. **Inventario.** La IA ve la foto y las siluetas numeradas, y dice qué pieza de fieltro es cada una, de atrás hacia adelante.
3. **Faltantes.** Toda silueta o mancha que ninguna pieza explica se le vuelve a preguntar a la IA.
4. **Ojos.** Cada ojo se dibuja aparte y muy de cerca, por capas: pestaña, blanco, iris, pupila y brillo. El iris y la pupila se recortan con la orilla del ojo.
5. **Completar.** Las piezas tapadas se completan. La orilla visible siempre es la de la foto; la IA sólo dibuja lo escondido, y sólo puede crecer por debajo de lo que la tapa. Círculos, óvalos, aros y orillas de ondas salen con trazo perfecto.
6. **Dibujo a línea.** La figura completa se redibuja en línea negra sobre blanco, y la IA lo compara con la foto para quitar lo que sobra y agregar lo que falta. También se puede descargar.
7. **Revisión.** La IA compara cada corte con la foto. Lo que señala se corrige y se vuelve a revisar, hasta tres vueltas. Lo que quede en duda se avisa en pantalla.

Las piezas iguales se dibujan una sola vez con su cantidad total.

## Banco de moldes (`banco.js`)

Guarda foto y molde de cada modelo en el dispositivo (IndexedDB). Al crear un molde, la app busca los más parecidos y se los enseña a la IA como ejemplo. Los moldes que gustan se agregan con un botón. **Este repositorio es público: nunca subir aquí los moldes ni el archivo del banco.**

## Cambios y opiniones (`cambios.js`, `dictado.js`)

- **¿Le cambiamos algo?** En la pantalla del molde se escribe o se dicta un cambio («las orejas más grandes»), y si se quiere se toca antes la pieza. La IA no redibuja la figura: contesta qué pieza cambia y cómo (mover, escala, giro, suavizar, trazo nuevo, nombre, color, cantidad, agregar, quitar, unir) y la app lo aplica sólo ahí. Las demás piezas quedan idénticas y la escala no se mueve. El calco dentro de las piezas de abajo se corrige alrededor de lo que cambió, también el de la pieza gemela (el otro ojo, la otra oreja). Un trazo que se cruza o cae en otro lado no se aplica y se avisa. Se puede deshacer.
- **¿Cómo quedó?** Me gustó, Más o menos o No me gustó, con lo que falló. La IA convierte la opinión en reglas cortas (`lecciones`), que se leen al crear los moldes siguientes con los tres métodos: primero las de figuras parecidas y luego las más nuevas. Se ven y se quitan en Ajustes, y van en el respaldo del cerebro. «Me gustó» también guarda el molde en el banco.
- **Dictar** usa el dictado del navegador. Si no lo trae (Brave), graba y lo pasa a texto con Gemini o ChatGPT; con Claude solo no hay quien oiga la grabación.

Prueba sin IA: `node prueba-cambios.cjs`.

## IA

Sin IA sólo sale un borrador sin nombres. Opciones:

- **Gemini, gratis:** clave de https://aistudio.google.com/apikey. Se pega una vez en la app, o se abre el enlace con `#gk=CLAVE`.
- **ChatGPT:** clave de API, de pago.
- **Claude con clave de API:** de pago, clave de https://platform.claude.com. Se pone en Ajustes. Usa su propio método (`vectorial.js`) y al terminar dice cuánto gastó. Si se queda sin saldo y hay clave de Google, sigue con Gemini.
- **Claude, sin clave:** automático si la app se abre dentro de Claude.

La clave se guarda sólo en el dispositivo. Nunca subir claves a este repositorio.

## Pruebas

`node prueba-motor.cjs` revisa la geometría del motor sin fotos ni IA.

## Cómo se mide (`medicion/`)

`fig.py` dibuja figuras de fieltro inventadas de las que se conoce cada pieza exacta, también lo tapado. `mide.py figura nivel semilla` pasa la foto por la app real con una IA simulada que se equivoca (`normal`, `mala`, `pesima`) y califica: 1.0 = todas las piezas idénticas. Antes de publicar un cambio del motor hay que correr las cuatro figuras y una foto real; ninguna debe bajar.

El motor usa dos detectores: el recortador (SAM) y `regionesDeColor`, que encuentra lo chico. La lectura de la IA sólo se cambia cuando otra silueta le gana con margen claro en lugar, tamaño y color. Donde la orilla se ve manda la foto; la IA sólo completa lo tapado.

## Estilo del taller (del video de Gaby)

1. Se hace el dibujo a línea de la figura completa.
2. Ese dibujo queda calcado, en gris claro, dentro de la pieza base a tamaño real; sólo las líneas que se ven.
3. Cada pieza sale suelta con lo que lleva encima calcado adentro (la cara con ojos, nariz y boca; el pelo con la cara).
4. Las piezas se acomodan apretadas alrededor de las grandes, las chicas en los huecos; al final van nombres y colores.

## Método del taller (`dibujo.js`, el que usa la app por defecto)

1. La IA de imágenes (Gemini «Nano Banana») redibuja la foto a línea negra sobre blanco. Si Gaby ya tiene el dibujo (Procreate), se sube en «¿Ya tienes el dibujo a línea?» y no se redibuja nada.
2. Cada espacio cerrado del dibujo es un pedazo. La IA sólo junta pedazos en piezas y les pone nombre y color; una pieza sin pedazos no existe y no sale.
3. Revisión: cada pieza pintada de un color con su nombre; la IA corrige pedazos mal puestos.
4. Lo tapado lo dibuja la IA sobre el acercamiento de cada pieza, y sólo puede crecer por debajo de lo que la tapa.
5. Dentro de cada pieza va calcado el dibujo de lo que lleva encima; luego se acomoda el molde.

Si el redibujo falla, la app usa el método por foto (`motor.js`). `medicion/mide2.py` califica este método con dibujos de prueba que traen cortes y rayitas de más.

### Ajustes con el Renito (esfera ovalada)

- Si la línea de afuera trae un cortecito, el fondo ya no se mete a la figura: la orilla de la esfera se queda adentro.
- Una pieza que se ve partida en dos (la cinta que pasa detrás del moño, la caja del regalo detrás de su cinta) se une por debajo de lo que la tapa, sin rellenar de más.
- Una base partida por la figura de enfrente se completa con el óvalo de todo lo que se ve.
- Ojos: el ojo sale en óvalo limpio, contando el iris y el brillo que lleva encima; el iris sale redondo y recortado con el ojo.
- Frutos, bolitas y centros tapados se completan en círculo, y las redondas del mismo nombre y color salen una sola vez con su cantidad, como «Frutos 3 piezas».

## Método para Claude (`vectorial.js`)

Claude no genera imágenes, así que no puede redibujar la foto a línea como Gemini. En su lugar traza:

1. Ve la foto con cuadrícula en píxeles y dibuja cada pieza COMPLETA (también lo tapado) como un trazo de curvas u óvalo, de atrás hacia adelante, con nombre, color y cantidad. Las iguales van una vez, y en «copias» dice dónde va cada una de las otras.
2. La app encima ese dibujo en la foto, de cerca, y Claude corrige lo que no cae en la orilla, agrega lo que falte y quita lo que sobre (hasta dos vueltas). Un contorno que se cruza consigo mismo se le regresa.
3. Dentro de cada pieza se calca lo que lleva encima y se acomoda el molde.

Son de 2 a 3 consultas por molde y no usa el recortador. Prueba sin IA: `node prueba-vectorial.cjs`.
