# 03 · Respuesta y sonido

El motor avisa, y cada parte reacciona por su cuenta: `efectos.js` dibuja, `eventos.js`
suena y `vibraciones.js` vibra. El motor no conoce a ninguna. La lista completa de avisos,
con sus datos, está en [EVENTOS.md](EVENTOS.md).

## Qué fallaba y cómo quedó

| Antes | Ahora |
|---|---|
| El avance temblaba: se perdía el tiempo sobrante de cada paso | El resto se guarda y el paso es regular |
| La manzana desaparecía una casilla antes que la boca | Desaparece al tocarla, y suena a la vez |
| El margen de gracia existía sin verse | Se ve y se oye: «¡A tiempo!» |
| La fila del derrumbe mataba sin que cayera nada | Se agrieta, late y cae |
| Muda borraba media serpiente sin rastro | La piel queda un momento en el suelo |
| Ganar no tenía celebración | Victoria propia, con música y luz |
| Perder eran 250 ms de parpadeo | Poco más de medio segundo que se entiende y se salta con un toque |
| Los números flotaban más de 5 s | Se van enseguida |

## Reglas

- **Girar no hace ruido ni vibra.** Es lo que más se repite.
- **Lo frecuente es pequeño; lo raro es grande.** La manzana sube de tono con la racha; un
  linaje o el jefe tienen su momento.
- **Un aviso dura lo que dura el peligro.** El motor manda la duración; en pausa, calla.
- **Subir es bueno, bajar es perder, ruido grave es derrumbe.** La nota que sube antes de
  una embestida es solo de Hondón.
- **Ninguna pérdida suena a premio.**

## Música

Cada lugar tiene su pieza, hecha con el mismo motivo, y una capa que se abre con la racha.
El peligro añade tambor y tensión que también se oyen en un altavoz pequeño. Hondón tiene
su propia música, que aprieta en cada fase.

Medido pintando el motor sin conexión (no es un teléfono): el nivel 1 pasa de -23,5 a
-20,2 LUFS a volumen de fábrica, y todo a la vez al máximo llega a -1,5 dBTP, sin saturar.

## Descartado

Congelar la imagen en cada golpe, temblor al comer y vibrar con cada manzana: molestaban
al girar y gastaban la atención.

## Falta

Oírlo en un teléfono y con auriculares, sentir la vibración real y comprobar qué pasa
con una llamada entrante.
