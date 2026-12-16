# Generador de Moldes Gaby's

App de uso familiar: se sube la foto de una figura de fieltro y sale el molde para plotter de 60 cm, a tamaño real, con cada pieza completa, su nombre, cantidad y color.

## Cómo trabaja (`motor.js`)

1. **Siluetas.** El recortador (MobileSAM, corre en el navegador) saca todas las siluetas de la foto completa y de cuatro acercamientos.
2. **Inventario.** La IA ve la foto y las siluetas numeradas, y dice qué pieza de fieltro es cada una, de atrás hacia adelante.
3. **Faltantes.** Toda silueta o mancha que ninguna pieza explica se le vuelve a preguntar a la IA.
4. **Completar.** Las piezas tapadas se completan. La orilla visible siempre es la de la foto; la IA sólo dibuja lo escondido, y sólo puede crecer por debajo de lo que la tapa. Círculos, óvalos, aros y orillas de ondas salen con trazo perfecto.
5. **Revisión.** La IA compara cada corte con la foto. Lo que señala se corrige y se vuelve a revisar, hasta tres vueltas. Lo que quede en duda se avisa en pantalla.

Las piezas iguales se dibujan una sola vez con su cantidad total.

## IA

Sin IA sólo sale un borrador sin nombres. Opciones:

- **Gemini, gratis:** clave de https://aistudio.google.com/apikey. Se pega una vez en la app, o se abre el enlace con `#gk=CLAVE`.
- **ChatGPT:** clave de API, de pago.
- **Claude:** automático si la app se abre dentro de Claude.

La clave se guarda sólo en el dispositivo. Nunca subir claves a este repositorio.

## Pruebas

`node prueba-motor.cjs` revisa la geometría del motor sin fotos ni IA.
