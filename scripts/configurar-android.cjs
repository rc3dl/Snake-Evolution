// ============================================================================
// Configura el proyecto Android que genera `cap add android`.
// ----------------------------------------------------------------------------
// La carpeta android/ no se guarda en el repositorio (se crea de nuevo en cada
// compilación), así que todo lo que el juego necesita a nivel nativo se aplica
// aquí, después de `cap add android` / `cap sync android`:
//
//   1. MainActivity.java  (obligatorio)
//        - pantalla completa inmersiva (sin barras del sistema)
//        - usa también la zona de la muesca / cámara (sin franjas negras)
//        - pantalla encendida solo mientras se juega (la web lo pide con
//          window.PantallaAndroid.mantener, ver src/lib/movil.js)
//        - WebView sin rebote al final del scroll, sin menú de pulsación larga
//          y sin vibración del sistema (el juego usa pulsación larga para pausar)
//        - botón y gesto Atrás: primero pregunta al juego (window.snakeAtras) y
//          solo sale de la app desde la pantalla principal
//   2. AndroidManifest.xml: permiso de vibración (respuesta táctil del juego)
//   3. Recursos: icono clásico, redondo y adaptable, y pantalla de arranque
//      lisa (de recursos-android/, generados con herramientas/generar_iconos_android.py)
//   4. Estilos: fondo oscuro en el arranque (sin parpadeo blanco)
//   5. Actualizador (obligatorio): copia recursos-android/kotlin, activa Kotlin en
//      Gradle, registra el plugin y añade el permiso para instalar actualizaciones.
//   6. build.gradle (obligatorio): versión tomada de package.json y firma de
//      la versión release, si hay clave. La clave NUNCA va en el repositorio.
//
// Es idempotente: se puede ejecutar varias veces. Los pasos 2 a 4 avisan si algo
// no tiene la forma esperada, pero no detienen la compilación.
// Uso: node scripts/configurar-android.cjs   (desde la raíz del proyecto)
// ============================================================================
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = process.cwd();
const ANDROID = path.join(RAIZ, 'android');
const PAQUETE = JSON.parse(fs.readFileSync(path.join(RAIZ, 'capacitor.config.json'), 'utf8')).appId;
const COLOR_FONDO = '#0b1113';
const MARCA_INICIO = '    // <snake-evolution-config>';
const MARCA_FIN = '    // </snake-evolution-config>';

function aviso(texto) {
  console.warn('AVISO: ' + texto);
}

function buscarArchivos(carpeta, nombre, resultado = []) {
  if (!fs.existsSync(carpeta)) return resultado;
  for (const entrada of fs.readdirSync(carpeta, { withFileTypes: true })) {
    const completa = path.join(carpeta, entrada.name);
    if (entrada.isDirectory()) buscarArchivos(completa, nombre, resultado);
    else if (entrada.name === nombre) resultado.push(completa);
  }
  return resultado;
}

// ---- 1. MainActivity ---------------------------------------------------------
const IMPORTS = [
  'import android.os.Build;',
  'import android.view.View;',
  'import android.view.WindowInsets;',
  'import android.view.WindowInsetsController;',
  'import android.view.WindowManager;',
];

const BLOQUE_JAVA = `${MARCA_INICIO}
    private void enableImmersiveMode() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            WindowInsetsController controller = getWindow().getInsetsController();
            if (controller != null) {
                controller.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                controller.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_FULLSCREEN
            );
        }
    }

    // Lo llama la web al empezar y al dejar de jugar.
    public class PantallaAndroid {
        @android.webkit.JavascriptInterface
        public void mantener(final boolean encendida) {
            runOnUiThread(() -> {
                if (encendida) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }
    }

    // Uso de la zona de la muesca en horizontal y vertical.
    private void configurarVentana() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams atributos = getWindow().getAttributes();
            atributos.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R
                ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
                : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(atributos);
        }
    }

    private void configurarAtras() {
        getOnBackPressedDispatcher().addCallback(this, new androidx.activity.OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (getBridge() == null || getBridge().getWebView() == null) {
                    moveTaskToBack(true);
                    return;
                }
                getBridge().getWebView().evaluateJavascript(
                    "Boolean(window.snakeAtras && window.snakeAtras())",
                    atendido -> { if (!"true".equals(atendido)) moveTaskToBack(true); }
                );
            }
        });
    }

    // El juego usa la pulsación larga para pausar: el WebView no debe mostrar
    // su menú contextual, vibrar por su cuenta ni rebotar al final del scroll.
    private void configurarWebView() {
        try {
            android.webkit.WebView vista = getBridge().getWebView();
            vista.setOverScrollMode(View.OVER_SCROLL_NEVER);
            vista.setLongClickable(false);
            vista.setHapticFeedbackEnabled(false);
            vista.setOnLongClickListener(v -> true);
            vista.addJavascriptInterface(new PantallaAndroid(), "PantallaAndroid");
        } catch (Exception e) {
            // Sin puente todavía: no es grave.
        }
    }

    @Override
    public void onCreate(android.os.Bundle savedInstanceState) {
        registerPlugin(com.snakeevolution.game.actualizar.ActualizadorPlugin.class);
        super.onCreate(savedInstanceState);
        configurarVentana();
        enableImmersiveMode();
        configurarWebView();
        configurarAtras();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) enableImmersiveMode();
    }
${MARCA_FIN}
`;

