// Actualizador: lo que ve el jugador y los controles antes de publicar.
// Las comprobaciones del APK se prueban en Kotlin (recursos-android/kotlin-pruebas).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { cargar, raiz } from './util/cargar.mjs';

const { describirEstado, hayQueAvisar, megas } = await cargar("export * from './src/lib/actualizaciones.js';");
const { codigoDe, leerDatosApk, leerFirma, problemas, crearManifiesto } =
  createRequire(import.meta.url)('../scripts/preparar-release.cjs');

const kotlin = readFileSync(`${raiz}/recursos-android/kotlin/actualizar/Comprobar.kt`, 'utf8');
const nueva = { version: '1.1.1', tamano: 5 * 1048576, novedades: '', obligatoria: false };
const FIRMA = 'a'.repeat(64);

test('cada motivo de fallo nativo tiene su explicación', () => {
  const motivos = /enum class Motivo \{([^}]+)\}/.exec(kotlin)[1].split(',').map((m) => m.trim());
  const textos = motivos.map((motivo) => describirEstado({ fase: 'FALLO', motivo, nueva }).texto);
  assert.equal(motivos.length, 12);
  assert.equal(new Set(textos).size, motivos.length);
});

test('cada fase ofrece la acción que toca', () => {
  const accion = (fase, mas = {}) => describirEstado({ fase, nueva, leido: 0, ...mas }).accion;
  assert.equal(accion('REPOSO'), 'buscar');
  assert.equal(accion('DISPONIBLE'), 'descargar');
  assert.equal(accion('DESCARGANDO'), 'cancelar');
  assert.equal(accion('COMPROBANDO'), null);
  assert.equal(accion('LISTA'), 'instalar');
  assert.equal(accion('INSTALANDO'), 'instalar');
  assert.equal(accion('FALLO', { motivo: 'RED' }), 'descargar');
  assert.equal(accion('FALLO', { motivo: 'RED', nueva: undefined }), 'buscar');
  assert.equal(accion('FALLO', { motivo: 'ANDROID' }), null);
  assert.ok(describirEstado({ fase: 'FALLO', motivo: 'OTRA_FIRMA', nueva }).descargas);
  assert.match(describirEstado({ fase: 'DISPONIBLE', nueva, leido: 1048576 }).texto, /1,0 MB de 5,0 MB/);
  assert.equal(megas(0), '0,0 MB');
});

test('avisa una vez por versión, salvo si es importante', () => {
  assert.equal(hayQueAvisar(null, null), false);
  assert.equal(hayQueAvisar({ fase: 'AL_DIA' }, null), false);
  assert.equal(hayQueAvisar({ fase: 'DISPONIBLE', nueva }, null), true);
  assert.equal(hayQueAvisar({ fase: 'DISPONIBLE', nueva }, '1.1.1'), false);
  assert.equal(hayQueAvisar({ fase: 'DISPONIBLE', nueva }, '1.1.0'), true);
  assert.equal(hayQueAvisar({ fase: 'LISTA', nueva: { ...nueva, obligatoria: true } }, '1.1.1'), true);
  assert.equal(hayQueAvisar({ fase: 'FALLO', motivo: 'OTRA_FIRMA', nueva }, null), false);
});

const datos = leerDatosApk(
  "package: name='com.snakeevolution.game' versionCode='10101' versionName='1.1.1' platformBuildVersionName='16'\nsdkVersion:'24'\ntargetSdkVersion:'36'\n",
);
const firma = leerFirma(`Signer #1 certificate DN: CN=Snake\nSigner #1 certificate SHA-256 digest: ${FIRMA}\n`);
const bien = { datos, firma, version: '1.1.1', registrada: FIRMA };

test('solo se prepara el APK oficial', () => {
  assert.equal(codigoDe('1.1.1'), 10101);
  assert.deepEqual(problemas(bien), []);
  const falla = (cambio) => problemas({ ...bien, ...cambio }).length;
  assert.equal(falla({ version: '1.1.2' }), 2);
  assert.equal(falla({ registrada: null }), 1);
  assert.equal(falla({ registrada: 'b'.repeat(64) }), 1);
  assert.equal(falla({ datos: { ...datos, paquete: 'com.fiao.panama' } }), 1);
  assert.equal(falla({ datos: { ...datos, depuracion: true } }), 1);
  assert.equal(falla({ firma: leerFirma(`DN: CN=Android Debug\ncertificate SHA-256 digest: ${FIRMA}`) }), 1);
  assert.equal(falla({ firma: { huellas: [], depuracion: false } }), 1);
});

test('el manifiesto tiene todo lo que exige la app', () => {
  const m = crearManifiesto({ datos, firma, bytes: 9, sha256: 'b'.repeat(64), notas: '- Uno\n- Dos\n\n## Detalle\nno', fecha: '2026-12-25' });
  assert.equal(m.notes, '• Uno\n• Dos');
  assert.equal(m.mandatory, false);
  assert.equal(m.url, 'https://github.com/rc3dl/Snake-Evolution/releases/download/v1.1.1/Snake-Evolution-v1.1.1.apk');
  for (const [, campo] of kotlin.matchAll(/j\.get\w+\("(\w+)"\)/g)) assert.ok(campo in m, campo);
});
