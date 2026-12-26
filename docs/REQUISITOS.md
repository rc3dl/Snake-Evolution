# Requisitos y estado (versión 1.2.0, 26-12-2026)

Origen: plan de evolución, [auditoría](auditorias/2026-12-25-auditoria-integral.md),
contexto de la sesión y bocetos de la serpiente. Donde se contradicen manda el plan.

| Fase | Estado | Notas |
|---|---|---|
| F0 Red de seguridad | Hecho | Pruebas del motor sin pantalla, lint en todo `src/`, `npm ci` y flujos de GitHub en verde |
| F1 Bloqueos | Hecho | Una prueba por fallo |
| F2 Guardado | Hecho | v4, copia, reparación, exportar e importar, partidas interrumpidas |
| F3 Curva y ritmo | Hecho, sin validar con personas | El tiempo jugando es 65–73 %, no el 75 % previsto ([balance](BALANCE.md)) |
| F4 Generador y semillas | Hecho | 200.000 mapas (10.000 semillas × 10 niveles × 2 modos) sin romper reglas |
| F5 Adaptación y retos | Hecho, sin validar con personas | Seis retos permanentes |
| F6 Android firmado | Hecho | APK 1.1.0 instalado y jugado en el emulador ([guía](ANDROID-RELEASE.md)) |
| F7 Audio y aspectos | Hecho | Nadie ha escuchado todavía la mezcla con altavoces reales |
| F8 Actualizador | Publicado con la 1.1.0 | Consulta a GitHub comprobada con la app oficial. La descarga e instalación completas solo se han probado con un servidor local y claves de prueba: se verán de verdad con la 1.1.1 |
| F9 Identidad visual | Hecho, sin validar con personas | [Sistema visual](diseno/SISTEMA-VISUAL.md), con antes y después |

| F10 Evolución visual y de juego | Hecho, sin validar con personas | Lugares, criaturas, efectos, música, Hondón, linajes, brasas y obras ([detalle](evolucion/04-propuesta-bosses-skins-biomas.md)). Revisión independiente con 13 hallazgos, todos corregidos |

## Peticiones concretas

| Petición | Estado |
|---|---|
| Serpiente guardiana icónica | Hecha de nuevo; los bocetos a medias no se usan |
| Iconos pixel propios, sin emojis | 84 iconos del juego y 4 de gestos |
| PC y Android con el mismo núcleo | Probado en navegador (de 900×600 a 2560×1080, 375×812, 812×375 y 412×915) y en emulador (Android 17) |
| Jugar y navegar solo con teclado | Probado: Tab, Enter, Escape y teclas 1 a 4 en las cartas |
| Pasar la partida entre PC y Android | Copiar y pegar un texto en Ajustes; sin cuentas ni servidor |
| Iconos de la app con la serpiente nueva | Hechos: retrato de la guardiana (`npm run android:iconos`) |
| Borrar `app-debug.apk` del repositorio | Hecho; sigue en el historial de git |

## Descartado a propósito

Ruletas, eventos por fecha, meteorología como mecánica, Root/Shizuku, JavaScript remoto,
cuentas, telemetría, anuncios y pagos. Modo infinito, tercer bioma y ejecutable de PC
quedan para más adelante.

## Sin probar

- Teléfonos reales: rendimiento, batería, vibración y sonido. En el emulador el campamento
  va a 17 ms por cuadro; no se midió una partida larga.
- Actualizar con el teléfono sin espacio, y versiones de Android anteriores a la 17.
- Personas jugando.

## Deuda conocida

- `npm audit` deja un aviso alto en `tar`, que solo usa Capacitor CLI al compilar; no
  viaja en el juego.
- `engine.js` sigue siendo un archivo grande; ya tiene pruebas para dividirlo sin miedo.
- El repositorio no tiene licencia.