function configurarMainActivity() {
  const archivos = buscarArchivos(path.join(ANDROID, 'app', 'src', 'main', 'java'), 'MainActivity.java');
  if (!archivos.length) {
    console.error('No se encontró MainActivity.java. Ejecuta primero: npx cap add android');
    process.exit(1);
  }
  const archivo = archivos[0];
  let fuente = fs.readFileSync(archivo, 'utf8');

  // 1) Quita el bloque de una ejecución anterior (y el método suelto de la versión antigua del script).
  if (fuente.includes('\n' + BLOQUE_JAVA)) {
    fuente = fuente.replace('\n' + BLOQUE_JAVA, ''); // inverso exacto de la inserción
  } else {
    const ini = fuente.indexOf(MARCA_INICIO);
    const fin = fuente.indexOf(MARCA_FIN);
    if (ini >= 0 && fin > ini) fuente = fuente.slice(0, ini) + fuente.slice(fin + MARCA_FIN.length).replace(/^\n/, '');
  }

  // 2) Importaciones que falten, justo después de la línea `package`.
  for (const linea of IMPORTS) {
    if (fuente.includes(linea)) continue;
    const finPaquete = fuente.indexOf(';');
    fuente = fuente.slice(0, finPaquete + 1) + '\n\n' + linea + fuente.slice(finPaquete + 1);
  }

  // 3) Inserta el bloque tras la declaración de la clase.
  const declaracion = /public class MainActivity extends BridgeActivity\s*\{/;
  const coincidencia = declaracion.exec(fuente);
  if (!coincidencia) {
    console.error('MainActivity.java no tiene la estructura esperada; no se modificó.');
    process.exit(1);
  }
  const punto = coincidencia.index + coincidencia[0].length;
  fuente = fuente.slice(0, punto) + '\n' + BLOQUE_JAVA + fuente.slice(punto);
  fs.writeFileSync(archivo, fuente, 'utf8');
  console.log('MainActivity configurada: ' + path.relative(RAIZ, archivo));
}

// ---- 2. Manifiesto -----------------------------------------------------------------
function configurarManifiesto() {
  const archivo = path.join(ANDROID, 'app', 'src', 'main', 'AndroidManifest.xml');
  if (!fs.existsSync(archivo)) return aviso('no se encontró AndroidManifest.xml');
  let xml = fs.readFileSync(archivo, 'utf8');
  if (!xml.includes('android.permission.VIBRATE')) {
    if (!xml.includes('<application')) return aviso('el manifiesto no tiene <application>; no se añadió el permiso de vibración');
    xml = xml.replace('<application', '<uses-permission android:name="android.permission.VIBRATE" />\n\n    <application');
    fs.writeFileSync(archivo, xml, 'utf8');
  }
  console.log('Manifiesto: permiso de vibración presente.');
}

// ---- 3. Recursos (iconos y arranque) -------------------------------------------------
function copiarRecursos() {
  const origen = path.join(RAIZ, 'recursos-android', 'res');
  const destino = path.join(ANDROID, 'app', 'src', 'main', 'res');
  if (!fs.existsSync(origen)) return aviso('no existe recursos-android/res; se dejan los iconos por defecto');
  if (!fs.existsSync(destino)) return aviso('no existe android/app/src/main/res');

  // Un splash.png más específico (drawable-land-xhdpi…) ganaría al nuestro: se sustituyen todos.
  const splashNuevo = path.join(origen, 'drawable', 'splash.png');
  for (const existente of buscarArchivos(destino, 'splash.png')) fs.copyFileSync(splashNuevo, existente);

  fs.cpSync(origen, destino, { recursive: true, force: true });
  console.log('Iconos y pantalla de arranque copiados.');
}

// ---- 4. Estilos --------------------------------------------------------------------------
function configurarEstilos() {
  const archivo = path.join(ANDROID, 'app', 'src', 'main', 'res', 'values', 'styles.xml');
  if (!fs.existsSync(archivo)) return aviso('no se encontró values/styles.xml');
  let xml = fs.readFileSync(archivo, 'utf8');
  const original = xml;

  const anadir = (nombreEstilo, item) => {
    const patron = new RegExp(`(<style name="${nombreEstilo.replace('.', '\\.')}"[^>]*>)`);
    if (!patron.test(xml)) return aviso(`styles.xml no tiene el estilo ${nombreEstilo}`);
    const clave = item.match(/name="([^"]+)"/)[1];
    const bloque = xml.slice(xml.search(patron));
    const finEstilo = bloque.indexOf('</style>');
    if (bloque.slice(0, finEstilo).includes(`name="${clave}"`)) return;
    xml = xml.replace(patron, `$1\n        ${item}`);
  };
  anadir('AppTheme.NoActionBarLaunch', `<item name="windowSplashScreenBackground">${COLOR_FONDO}</item>`);
  anadir('AppTheme.NoActionBar', `<item name="android:windowBackground">${COLOR_FONDO}</item>`);

  if (xml !== original) fs.writeFileSync(archivo, xml, 'utf8');
  console.log('Estilos: fondo oscuro de arranque aplicado.');
}

