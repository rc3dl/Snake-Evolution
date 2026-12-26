# 01 · Investigación y referencias (26-12-2026)

Qué se consultó, qué se aplicó y qué no se pudo comprobar. La investigación la hicieron
hilos en la nube; aquí se recoge solo lo que cambió algo del juego. No se descargó ni se
copió arte, sonido o código de otros juegos. Las referencias anteriores siguen en
[REFERENCIAS.md](../diseno/REFERENCIAS.md).

## Imagen

| Fuente | Qué se aplicó |
|---|---|
| [Dead Cells, Game Developer](https://gamedeveloper.com/production/art-design-deep-dive-giving-back-colors-to-cryptic-worlds-in-i-dead-cells-i-) | Los biomas vecinos no comparten tono; lo que amenaza lleva más saturación y luz que el fondo |
| [Order of the Sinking Star, Creative Bloq](https://creativebloq.com/features/how-jonathan-blows-team-made-a-thousand-puzzle-game-thats-gorgeous-and-readable) | Las mismas reglas en todos los lugares, con otra geología |
| [Reducir la confusión visual](https://gamedeveloper.com/design/how-to-reduce-visual-confusion-in-your-game) | Prueba en grises; el detalle del suelo, con poco contraste |
| Slynyrd [1](https://www.slynyrd.com/blog/2018/1/10/pixelblog-1-color-palettes), [43](https://www.slynyrd.com/blog/2023/3/26/pixelblog-43-top-down-tiles-part-2) y [62](https://www.slynyrd.com/blog/2026/5/27/pixelblog-62-landscape-backgrounds) | Giro de tono en las paletas, sombra corta igual para todos los muros, lejanía sin contraste |
| [Pixel art nítido, MDN](https://developer.mozilla.org/en-US/docs/Games/Techniques/Crisp_pixel_art_look) | Escala siempre entera |
| [Clarity in League, Riot](https://www.leagueoflegends.com/en-us/news/dev/clarity-in-league/) | Una criatura elegible nunca se lee peor que la base |
| [Pixel Joint, 16×16](https://pixeljoint.com/forum/printer_friendly_posts.asp?TID=12711) | Grupos de 2 px o más; nada de detalle suelto |

## Respuesta y sonido

| Fuente | Qué se aplicó |
|---|---|
| [Designing Game Feel: A Survey](https://ar5iv.arxiv.org/html/2011.09201) | Temblor con dirección; demasiado efecto tapa lo importante |
| [Celeste y el perdón](https://maddymakesgames.com/articles/celeste_and_forgiveness/) | El margen de gracia se enseña en vez de ocultarlo |
| [Vibración, Android](https://developer.android.com/develop/ui/views/haptics/haptics-principles) | Lo frecuente, muy suave: la manzana normal no vibra |
| Xbox [117](https://learn.microsoft.com/da-dk/gaming/accessibility/xbox-accessibility-guidelines/117) y [118](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/118) | El temblor se puede quitar; nada grande parpadea más de tres veces por segundo |
| [Peggle Blast](https://blog.audiokinetic.com/en/peggle-blast-peg-hits-and-the-music-system) | Cada manzana de la racha sube por la escala de la música |
| [El sonido de Hades](https://gameplay.co/hades-game-music-sound-design-darren-korb-supergiant-games/) | Capas de música que entran con la acción |
| [Niveles de mezcla IESD](https://www.audiogang.org/wp-content/uploads/2015/04/IESD-Mix-Ref-Levels-v03.02.pdf) | Referencia para móvil: -16 LUFS ± 2 |
| [Pérdidas disfrazadas de premio](https://pmc.ncbi.nlm.nih.gov/articles/PMC8144080) | Ningún sonido de premio acompaña a una pérdida |

## Jefe

| Fuente | Qué se aplicó |
|---|---|
| [Boss Battle Design and Structure](https://www.gamedeveloper.com/design/boss-battle-design-and-structure) | El jefe examina algo ya aprendido y avanza por actos: por eso los topillos van antes |
| [Consejos de un diseñador de combate](https://gamedeveloper.com/design/opinion-boss-design---tips-from-a-combat-designer) | Avisos de 1 a 1,5 s; el de Hondón dura 1,7 s porque hay que mover un cuerpo largo |
| [Into the Breach](https://gamedeveloper.com/design/-i-into-the-breach-i-dev-on-ui-design-sacrifice-cool-ideas-for-the-sake-of-clarity-every-time-) | Se pinta exactamente la zona que hace daño |
| [The Level Design Book](https://book.leveldesignbook.com/process/combat/encounter) | Una amenaza a la vez: no hay derrumbe durante el jefe |
| [Blasnake](https://abagames.itch.io/blasnake), [Loopwyrm](https://www.moddb.com/games/loopwyrm) | Rodear con el cuerpo ya existía. Lo propio: tropieza con tu cuerpo, la regla cambia por fases y la meta está en su lomo. No se jugaron, solo se vieron sus páginas |

## Ganas de volver

Cristhian pidió un juego que enganche sin perder su esencia. Se buscó en motivos sanos:

| Fuente | Qué se aplicó |
|---|---|
| [Curiosity in Games](https://eprints.whiterose.ac.uk/210197/) (solo el resumen) | Lugares, criaturas en silueta y linajes por descubrir |
| [Autodeterminación, Rochester](https://www.rochester.edu/news/printable.php?id=2719) (nota de prensa) | El jugador elige su meta y si enciende brasas |
| [Meta frente a recompensa](https://home.uchicago.edu/ourminsky/Goal%20vs%20Reward%202023.pdf) | Una sola meta cercana a la vista, no veinte |
| [Márgenes de fallo](https://mkremins.github.io/blog/failure-margins-feedback-loops) | El informe dice por cuánto se perdió, con la cifra real |
| [Dificultad y motivación](https://pmc.ncbi.nlm.nih.gov/articles/PMC8482356/) (muestras pequeñas) | Se conserva la dificultad adaptativa; las brasas son opcionales |
| [Vampire Survivors y el juego de azar](https://theconversation.com/vampire-survivors-how-developers-used-gambling-psychology-to-create-a-bafta-winning-game-203613) | Lo que **no** se copia: el «casi» fabricado y los cofres de tragaperras |

No hay racha diaria, energía, avisos para volver, azar opaco ni nada que caduque.

## Límites

- Varias fuentes se leyeron solo en resumen, y no se analizaron vídeos ni otros juegos de
  serpiente en movimiento.
- Que todo esto dé más ganas de jugar es **criterio de diseño, no un hecho**: falta verlo
  con personas.
