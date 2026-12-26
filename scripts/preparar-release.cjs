// ============================================================================
// Prepara los archivos de una versión para GitHub Releases a partir del APK
// YA FIRMADO (Android Studio o Gradle). No firma, no publica y no lee la clave.
// ----------------------------------------------------------------------------
//   npm run release:preparar -- [ruta del apk] [--registrar-firma] [--obligatoria]
//
// Comprueba paquete, versión, firma y que el APK lleva la web recién compilada.
// Deja en salida-release/ el APK, release-manifest.json (lo que lee el
// actualizador) y SHA256SUMS.txt. La primera vez, --registrar-firma anota la
// huella PÚBLICA del certificado; desde entonces se rechaza cualquier otra.
// ============================================================================
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');

const RAIZ = path.join(__dirname, '..');
const REPO = 'https://github.com/rc3dl/Snake-Evolution';
const PAQUETE = 'com.snakeevolution.game';
const HUELLA = path.join(RAIZ, 'recursos-android', 'firma-oficial.txt');

const codigoDe = (version) => {
  const [a, b, c] = version.split('.').map(Number);
  return a * 10000 + b * 100 + c;
};

/** Lee la salida de `aapt dump badging`. */
function leerDatosApk(texto) {
  const uno = (patron) => (patron.exec(texto) || [])[1];
  return {
    paquete: uno(/package: name='([^']+)'/),
    codigo: Number(uno(/versionCode='(\d+)'/)),
    version: uno(/versionName='([^']+)'/),
    minSdk: Number(uno(/^(?:minSdkVersion|sdkVersion):'(\d+)'/m)),
    depuracion: texto.includes('application-debuggable'),
  };
}

/** Lee la salida de `apksigner verify --print-certs`. */
function leerFirma(texto) {
  return {
    huellas: [...new Set([...texto.matchAll(/certificate SHA-256 digest: ([0-9a-f]{64})/g)].map((m) => m[1]))],
    depuracion: /CN=Android Debug/.test(texto),
  };
}

/** Lista de motivos por los que ese APK no se puede publicar. */
function problemas({ datos, firma, version, registrada }) {
  const p = [];
  if (datos.paquete !== PAQUETE) p.push(`el paquete es ${datos.paquete}, no ${PAQUETE}`);
  if (datos.version !== version) p.push(`el APK es la ${datos.version} y package.json dice ${version}`);
  if (datos.codigo !== codigoDe(version)) p.push(`versionCode ${datos.codigo}; debería ser ${codigoDe(version)}`);
  if (datos.depuracion) p.push('es un APK de depuración');
  if (firma.depuracion) p.push('está firmado con la clave de depuración');
  if (firma.huellas.length !== 1) p.push(`tiene ${firma.huellas.length} firmas; debe tener una`);
  else if (!registrada) p.push('no hay firma oficial anotada: usa --registrar-firma si es la primera versión');
  else if (firma.huellas[0] !== registrada) p.push('está firmado con otra clave que la oficial');
  return p;
}

function crearManifiesto({ datos, firma, bytes, sha256, notas, obligatoria, fecha }) {
  const apk = `Snake-Evolution-v${datos.version}.apk`;
  return {
    applicationId: datos.paquete,
    versionName: datos.version,
    versionCode: datos.codigo,
    minSdk: datos.minSdk,
    apk,
    url: `${REPO}/releases/download/v${datos.version}/${apk}`,
    size: bytes,
    sha256,
    certSha256: firma.huellas[0],
    date: fecha,
    mandatory: Boolean(obligatoria),
    // En el juego solo se lee la lista de novedades, no las secciones de detalle.
    notes: notas.split(/^## /m)[0].trim().replace(/^- /gm, '• '),
  };
}

function herramienta(nombre) {
  const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || path.join(process.env.LOCALAPPDATA || '', 'Android', 'Sdk');
  const carpeta = path.join(sdk, 'build-tools');
  const ultima = fs.readdirSync(carpeta).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).at(-1);
  return path.join(carpeta, ultima, nombre);
}

