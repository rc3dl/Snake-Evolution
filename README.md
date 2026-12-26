# Snake Evolution

Un snake roguelike en pixel art para PC y Android. Diez niveles, un derrumbe
que no espera, cartas que cambian cada partida y mejoras que se quedan contigo.

**Versión 1.2.1** · Identificador Android `com.snakeevolution.game` · Sin cuentas
ni anuncios. Se juega sin conexión y todo el progreso vive en el dispositivo; la red solo
sirve para buscar actualizaciones en Android.

**Jugar en Android:** descarga el APK de la
[última versión](https://github.com/rc3dl/Snake-Evolution/releases/latest).

## Empezar

Necesitas Node.js 22.12 o posterior.

```powershell
npm ci
npm run dev
```

Vite muestra dos direcciones: la local y la de red (*Network*), que sirve para
abrirlo desde un teléfono en la misma Wi-Fi. Si PowerShell bloquea `npm.ps1`,
usa `npm.cmd`.

| Comando | Qué hace |
|---|---|
| `npm run dev` | Juego en modo desarrollo |
| `npm run build` | Versión final en `dist/` |
| `npm run lint` | Revisión del código |
| `npm run probar` | Pruebas automáticas (motor, mapas, guardado, audio, gestos…) |
| `npm run simular` | Un jugador automático mide la dificultad ([balance](docs/BALANCE.md)) |
| `npm run sprites` / `interfaz` | Regenera la serpiente guardiana / los marcos y fondos (Python, ver abajo) |
| `npm run android:init` / `android:sync` / `android:open` | Proyecto Android ([guía](README-MOBILE.md)) |

Los generadores de dibujos usan Python 3 con lo que indica
`herramientas/requirements.txt` (Pillow y NumPy).

## Cómo se juega

Come manzanas, crece hasta el tamaño que pide la trampilla y sal antes de que el
derrumbe te alcance.

| Acción | Teclado | Teléfono |
|---|---|---|
| Girar | Flechas o WASD | Deslizar en cualquier parte |
| Habilidad 1 / 2 | Espacio / E | Tocar / tocar con dos dedos |
| Pausa | Esc o P | Mantener pulsado, o botón Atrás |

- **Caminos nuevos cada partida**, creados a partir de una *semilla* de seis
  caracteres que se puede repetir o compartir. Los diez mapas originales siguen
  disponibles en Ajustes → Caminos → Clásicos.
- **Dificultad adaptativa**, fija o relajada. Nunca cambia a mitad de un nivel.
- **Retos** permanentes con mapas fijos y sin mejoras, **hitos** que dan
  reliquias y **aspectos** que solo cambian la apariencia.
- **Hondón**, un jefe que se vence rodeándolo con el cuerpo, tras el nivel 5.
- **Linajes** según las cartas que elijas y **brasas** opcionales tras la primera victoria.

## Tu partida

Se guarda sola en el almacenamiento local, con una copia de respaldo. Si la app
se cierra a media partida, se cobra lo ganado hasta el último nivel superado.
**Desinstalar o borrar los datos la elimina.** En Ajustes → Tu partida puedes
copiarla como texto y recuperarla en otro dispositivo, también entre PC y Android.

## Documentación

- [Arquitectura](docs/ARQUITECTURA.md): cómo está hecho y dónde tocar cada cosa.
- [Sistema visual](docs/diseno/SISTEMA-VISUAL.md): materiales, colores, letra y antes/después.
- [Balance](docs/BALANCE.md): curva, economía y mediciones.
- [Teléfono y Android](README-MOBILE.md) · [Primera versión firmada](docs/ANDROID-RELEASE.md)
- [Evolución visual y de juego](docs/evolucion/04-propuesta-bosses-skins-biomas.md) · [medidas](docs/evolucion/00-estado-y-baseline.md)
- [Requisitos y estado](docs/REQUISITOS.md) · [Registro de cambios](REGISTRO-DE-CAMBIOS.md)
- [Auditoría del 25-12-2026](docs/auditorias/2026-12-25-auditoria-integral.md) (describe el
  código **anterior** a la 1.1.0)
