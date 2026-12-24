# Gabis Hunger Games

Mini videojuego de plataformas en pixel art, con cinco niveles:

- **Nivel 1 · Gomitas of Love** (para cuando esté brava). Ella empieza brava, va
  encontrando gomitas por un jardín encantado y con cada una se le va pasando
  el enojo, hasta la escena final.
- **Nivel 2 · El asesinato de Pipu**. Un caso en cuatro actos para la
  investigadora criminal. De noche recorre la escena del crimen, el sendero
  con lluvia, la casa a oscuras (cocina, lavandería, cuarto y garaje) y el
  patio. Embala cada evidencia con su placa numerada, usa la linterna UV
  (rastros, migas y tinta invisible), espolvorea huellas, analiza pruebas al
  microscopio y descifra notas (César, espejo y un acróstico). También abre
  una caja fuerte, resuelve un «¿quién miente?» y arma una foto rota. Interroga
  a los testigos al estilo Ace Attorney (presionar y presentar pruebas) y
  persigue a una sombra misteriosa. En la libreta ordena la línea de tiempo y
  arma la teoría del caso. Al final gana el juicio con la jueza Tiana, contra
  las objeciones de Chif. Hay dos culpables.
- **Nivel 3 · Un tiempo para mí** (para cuando necesite un respiro). Un camino
  con niebla, solo para ella. Empieza gris, con una nubecita que le llueve
  encima, y va recogiendo pedacitos de sí misma (su paleta, un disco de jazz,
  sus tenis de bailar, sus audífonos, un lienzo en blanco). Con cada uno el
  mundo recupera el color y la música suma instrumentos. Las nubes grises de
  pensamientos se deshacen si se queda mucho rato encima; en el lago habla con
  su reflejo; él solo aparece de lejos, saludando. En el mirador amanece y hay
  una carta.
- **Nivel 4 · El trineo de Arya** (para cuando quiera volar). Arya hace de reno
  y Gabis reparte regalos por las chimeneas: tejados, tormenta de nieve y
  aurora. Nadie pierde: si un regalo no cae, la casa vuelve a aparecer. Al final
  queda un regalo sin nombre.
- **Nivel 5 · La Nochebuena de Gabis** (para cuando todo se vea oscuro). En
  **primera persona**: se fue la luz del barrio y ella lo recorre con su farolito.
  Las bolas están en una caja de su casa, los buñuelos se encuentran por el olor,
  Pipu cambia la natilla por su bufanda, Chif tiene al Niño Dios enredado entre las
  luces y el cable misterioso lleva a la estrella. Arya va adelante mostrando el
  camino. Con cada cosa se prende una zona y el villancico suma instrumentos. En
  cuatro cuadros hay cartas con foto; las que no encuentre salen en el final,
  antes de la última. Al final él le pide cerrar los ojos y la pantalla queda a
  oscuras, con un latido: es el momento de entregarle la cajita en persona. Con el
  primer botón (YA TIENE LA CAJITA) vuelve la imagen y él muestra una cajita igual,
  que espera cerrada. Con el segundo (YA LA ABRIÓ) sale de ella un corazón de oro
  que se va por debajo de la pantalla, hacia ella. Los textos están en `regalo`,
  dentro de `src/textos/barrio.js`.

El nivel 5 está sellado con una tablilla babilónica. Primero pide una contraseña
secreta, que escribe Nicolás cuando ya esté con ella (`clave.cerrada.secreta`, en
`src/textos/barrio.js`). Al abrirse el sello aparece el acertijo: las iniciales de
los versos, con el alfabeto al revés (Atbash), dan la palabra para entrar
(`clave.palabra`). Al recargar la página se vuelve a sellar.

Arya, su perrita, la acompaña en los cinco niveles.

Sin dependencias: HTML, CSS y JavaScript con Canvas 2D. Los sprites, los efectos
de sonido y la música se generan desde el código.

## Ejecutar

Necesitas Node.js 18 o superior.

```bash
npm start
```

Abre `http://localhost:5173`. La terminal también muestra una dirección para
abrirlo desde el teléfono si está en la misma wifi.

Alternativa sin Node: `python3 -m http.server 5173` y abrir la misma dirección.
Abrir `index.html` con doble clic no funciona, porque el navegador bloquea los
módulos de JavaScript en archivos locales.

## Controles

| Acción | Teclado | Teléfono |
| --- | --- | --- |
| Moverse | ← → o A / D | Botones ◀ ▶ |
| Saltar (mantener = salto más alto) | Espacio, W o ↑ | Botón SALTAR |
| Libreta de la detective (nivel 2) | L | Botón de libreta |
| Linterna UV (nivel 2) | U | Botón UV |
| Examinar la puerta, la caja fuerte, las huellas o el laboratorio (nivel 2) | E | Botón EXAMINAR (sale al lado de cada uno) |
| Interrogar a un testigo (nivel 2) o releer lo que dijo alguien | Clic sobre el personaje | Tocar al personaje |
| Caminar y girar (nivel 5) | W / S y ← → (o A / D); también arrastrar para mirar | CAMINAR y ◀ ▶; arrastrar para mirar |
| Coger, abrir o hablar (nivel 5) | E, Espacio o clic | Botón amarillo o tocar la pantalla |
| Volar (nivel 4) | Espacio sostenido sube, ← → frena o acelera | SALTAR sostenido, ◀ ▶ |
| Soltar un regalo (nivel 4) | E o clic en el cielo | Botón SOLTAR REGALO o tocar el cielo |
| Seguir el diálogo (interrogatorios, juicio, reflejo del nivel 3) | Enter o Espacio | Tocar la pantalla |
| Cerrar la libreta o una escena del caso | Esc | Botón CERRAR |
| Pausa | P o Esc | Botón de pausa |
| Silenciar | M | Botón de sonido |

