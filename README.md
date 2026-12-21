# Aprender los números

Una web para aprender los números sin distracciones.

## Modo básico (0–9)

- Un único número grande sobre un fondo claro.
- Toca la pantalla o pulsa una tecla para avanzar. El propio número es un botón accesible con Enter o espacio.
- Menú «Números» arriba a la derecha para elegir los que aparecen, con un mínimo de dos. La selección se guarda en este navegador.
- Cinco familias tipográficas del sistema, alternadas al azar sin repetir la misma familia consecutivamente. La fuente concreta depende de las instaladas en el dispositivo; se incluyen alternativas serif, sans serif y monoespaciadas.
- El mismo mecanismo de selección que [aprender-colores](https://github.com/ironbar/aprender-colores): una cola barajada sin duplicados, excluyendo el número actual cada vez que se rellena. No hay repeticiones consecutivas.
- Sin sonidos, efectos ni contadores.

## Modo intermedio (decenas del 10 al 90)

- Escucha únicamente los nombres de las nueve decenas: diez, veinte, treinta, cuarenta, cincuenta, sesenta, setenta, ochenta y noventa.
- Las seis opciones también son siempre decenas, sin números de una cifra ni otros números intermedios. Sesenta y setenta aparecen juntas cuando una de ellas es la respuesta correcta.
- Cada vuelta incluye las nueve decenas en orden aleatorio. Comparte con el modo avanzado el marcador, el control de velocidad y la posibilidad de repetir el audio.

## Modo avanzado (1–99)

- Escucha el nombre del número en español mediante la síntesis de voz del navegador (Web Speech API, preferencia por una voz es-ES). Puedes repetir el audio tantas veces como quieras. Usa el menú «Velocidad» para ajustar la lectura de 0,5× a 1,2× (0,8× por defecto); la elección se guarda en el navegador y se aplica a la siguiente reproducción.
- Elige entre seis opciones: se incluyen números que comparten decena o unidad y, si es distinto, el de las cifras invertidas. Para números de una cifra se mezclan distractores de una y dos cifras.
- Cada vuelta recorre los 99 números en orden aleatorio y no hay repeticiones consecutivas.
- Marcador de aciertos y errores. Se cuenta una sola respuesta por ronda; la solución se ilumina en verde y, si hay error, la respuesta elegida aparece en rojo. Pulsa «Siguiente número» para continuar o «Reiniciar» para empezar de cero.
- Tras contestar en cualquiera de los dos modos de escucha, el juego pronuncia la opción seleccionada y reproduce un efecto de acierto o error mediante Web Audio. Todas las tarjetas muestran un altavoz y se pueden pulsar para escuchar sus números y comparar la pronunciación, sin modificar el marcador.
- No requiere dependencias ni un servicio de voz propio. La disponibilidad de voces y su conexión dependen del navegador y del sistema operativo.

## GitHub Pages

1. Sube estos archivos a la rama `main` de tu repositorio.
2. En **Settings → Pages**, elige **Deploy from a branch**.
3. Selecciona **main** y **/ (root)** y guarda.

Si el repositorio se llama `aprender-los-numeros`, la dirección será `https://ironbar.github.io/aprender-los-numeros/`.

No requiere instalación ni compilación. También puedes abrir `index.html` directamente.

## Comprobaciones

Con Node.js instalado: `node --test`. Comprueba la selección, el almacenamiento, el cambio de fuente, las colas sin repeticiones, los distractores de los 99 números, sus nombres en español y la interacción del modo avanzado.

Inspirado en [aprender-colores](https://github.com/ironbar/aprender-colores) y [aprender-a-leer](https://github.com/ironbar/aprender-a-leer).
