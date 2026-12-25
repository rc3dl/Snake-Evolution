# Primera versión firmada para Android

Nada de esto está hecho todavía: hasta ahora solo existen APK de depuración. Todo está
preparado para que lo hagas tú, porque la clave de firma es tuya.

> **La clave es irreemplazable.** Si la pierdes, nadie podrá actualizar el juego: habrá
> que desinstalarlo y se perderá el progreso. Guarda dos copias en sitios distintos
> (por ejemplo, un gestor de contraseñas y un USB). Nunca la subas al repositorio.

## 1. Crear la clave (una sola vez)

Con Java 21 instalado, en una carpeta **fuera** del repositorio:

```powershell
keytool -genkeypair -v -keystore snake.jks -alias snake -keyalg RSA -keysize 4096 -validity 10000
```

## 2. Compilar firmado en tu PC

Crea `keystore.properties` en la raíz del proyecto (git lo ignora):

```properties
storeFile=C:/ruta/segura/snake.jks
storePassword=…
keyAlias=snake
keyPassword=…
```

```powershell
npm run android:sync
```

```powershell
cd android; .\gradlew.bat assembleRelease
```

El APK queda en `android/app/build/outputs/apk/release/`. Sin `keystore.properties` se
compila igual, pero sin firmar, y no se puede instalar.

## 3. O en GitHub Actions

Guarda cuatro secretos (`SNAKE_KEYSTORE_BASE64`, `SNAKE_KEYSTORE_PASSWORD`,
`SNAKE_KEY_ALIAS`, `SNAKE_KEY_PASSWORD`) y ejecuta a mano **Preparar la versión de
producción**. Compila, firma, verifica la firma y calcula el SHA-256. No publica nada.

## 4. Versiones

Se cambia solo en `package.json`: `npm version 1.1.1 --no-git-tag-version`. El código de
Android sale de ahí (1.1.1 → 10101) y siempre debe crecer.

## 5. Antes de repartirlo

- [ ] Instalar la 1.1.0 firmada en **dos teléfonos reales** y jugar.
- [ ] Instalar encima una 1.1.1 firmada con la misma clave y ver que la partida sigue.
- [ ] Guardar la huella del certificado (`apksigner verify --print-certs`).

**Quien tenga un APK de depuración** no podrá actualizar al firmado: la firma es otra.
Debe instalar antes un APK de depuración 1.1.0 hecho con **su misma clave**, copiar la
partida en Ajustes, desinstalar, instalar el firmado y recuperarla. Si la clave de
aquel APK ya no existe, ese progreso no se puede rescatar así.

## Actualizador dentro de la app

No está hecho, a propósito. Necesita antes una clave definitiva, un sitio público para
los APK y decidir cómo se distribuye. El diseño (comprobar versión, tamaño, SHA-256 y
firma, y que el sistema pida confirmación) está en la sección J.5 de la
[auditoría](auditorias/2026-12-25-auditoria-integral.md). Sin Root ni Shizuku.
