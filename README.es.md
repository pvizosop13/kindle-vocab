# kindle-vocab

Convierte las palabras que subrayas en tu Kindle en un **diccionario personal para estudiar en el móvil**: lista con buscador y tarjetas de repaso con repetición espaciada. **Funciona en el navegador: no hay que instalar nada, ni programar, ni crear cuentas.**

🇬🇧 [English README](README.md)

![Diccionario, repaso y añadir](docs/screenshots/screens.png)

**▶ Abrir la aplicación: `https://pvizosop13.github.io/kindle-vocab/`** *(¿quieres tu propia copia? Ver Publicar tu propia copia; ver [Publicar tu propia copia](#publicar-tu-propia-copia))*

- Lee el `My Clippings.txt` del Kindle **y** las exportaciones HTML o de texto de la app de Kindle.
- Guarda palabras sueltas, locuciones y latinismos (hasta 4 palabras por defecto); ignora citas largas, notas y marcadores.
- Las definiciones las redacta **el chatbot que prefieras**: la aplicación prepara el texto para pegar y recoge la respuesta. Sin claves de API ni cuentas.
- **Tus datos nunca salen de tu móvil**: se guardan en el navegador de tu dispositivo. Sin servidor ni rastreadores.
- Funciona sin conexión una vez abierta, y se añade a la pantalla de inicio como una app.
- Cualquier idioma en el que puedas redactar definiciones (la aplicación está en español e inglés).

## Antes de empezar: subraya las palabras

La herramienta solo conoce lo que **subrayas**. Mientras lees, en el Kindle o en la app de Kindle, **subraya cada palabra o expresión que quieras aprender**: mantén pulsada la palabra, ajusta la selección y elige *Resaltar* (*Subrayar*).

- Subraya solo la palabra o la expresión (de 1 a 4 palabras). Los fragmentos más largos se tratan como citas y se ignoran a propósito.
- Las notas y los marcadores se ignoran; solo cuentan los subrayados.
- Subraya la palabra tal como aparece en el texto (plural, femenino, conjugada...). La forma de diccionario la pone el chatbot después.

## Uso en el móvil, paso a paso

1. Abre la aplicación (copia y pega el link) en **Safari** (iPhone) o **Chrome** (Android) → *Compartir* → **Añadir a pantalla de inicio**. En iPhone esto importa: así Safari no borra los datos si pasan semanas sin abrirla.
2. Pestaña **Añadir** → *Elegir archivos* y selecciona tus subrayados (ver [Cómo conseguir los subrayados](#cómo-conseguir-los-subrayados)). Verás cuántas palabras nuevas hay.
3. En *Definiciones* pulsa **Copiar petición**, pégala en un chatbot (hay enlaces a Claude, ChatGPT y Gemini), copia **toda** su respuesta y pégala en el cuadro *Respuesta del chatbot* → **Añadir definiciones**.
4. **Diccionario**: búscalas cuando quieras. **Repasar**: tarjetas con repetición espaciada (cajas de 0/1/3/7/16/35 días).
5. Para añadir palabras nuevas, repite 2 y 3. Las palabras ya conocidas o borradas no se duplican.

Cada entrada tiene **⋯** para editar o borrar (lo borrado no vuelve al reimportar) y un enlace a un diccionario por si el chatbot se equivoca; las dudosas llevan la etiqueta *Por revisar*.

## Cómo conseguir los subrayados

### Opción A: `My Clippings.txt` del Kindle
Conecta el Kindle al ordenador por USB; el archivo está en la carpeta `documents`. Pásalo al móvil (AirDrop, correo, nube) y elígelo en *Añadir*. La aplicación muestra la fecha del subrayado más reciente del archivo, que te dice si el Kindle sigue escribiendo en él.

### Opción B: exportar desde la app de Kindle
Para libros enviados con *Send to Kindle* (aparecen también en la app del móvil; los copiados por USB normalmente no):

1. Abre el libro en la app de Kindle y entra en sus **Anotaciones**.
2. Usa **Compartir / Exportar**, estilo de cita **Ninguno**, formato **HTML** (un archivo de texto también sirve).
3. Guarda el archivo en *Archivos* y elígelo en *Añadir* (puedes elegir varios a la vez).

> **Formato verificado.** El importador se ha probado con una exportación HTML real de la app de Kindle (en español, 258 subrayados): [`examples/es/kindle-app-export-REAL-El_arbol_de_la_ciencia.html`](examples/es/kindle-app-export-REAL-El_arbol_de_la_ciencia.html). Cada subrayado es un par `noteHeading` («Subrayar(Amarillo) - Capítulo > Página 6 · Posición 27») y `noteText` (la palabra); las notas se omiten. El título sale del nombre del archivo del libro. Otros idiomas de la app o exportaciones distintas pueden variar: si algo no se importa bien, abre una incidencia con unas líneas anonimizadas. Los nombres de menú vienen de comentarios sobre Android y pueden cambiar en iOS.

### Si `My Clippings.txt` deja de actualizarse
Algunos usuarios cuentan que, tras una actualización del software del Kindle (un hilo de Reddit nombra la 5.19.6), los subrayados se guardan en cada libro pero ya no se añaden a `My Clippings.txt`. Es información de usuarios (como yo, que mi My_Clippings.txt dejó de almacenar subrayados desde el 4 de agosto de 2026). Si la fecha *más reciente* que muestra la aplicación es anterior a tu última lectura, usa la Opción B, o copia los subrayados de `read.amazon.com/notebook`, pégalos en el cuadro de texto de *Añadir* (uno por línea).

## Copia de seguridad y Anki

En **Ajustes**: *Guardar copia* (archivo `.json`; hazlo de vez en cuando) y *Restaurar o fusionar*. También *Descargar archivo para Anki* (en Anki: Archivo → Importar y marca «Permitir HTML en los campos»). Ganas un planificador más fino y estadísticas; pierdes que las ediciones no vuelvan a esta aplicación.

## Publicar tu propia copia

La aplicación es la carpeta `docs/` (archivos estáticos). Para tener tu dirección:

1. Crea un repositorio público en GitHub y sube el contenido de este proyecto (nunca subas tu `My Clippings.txt`).
2. *Settings → Pages → Deploy from a branch → `main` / `/docs`*.
3. En un minuto tendrás `https://pvizosop13.github.io/kindle-vocab/`.

Tu diccionario **no** se publica: vive en el navegador de cada persona. Solo es público el código y los ejemplos. (Netlify, Cloudflare Pages o abrir `docs/index.html` en local también sirven.)

## Idiomas

En *Ajustes* eliges el idioma de los libros y definiciones (es, en, fr, de, it, pt u otro) y el de la aplicación (es, en). Para traducir la interfaz a otro idioma, añade un bloque en `I18N` de `docs/app.js`. Kindle escribe `My Clippings.txt` en el idioma del dispositivo: español e inglés están probados; los marcadores de francés, alemán, italiano y portugués están incluidos pero sin verificar (ver `HIGHLIGHT_RE` en `docs/kv-core.js`). El chino y el japonés no se admiten por el recuento de palabras.

## Límites y transparencia

- Las entradas se emparejan por la forma exacta subrayada: «ufana» y «ufano» son dos entradas.
- Las definiciones las escribe un modelo de lenguaje salvo que las edites. Comprueba lo que importe.
- Los datos viven en un solo dispositivo y navegador; no se sincronizan. Haz copias de seguridad.
- Sin relación con Amazon. Kindle es una marca de Amazon.

## Archivos

```
docs/               LA APLICACIÓN (index.html, app.js, kv-core.js, sw.js, manifiesto, iconos, ejemplos)
kindle_vocab.py     versión por línea de comandos (opcional)
web/, i18n/         plantilla y traducciones de la versión de línea de comandos
examples/           ejemplos de dominio público (Don Quijote, Moby-Dick)
tests/              python3 -m unittest discover -s tests   (las pruebas del navegador necesitan Playwright)
```

## Versión avanzada: línea de comandos (opcional)

Para quien prefiera una terminal: `kindle_vocab.py` (Python 3.9+, sin dependencias) hace lo mismo con archivos locales, y `build` genera además una página de solo lectura en `site/`.

```bash
python3 kindle_vocab.py init --lang es
python3 kindle_vocab.py import "My Clippings.txt" export1.html   # crea data/dictionary.json
python3 kindle_vocab.py prompt                                   # data/prompt-01.txt para el chatbot
python3 kindle_vocab.py merge respuesta.json
python3 kindle_vocab.py anki                                     # data/anki.tsv
python3 kindle_vocab.py build                                    # site/
```

`data/dictionary.json` se puede cargar en la aplicación con *Ajustes → Restaurar o fusionar copia*. Ejemplo con los datos incluidos: `python3 kindle_vocab.py --data /tmp/demo import "examples/es/My Clippings.txt"`.

## Licencia

MIT, ver [LICENSE](LICENSE). Se agradecen contribuciones, sobre todo muestras reales (anonimizadas) de exportaciones de la app de Kindle y de `My Clippings.txt` en otros idiomas.
