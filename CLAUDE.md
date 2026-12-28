# Generador de moldes Gaby's · reglas para Claude

Lee este archivo antes de tocar nada. Si lo que él pide choca con una regla, dilo en una línea y espera su confirmación; si confirma, actualiza la regla aquí.

App familiar y privada: sale el molde de fieltro a partir de la foto de una figura. La usa su mamá: debe ser muy simple.

## Cómo trabajar (ahorro de límite)
- Responde siempre en español, corto y claro. No repitas estas reglas ni expliques cada paso.
- Lee solo lo que toca el cambio: usa el mapa de abajo y busca con grep antes de abrir archivos. Los archivos grandes se leen por tramos, nunca completos.
- No abras `vendor/`, imágenes, modelos, `node_modules/` ni JSON de datos.
- Haz solo lo que se pidió. No muevas, rediseñes ni «mejores» otra cosa; si ves una falla aparte, avísala en una línea.
- Arregla la causa, prueba lo que cambiaste y di con franqueza lo que no pudiste probar. No digas que algo funciona sin comprobarlo.
- Un cambio que se ve se revisa en celular y en PC.

## Reglas para todos los proyectos
- Nunca se pierden datos del usuario: nada de borrar, renombrar o migrar claves, colecciones o historial sin respaldo y sin que él lo apruebe.
- Este repositorio es PÚBLICO: ni llaves, ni correos, ni datos de personas en el código, en los registros o en los commits.
- La IA por defecto es gratis, sin cuentas ni ventanas; la IA propia del usuario solo se usa si él la configura, y si falla se regresa a la gratis.
- No inventar datos, resultados ni cifras. Lo simulado se marca como simulado.
- Rediseñar = identidad visual nueva y completa, sin tocar funciones. Si no pide rediseño, se respeta el aspecto actual.

## Regla del molde (irrompible)
- Se imprime en plotter: ancho EXACTO de 60 cm; el alto es variable y se aprovecha el espacio. Tamaño real.
- Es un despiece: cada pieza suelta, no la figura armada. Piezas iguales una sola vez, con su cantidad.
- Ninguna pieza puede faltar: la revisión de faltantes es obligatoria. Si falta una, el molde está mal.
- Las piezas tapadas se dibujan completas (la cabeza redonda bajo el gorro).
- Líneas limpias y círculos bien hechos. Textos con nombre, cantidad y color, sin números. Ortografía revisada.
- Las piezas se detectan por forma y silueta, no por color.

## Forma de trabajo
- 100 % automático: ella solo pone número, nombre, altura aproximada y la foto.
- Orden: foto → dibujo a línea limpio sin cambiar nada → separar piezas → revisar que no falte ninguna → completar lo tapado → acomodar.
- Meta: que la app sola dé un molde igual o mejor que el de referencia. En cada cambio, pasa una figura de prueba y enséñale el resultado en el chat; no le entregues moldes hechos a mano.
- IA: Gemini por defecto y un modelo abierto de respaldo. La clave es propia de Moldes, no la de VORTEX. Gastar poco. Claude con clave de API es opcional y está a prueba (traza con curvas, `vectorial.js`).
- Nunca subir al repo moldes, fotos de modelos ni el archivo del banco.

## Mapa
- `motor.js` (geometría) · `perfiles.js`, `reconstruir.js`, `dibujo.js`, `formas.js`, `capas.js`, `vectorial.js` (método para Claude) · `cambios.js` (cambios pequeños sobre el molde hecho y lecciones aprendidas) · `dictado.js` (voz) · `filtros.js` (revisión) · `taller.js` · `banco.js` · `index.html` (interfaz) · `sam/` (recortador, no leer)
- Pruebas: `node prueba-motor.cjs` y las demás `prueba-*.cjs`. Medición: `medicion/`. Detalle en `README.md`.
