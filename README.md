# Aprender los números

Una web para reconocer los números **del 0 al 9**, sin distracciones.

- Un único número grande sobre un fondo claro.
- Toca la pantalla o pulsa una tecla para avanzar. El propio número es un botón accesible con Enter o espacio.
- Menú «Números» arriba a la derecha para elegir los que aparecen, con un mínimo de dos. La selección se guarda en este navegador.
- Cinco familias tipográficas del sistema, alternadas al azar sin repetir la misma familia consecutivamente. La fuente concreta depende de las instaladas en el dispositivo; se incluyen alternativas serif, sans serif y monoespaciadas.
- El mismo mecanismo de selección que [aprender-colores](https://github.com/ironbar/aprender-colores): una cola barajada sin duplicados, excluyendo el número actual cada vez que se rellena. No hay repeticiones consecutivas.
- Sin sonidos, efectos, contadores, dependencias ni peticiones a servicios externos.

## GitHub Pages

1. Sube estos archivos a la rama `main` de tu repositorio.
2. En **Settings → Pages**, elige **Deploy from a branch**.
3. Selecciona **main** y **/ (root)** y guarda.

Si el repositorio se llama `aprender-los-numeros`, la dirección será `https://ironbar.github.io/aprender-los-numeros/`.

No requiere instalación ni compilación. También puedes abrir `index.html` directamente.

## Comprobaciones

Con Node.js instalado: `node --test`. Comprueba la selección, el almacenamiento, el cambio de fuente y la cola sin repeticiones, también en sus límites.

Inspirado en [aprender-colores](https://github.com/ironbar/aprender-colores) y [aprender-a-leer](https://github.com/ironbar/aprender-a-leer).
