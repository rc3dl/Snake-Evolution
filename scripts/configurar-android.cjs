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
//        - pantalla siempre encendida mientras se juega
//        - WebView sin rebote al final del scroll, sin menú de pulsación larga
//          y sin vibración del sistema (el juego usa pulsación larga para pausar)
//   2. AndroidManifest.xml: permiso de vibración (respuesta táctil del juego)
//   3. Recursos: icono clásico, redondo y adaptable, y pantalla de arranque
//      lisa (de recursos-android/, generados con herramientas/generar_iconos_android.py)
//   4. Estilos: fondo oscuro en el arranque (sin parpadeo blanco)
//
// Es idempotente: se puede ejecutar varias veces. Los pasos 2-4 avisan si algo
// no tiene la forma esperada, pero no detienen la compilación.
// Uso: node scripts/configurar-android.cjs   (desde la raíz del proyecto)
// ============================================================================
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = process.cwd();
const ANDROID = path.join(RAIZ, 'android');
const COLOR_FONDO = '#07050f';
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

    // Pantalla encendida y uso de la zona de la muesca en horizontal y vertical.
    private void configurarVentana() {
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams atributos = getWindow().getAttributes();
            atributos.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= Build.VERSION_CODES.R
                ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
                : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(atributos);
        }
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
        } catch (Exception e) {
            // Sin puente todavía: no es grave.
        }
    }

    @Override
    public void onCreate(android.os.Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        configurarVentana();
        enableImmersiveMode();
        configurarWebView();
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

if (!fs.existsSync(ANDROID)) {
  console.error('No existe la carpeta android. Ejecuta primero: npm run android:init');
  process.exit(1);
}
configurarMainActivity();
configurarManifiesto();
copiarRecursos();
configurarEstilos();