En el teléfono se juega mejor en horizontal. El botón de pantalla completa
funciona en Android; en iPhone, Safari no lo permite.

## Personalizar

Todo lo que se cambia a menudo está en `src/config.js`:

- `texts.title`, `texts.levels`: el nombre del juego y de cada nivel en el menú.
- `texts.pipu`: todo el nivel 2. Entre otros: `clues` (evidencias), `witnesses`
  (declaraciones de cada testigo), `notes` (las notas cifradas), `door` (el
  acertijo), `lab` (el microscopio), `trial` (el juicio y sus objeciones),
  `sentence` (la sentencia) y `acts` (los avisos de cada acto).
  `texts.pipu.safe.code` es la clave de la caja fuerte (2114, la hora del
  recibo: si la cambias, cambia también el recibo en `clues.recibo`).
- `texts.tiempo`: todo el nivel 3 (pedacitos, pensamientos, conversación con el
  reflejo y la carta, en `texts.tiempo.letter`).
- `src/textos/trineo.js` (nivel 4), `src/textos/barrio.js` (diálogos del nivel 5) y
  `src/textos/nochebuena.js` (las cartas del 5): `recuerdos` son las de los cuadros, `letter` la
  del final y `fotos` los colores del vestido y del buso en los dibujos (las fotos
  están en `src/navidad/fotos.js`). En el 4, la carta marcada como BORRADOR está
  para cambiarla.
- La versión de plataformas del nivel 5 quedó guardada: para volver a ella, en
  `index.html` cambia `data-level="barrio"` por `data-level="nochebuena"`.
- `src/textos/anuncio.js`: la promoción que sale al entrar a la página hasta que se
  abre el nivel 5 (`activo: false` para quitarla).
- `menuNavidad`: nieve y gorritos en el menú (`false` para quitarlos en enero).
- `tiempo.heavy`: cuánto pesa caminar y saltar en la niebla al principio.
- `arya`, `chif`, `tiana`, `pipu`: colores de los animales.
- `texts.finalMessage`: el mensaje final («Gracias por jugar conmigo, mi crespita hermosa»).
- `texts.bigText`: el texto grande de la escena final.
- `texts.finalNote`, `texts.endingAsk`, `texts.endingReply`: el resto de la escena final.
- `texts.subtitle`: la frase bajo el título.
- `texts.intro`: los avisos del comienzo.
- `texts.pickup`: lo que dice ella con cada gomita.
- `texts.moods`: el indicador emocional (un texto por estado).
- `texts.npc`: lo que dice él en cada punto del nivel.
- `her` y `him`: colores de pelo, piel y ropa de cada personaje.
- `physics`: velocidad, altura de salto, gravedad.
- `audio`: volumen, música sí/no, empezar en silencio.

Los niveles (plataformas, gomitas, pistas, pedacitos, corazoncitos, honguitos) están en
`src/levels/`. Si cambias uno, ejecuta `npm test`: comprueba con la física real
que todas las gomitas, las pistas, los pedacitos y la meta siguen siendo alcanzables.

## Estructura

```
index.html        estructura de la página y pantallas
style.css         interfaz, diseño adaptable y controles táctiles
case-*.css        la libreta y las escenas del caso (nivel 2)
server.mjs        servidor local mínimo (npm start)
src/config.js     textos, colores y ajustes personalizables
src/main.js       arranque, interfaz, estados (inicio, pausa, final)
src/game.js       lógica: gomitas, emociones, pistas, sospechosos, Arya, finales
src/case/         nivel 2: caso.js (el expediente: lógica pura), ui-libreta.js y ui-escenas.js (interfaz)
src/navidad/      niveles 4 y 5: reglas (-logica), dibujo (-dibujo) y sonido (-sonido)
src/textos/       textos de los niveles 4 y 5
src/player.js     movimiento, salto, gravedad y colisiones
src/level.js      base común de los niveles (casillas, decoración)
src/levels/       menu.js (menú), gomitas.js (nivel 1), pipu.js (nivel 2), tiempo.js (nivel 3),
                  trineo.js (nivel 4), barrio.js (nivel 5) y nochebuena.js (su versión de plataformas)
src/sprites.js    pixel art de personajes y objetos
src/renderer.js   dibujo del mundo, fondos y partículas
src/audio.js      efectos de sonido y música (Web Audio)
src/input.js      teclado y controles táctiles
tests/            pruebas de lógica, un archivo por nivel (npm test las corre en paralelo)
```

## Publicarlo gratis

### Opción rápida: Netlify Drop

1. Entra a <https://app.netlify.com/drop>.
2. Arrastra la carpeta del proyecto.
3. Te da un enlace `https://algo.netlify.app`. Crea una cuenta gratuita para que
   el enlace no caduque y para cambiarle el nombre.

### Opción con GitHub Pages

```bash
git init
git add .
git commit -m "Gomitas of Love"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/gomitas-of-love.git
git push -u origin main
```

En GitHub: **Settings → Pages → Source: Deploy from a branch → main / (root)**.
En un par de minutos queda en `https://TU_USUARIO.github.io/gomitas-of-love/`.
El repositorio tiene que ser público en el plan gratuito.

Las rutas del juego son relativas, así que funciona en cualquier subcarpeta.