// ---- 5. Actualizador -----------------------------------------------------------------------
const KOTLIN = '2.3.0';
const GRADLE_KOTLIN = `// <snake-evolution-kotlin>
apply plugin: 'org.jetbrains.kotlin.android'
kotlin {
    compilerOptions { jvmTarget = org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_21 }
}
dependencies {
    testImplementation 'org.json:json:20250517' // el de Android no funciona en las pruebas de PC
}
// </snake-evolution-kotlin>
`;

function abortar(texto) {
  console.error(texto);
  process.exit(1);
}

function configurarActualizador() {
  const paquete = ['java', 'com', 'snakeevolution', 'game', 'actualizar'];
  const copias = [
    ['kotlin/actualizar', path.join(ANDROID, 'app', 'src', 'main', ...paquete)],
    ['kotlin-pruebas', path.join(ANDROID, 'app', 'src', 'test', ...paquete)],
  ];
  for (const [origen, destino] of copias) {
    fs.rmSync(destino, { recursive: true, force: true }); // sin restos de versiones anteriores
    fs.cpSync(path.join(RAIZ, 'recursos-android', origen), destino, { recursive: true });
  }

  // Plugin de Kotlin en el Gradle raíz.
  const raiz = path.join(ANDROID, 'build.gradle');
  let gradle = fs.readFileSync(raiz, 'utf8').replace(/\n.*org\.jetbrains\.kotlin:kotlin-gradle-plugin.*/g, '');
  const ancla = /(\n\s*classpath 'com\.android\.tools\.build:gradle:[^']+')/;
  if (!ancla.test(gradle)) abortar('android/build.gradle no tiene la estructura esperada; no se pudo activar Kotlin.');
  gradle = gradle.replace(ancla, `$1\n        classpath 'org.jetbrains.kotlin:kotlin-gradle-plugin:${KOTLIN}'`);
  fs.writeFileSync(raiz, gradle, 'utf8');

  // Permiso y receptor de la respuesta del instalador.
  const manifiesto = path.join(ANDROID, 'app', 'src', 'main', 'AndroidManifest.xml');
  let xml = fs.readFileSync(manifiesto, 'utf8');
  if (!xml.includes('<application') || !xml.includes('</application>')) abortar('AndroidManifest.xml no tiene <application>.');
  if (!xml.includes('REQUEST_INSTALL_PACKAGES')) {
    xml = xml.replace('<application', '<uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />\n\n    <application');
  }
  if (!xml.includes('ResultadoReceiver')) {
    xml = xml.replace('</application>', '    <receiver android:name=".actualizar.ResultadoReceiver" android:exported="false" />\n    </application>');
  }
  fs.writeFileSync(manifiesto, xml, 'utf8');

  // Solo en depuración: permite un canal de pruebas en el propio equipo (http://127.0.0.1).
  const depuracion = path.join(ANDROID, 'app', 'src', 'debug');
  fs.mkdirSync(depuracion, { recursive: true });
  fs.writeFileSync(
    path.join(depuracion, 'AndroidManifest.xml'),
    '<?xml version="1.0" encoding="utf-8"?>\n<manifest xmlns:android="http://schemas.android.com/apk/res/android">\n    <application android:usesCleartextTraffic="true" />\n</manifest>\n',
    'utf8',
  );
  console.log('Actualizador instalado.');
}

