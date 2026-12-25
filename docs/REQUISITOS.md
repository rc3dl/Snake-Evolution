# Requisitos y estado (versión 1.1.0, 25-12-2026)

Origen: plan de evolución, [auditoría](auditorias/2026-12-25-auditoria-integral.md),
contexto de la sesión y bocetos de la serpiente. Donde se contradicen manda el plan.

| Fase | Estado | Notas |
|---|---|---|
| F0 Red de seguridad | Hecho | Pruebas del motor sin pantalla, lint en todo `src/`, `npm ci`, flujo del APK corregido (falta verlo pasar en GitHub) |
| F1 Bloqueos | Hecho | Una prueba por fallo |
| F2 Guardado | Hecho | v4, copia, reparación, exportar e importar, partidas interrumpidas |
| F3 Curva y ritmo | Hecho, sin validar con personas | El tiempo jugando es 65–73 %, no el 75 % previsto ([balance](BALANCE.md)) |
| F4 Generador y semillas | Hecho | 200.000 mapas (10.000 semillas × 10 niveles × 2 modos) sin romper reglas |
| F5 Adaptación y retos | Hecho, sin validar con personas | Seis retos permanentes |
| F6 Android firmado | Preparado | Falta la clave, que es del usuario ([guía](ANDROID-RELEASE.md)) |
| F7 Audio y aspectos | Hecho | Nadie ha escuchado todavía la mezcla con altavoces reales |
| F8 Actualizador | Programado, sin publicar | Pruebas nativas correctas; falta la clave y probar el recorrido completo |

## Peticiones concretas

| Petición | Estado |
|---|---|
| Serpiente guardiana icónica | Hecha de nuevo; los bocetos a medias no se usan |
| Iconos pixel propios, sin emojis | 84 iconos del juego y 4 de gestos |
| PC y Android con el mismo núcleo | Probado en navegador y en emulador (Android 17) |
| Pasar la partida entre PC y Android | Copiar y pegar un texto en Ajustes; sin cuentas ni servidor |
| Iconos de la app con la serpiente nueva | **Pendiente de permiso**: `npm run android:iconos` los regenera |
| Borrar `app-debug.apk` del repositorio | **Pendiente de permiso**: es de una versión antigua |

## Descartado a propósito

Ruletas, eventos por fecha, meteorología como mecánica, Root/Shizuku, JavaScript remoto,
cuentas, telemetría, anuncios y pagos. Modo infinito, tercer bioma y ejecutable de PC
quedan para más adelante.

## Sin probar

- Teléfonos reales: rendimiento, batería, vibración y sonido.
- Los flujos de GitHub Actions con estos cambios (no se ha hecho push).
- Personas jugando.

## Deuda conocida

- `npm audit` deja un aviso alto en `tar`, que solo usa Capacitor CLI al compilar; no
  viaja en el juego.
- `engine.js` sigue siendo un archivo grande; ya tiene pruebas para dividirlo sin miedo.
- El repositorio no tiene licencia.
