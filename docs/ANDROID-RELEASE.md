# Versiones firmadas para Android

Última versión publicada: [1.2.1](https://github.com/rc3dl/Snake-Evolution/releases/tag/v1.2.1),
del 26-12-2026. La primera firmada fue la 1.1.0. Huella pública del certificado (SHA-256):
`35d3c35d99cfd0c14c623e62deec9f12c8223c9a091ea5adad5f3c5f1f9bc259`

> **La clave es irreemplazable.** Si la pierdes, nadie podrá actualizar el juego. Guarda
> dos copias cifradas en sitios distintos y las contraseñas en un gestor. Nunca la subas
> al repositorio ni la escribas en un chat.

## 1. Crear la clave y firmar con Android Studio

1. `npm run android:sync` y después `npm run android:open`.
2. **Build → Generate Signed Bundle / APK → APK → Next → Create new**.
3. Guarda el `.jks` **fuera** del repositorio, con 25 años o más de validez.
4. Elige `release` y termina. El APK queda en `android/app/release/`.

En las siguientes versiones basta con compilar (`npm run android:sync` y, dentro de `android/`,
`.\gradlew assembleRelease`) y abrir `scripts/Firmar.cmd` con doble clic: pide el archivo de la
clave y la contraseña, firma y comprueba que es la clave oficial. La contraseña va directa a
`apksigner`; no se guarda en ningún sitio.

## 2. Preparar los archivos

Con todo confirmado en git (y `JAVA_HOME` en un JDK 21: el Java 25 de Android Studio no
sirve para compilar con Gradle 8):

```powershell
npm run release:preparar -- --registrar-firma
```

`--registrar-firma` solo se usa la primera vez: anota la huella pública en
`recursos-android/firma-oficial.txt`, que hay que confirmar en git. Después se rechaza
cualquier APK firmado con otra clave. El resultado (APK, `release-manifest.json` y
`SHA256SUMS.txt`) queda en `salida-release/`.

## 3. Publicar

Instala antes el APK y juega. Los tres archivos van en una Release de GitHub con la
etiqueta `vX.Y.Z`, que no sea borrador ni versión preliminar.

Si algo sale mal, edita la Release y márcala como preliminar: los juegos dejan de verla.
Corrige y publica un número de versión mayor. No sustituyas un APK ya publicado.

**Pruebas:** para ensayar sin avisar a los jugadores, publica con la etiqueta `vX.Y.Z-beta.N`
marcada como preliminar. El actualizador solo mira la última versión estable.

**GitHub Actions** solo compila la copia de depuración. La firma se hace en tu ordenador
para que la clave no salga de él.

## Versiones

Cambia solo `package.json` y escribe las novedades en `docs/versiones/X.Y.Z.md`. El código
de Android sale de ahí (1.1.1 → 10101) y siempre debe crecer.

La lista de novedades sale en el juego: en la 1.2.0, solo en Ajustes, al final; desde la 1.2.1,
también en el aviso del campamento. Que sea corta: unas siete líneas de 45 letras se leen sin deslizar.

## Cómo se actualiza el juego

La app lee `releases/latest/download/release-manifest.json` como mucho cada seis horas, o
al pulsar «Buscar actualizaciones» en Ajustes. Descarga el APK, comprueba tamaño, SHA-256,
paquete, versión y firma, y pide a Android que lo instale. Siempre confirma el jugador.
No envía datos y sin conexión el juego funciona igual.

## Si ya tenías una copia de pruebas

| Origen | Firma (SHA-256) | ¿Se actualiza a la oficial? |
|---|---|---|
| `app-debug.apk` que estuvo en el repositorio (1.0, código 1) | `33ddb43d…`, depuración de este PC | No |
| APK de depuración compilado en este PC | `33ddb43d…` | No |
| APK de GitHub Actions | No existe ninguno: la única ejecución falló | — |

Para no perder la partida: instala encima un APK de depuración 1.1.0 compilado en este
mismo PC, usa Ajustes → Copiar mi partida, guárdala en una nota, desinstala, instala la
versión oficial y recupérala.