function principal() {
  const args = process.argv.slice(2);
  const salir = (texto) => { console.error(texto); process.exit(1); };
  const { version } = JSON.parse(fs.readFileSync(path.join(RAIZ, 'package.json'), 'utf8'));
  const candidatos = [
    args.find((a) => !a.startsWith('--')),
    path.join(RAIZ, 'android/app/release/app-release.apk'), // Android Studio
    path.join(RAIZ, 'android/app/build/outputs/apk/release/app-release.apk'), // Gradle
  ].filter((r) => r && fs.existsSync(r));
  if (!candidatos.length) salir('No encuentro el APK firmado. Pasos en docs/ANDROID-RELEASE.md');
  const apk = args.some((a) => !a.startsWith('--'))
    ? candidatos[0]
    : candidatos.sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0];

  const aapt = herramienta(process.platform === 'win32' ? 'aapt.exe' : 'aapt');
  const jar = path.join(path.dirname(aapt), 'lib', 'apksigner.jar');
  const java = process.env.JAVA_HOME ? path.join(process.env.JAVA_HOME, 'bin', 'java') : 'java';
  const ejecutar = (orden, ...resto) => execFileSync(orden, resto, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

  const datos = leerDatosApk(ejecutar(aapt, 'dump', 'badging', apk));
  let firma;
  try {
    firma = leerFirma(ejecutar(java, '-jar', jar, 'verify', '--print-certs', apk));
  } catch (e) {
    if (e.code === 'ENOENT') salir('No encuentro Java. Define JAVA_HOME con la carpeta de un JDK 21.');
    salir('El APK no está firmado o la firma no es válida.');
  }
  let registrada = fs.existsSync(HUELLA) ? fs.readFileSync(HUELLA, 'utf8').trim() : null;
  const anotar = !registrada && args.includes('--registrar-firma');
  if (anotar) registrada = firma.huellas[0];

  const lista = problemas({ datos, firma, version, registrada });
  const dentro = new Set(ejecutar(aapt, 'list', apk).split(/\r?\n/));
  const web = path.join(RAIZ, 'dist', 'assets');
  if (!fs.existsSync(web) || fs.readdirSync(web).some((f) => !dentro.has(`assets/public/assets/${f}`))) {
    lista.push('no lleva la web compilada en dist/: ejecuta npm run android:sync y vuelve a firmar');
  }
  if (execFileSync('git', ['status', '--porcelain'], { cwd: RAIZ, encoding: 'utf8' }).trim()) {
    lista.push('hay cambios sin confirmar en git: el APK no correspondería a ningún commit');
  }
  const notas = path.join(RAIZ, 'docs', 'versiones', `${version}.md`);
  if (!fs.existsSync(notas)) lista.push(`faltan las novedades en docs/versiones/${version}.md`);
  if (lista.length) salir(`No se puede publicar ${path.relative(RAIZ, apk)}:\n- ${lista.join('\n- ')}`);

  const contenido = fs.readFileSync(apk);
  const sha256 = crypto.createHash('sha256').update(contenido).digest('hex');
  const manifiesto = crearManifiesto({
    datos, firma, sha256,
    bytes: contenido.length,
    notas: fs.readFileSync(notas, 'utf8').replace(/\r\n/g, '\n'),
    obligatoria: args.includes('--obligatoria'),
    fecha: new Date().toISOString().slice(0, 10),
  });
  const salida = path.join(RAIZ, 'salida-release');
  fs.rmSync(salida, { recursive: true, force: true });
  fs.mkdirSync(salida);
  fs.writeFileSync(path.join(salida, manifiesto.apk), contenido);
  fs.writeFileSync(path.join(salida, 'release-manifest.json'), `${JSON.stringify(manifiesto, null, 2)}\n`);
  fs.writeFileSync(path.join(salida, 'SHA256SUMS.txt'), `${sha256}  ${manifiesto.apk}\n`);
  if (anotar) fs.writeFileSync(HUELLA, `${registrada}\n`);

  console.log(`Listo en salida-release/: ${manifiesto.apk}\nSHA-256 del APK:         ${sha256}\nSHA-256 del certificado: ${firma.huellas[0]}`);
  if (anotar) console.log('Firma anotada en recursos-android/firma-oficial.txt: confírmala en git antes de publicar.');
}

module.exports = { codigoDe, leerDatosApk, leerFirma, problemas, crearManifiesto };
if (require.main === module) principal();
