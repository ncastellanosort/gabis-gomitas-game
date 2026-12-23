// Registro de los niveles de Navidad (4 y 5). Cada uno vive en sus archivos:
//   src/levels/<id>.js            el mapa
//   src/textos/<id>.js            sus textos
//   src/navidad/<id>-logica.js    reglas (sin DOM: también corre en las pruebas)
//   src/navidad/<id>-dibujo.js    dibujo
//   src/navidad/<id>-sonido.js    canciones y efectos
// game.js llama a estos ganchos de la lógica (todos opcionales; g = Game):
//   reset(g)              al crear o reiniciar la partida (al final de Game.reset)
//   play(g, dt, input)    reemplaza por completo el movimiento de la protagonista
//   check(g)              tras moverse: metas y zonas
//   update(g, dt)         cada paso mientras se juega
//   ending(g, dt)         cada paso en los estados 'ending' y 'won'
//   always(g, dt)         cada paso, en cualquier estado
//   collect(g, objeto)    al recoger una pieza (después de lo común)
//   physics(g, mood)      física propia (o null para la normal)
//   fx(g, dt)             partículas de ambiente
//   arya(g, dt)           true si el nivel mueve a Arya por su cuenta
//   camera(g)             { x, y } de la esquina de la cámara (se limita al nivel)
//   speaker(g, who)       { x, y } de quien habla (o null)
//   action(g)             tecla E o botón de acción; true si hizo algo
//   cartas(g)             cartas que se leen en el final, en orden (si no, texts.letter)
//   despedida(g)          al cerrar la última carta; true si falta algo antes del cartel final
//   espera(g)             true si en el final se espera a que toque el botón de acción
//   actionLabel(g)        texto del botón de acción, o '' para esconderlo
import * as nochebuena from './nochebuena-logica.js';
import * as barrio from './barrio-logica.js';
import * as trineo from './trineo-logica.js';

export const MODS = { barrio, nochebuena, trineo };