// ---- 6. Versión y firma ----------------------------------------------------------------------
// versionCode = mayor × 10000 + menor × 100 + parche (1.2.3 → 10203). Siempre
// crece con la versión, que es lo que Android exige para poder actualizar.
function leerVersion() {
  const { version } = JSON.parse(fs.readFileSync(path.join(RAIZ, 'package.json'), 'utf8'));
  const partes = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  if (!partes) throw new Error(`La versión «${version}» de package.json debe tener la forma 1.2.3`);
  const [mayor, menor, parche] = partes.slice(1).map(Number);
  if (menor > 99 || parche > 99) throw new Error('Los dos últimos números de la versión no pueden pasar de 99');
  return { version, codigo: mayor * 10000 + menor * 100 + parche };
}

// Los datos de la clave se leen al compilar: de variables de entorno (CI) o de
// keystore.properties en la raíz (ignorado por git). Sin ellos, la versión
// release se compila sin firmar.
const FIRMA = `// <snake-evolution-firma>
def snakeFirma = new Properties()
def snakeArchivoFirma = rootProject.file('../keystore.properties')
if (snakeArchivoFirma.exists()) snakeArchivoFirma.withInputStream { snakeFirma.load(it) }
def snakeDato = { clave, entorno -> System.getenv(entorno) ?: snakeFirma.getProperty(clave) }
def snakeAlmacen = snakeDato('storeFile', 'SNAKE_KEYSTORE')
if (snakeAlmacen) {
    android.signingConfigs {
        snake {
            storeFile file(snakeAlmacen)
            storePassword snakeDato('storePassword', 'SNAKE_KEYSTORE_PASSWORD')
            keyAlias snakeDato('keyAlias', 'SNAKE_KEY_ALIAS')
            keyPassword snakeDato('keyPassword', 'SNAKE_KEY_PASSWORD')
        }
    }
    android.buildTypes.release.signingConfig android.signingConfigs.snake
}
// </snake-evolution-firma>
`;

function configurarGradle() {
  const archivo = path.join(ANDROID, 'app', 'build.gradle');
  const { version, codigo } = leerVersion();
  let gradle = fs.readFileSync(archivo, 'utf8');
  if (!/versionCode \d+/.test(gradle) || !/versionName "[^"]*"/.test(gradle) || !/applicationId "[^"]*"/.test(gradle)) {
    console.error('app/build.gradle no tiene la estructura esperada; no se pudieron poner el identificador y la versión.');
    process.exit(1);
  }
  gradle = gradle
    // El identificador manda sobre cualquier cambio hecho a mano: con otro, sería otra app.
    .replace(/applicationId "[^"]*"/, `applicationId "${PAQUETE}"`)
    .replace(/versionCode \d+/, `versionCode ${codigo}`)
    .replace(/versionName "[^"]*"/, `versionName "${version}"`)
    .replace(/\n*\/\/ <snake-evolution-kotlin>[\s\S]*?\/\/ <\/snake-evolution-kotlin>\n/, '')
    .replace(/\n*\/\/ <snake-evolution-firma>[\s\S]*?\/\/ <\/snake-evolution-firma>\n/, '');
  fs.writeFileSync(archivo, `${gradle.trimEnd()}\n\n${GRADLE_KOTLIN}\n${FIRMA}`, 'utf8');
  console.log(`Versión ${version} (código ${codigo}).`);
}

if (!fs.existsSync(ANDROID)) {
  console.error('No existe la carpeta android. Ejecuta primero: npm run android:init');
  process.exit(1);
}
configurarMainActivity();
configurarManifiesto();
copiarRecursos();
configurarEstilos();
configurarActualizador();
configurarGradle();
