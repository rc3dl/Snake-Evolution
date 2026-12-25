package com.snakeevolution.game.actualizar

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.PackageInfo
import android.content.pm.PackageInstaller
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.content.IntentCompat
import androidx.core.content.pm.PackageInfoCompat
import java.io.File
import java.io.FileOutputStream
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicBoolean
import java.util.concurrent.atomic.AtomicInteger

enum class Fase { REPOSO, BUSCANDO, AL_DIA, DISPONIBLE, DESCARGANDO, COMPROBANDO, LISTA, INSTALANDO, FALLO }

data class Estado(
    val fase: Fase = Fase.REPOSO,
    val anuncio: Anuncio? = null,
    val leido: Long = 0,
    val motivo: Motivo? = null,
)

/**
 * Busca, descarga, comprueba e instala versiones nuevas. Vive con el proceso: cambiar de pantalla no
 * corta la descarga. Si Android cierra la app a medias, lo descargado se conserva y se sigue desde ahí.
 * Todo el trabajo va en un solo hilo, así que nunca hay dos tareas sobre el mismo archivo.
 * No envía ningún dato del jugador: solo lee archivos públicos de GitHub.
 */
object Actualizador {
    private const val CADA = 6 * 60 * 60 * 1000L
    private const val MANIFIESTO_MAXIMO = 64 * 1024
    private val hilo = Executors.newSingleThreadExecutor()
    private val pendientes = AtomicInteger(0)
    private val descargaPedida = AtomicBoolean(false)
    @Volatile private var parar = false
    @Volatile private var conexionActiva: HttpURLConnection? = null
    @Volatile var estado = Estado()
        private set
    @Volatile var alCambiar: ((Estado) -> Unit)? = null

    private fun poner(nuevo: Estado) {
        estado = nuevo
        alCambiar?.invoke(nuevo)
    }

    private fun fallo(motivo: Motivo) = poner(estado.copy(fase = Fase.FALLO, motivo = motivo))

    /** Las tareas van en fila: un toque mientras termina la anterior no se pierde. */
    private fun tarea(bloque: () -> Unit) {
        pendientes.incrementAndGet()
        hilo.execute {
            try {
                bloque()
            } catch (_: Exception) {
                fallo(Motivo.ARCHIVO)
            } finally {
                pendientes.decrementAndGet()
            }
        }
    }

    private fun carpeta(app: Context) = File(app.noBackupFilesDir, "actualizacion")
    private fun apk(app: Context, a: Anuncio) = File(carpeta(app), "snake-${a.codigo}.apk")
    private fun parcial(app: Context, a: Anuncio) = File(carpeta(app), "snake-${a.codigo}.parcial")
    private fun etiqueta(app: Context, a: Anuncio) = File(carpeta(app), "snake-${a.codigo}.etag")
    private fun memoria(app: Context) = app.getSharedPreferences("actualizador", Context.MODE_PRIVATE)
    private fun pruebas(app: Context) = app.applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE != 0

    /** En un APK de depuración, files/canal-pruebas.txt cambia el canal (ver docs/ANDROID-RELEASE.md). */
    private fun canal(app: Context): String {
        val archivo = File(app.filesDir, "canal-pruebas.txt")
        return if (pruebas(app) && archivo.exists()) archivo.readText().trim() else CANAL
    }

    // ---- Buscar -----------------------------------------------------------------
    /**
     * Al abrir la app (forzar = false) consulta como mucho cada seis horas y calla los errores: sin
     * conexión el juego sigue igual. Desde Ajustes (forzar = true) consulta siempre y dice qué pasó.
     */
    fun buscar(context: Context, forzar: Boolean) {
        val app = context.applicationContext
        if (pendientes.get() > 0) return // ya se está buscando, bajando o instalando
        if (estado.fase in setOf(Fase.DESCARGANDO, Fase.COMPROBANDO, Fase.LISTA, Fase.INSTALANDO) && !colgada()) return
        tarea {
            val datos = memoria(app)
            val ahora = System.currentTimeMillis()
            val desde = ahora - datos.getLong("consulta", 0)
            val guardado = datos.getString("manifiesto", null)
            // Un reloj atrasado daría un tiempo negativo: también toca consultar.
            if (!forzar && desde in 0 until CADA) {
                ofrecer(app, guardado)
                return@tarea
            }
            if (forzar) poner(Estado(Fase.BUSCANDO))
            val texto = try {
                leerCanal(app)
            } catch (_: IOException) {
                if (forzar) poner(Estado(Fase.FALLO, motivo = Motivo.RED)) else ofrecer(app, guardado)
                return@tarea
            }
            datos.edit().putLong("consulta", ahora).putString("manifiesto", texto).apply()
            if (texto != null && forzar && leerManifiesto(texto, app.packageName, pruebas(app)) == null) {
                poner(Estado(Fase.FALLO, motivo = Motivo.MANIFIESTO))
            } else {
                ofrecer(app, texto)
            }
        }
    }

    /** null = el proyecto todavía no ha publicado ninguna versión. */
    private fun leerCanal(app: Context): String? {
        val conexion = abrir(app, canal(app), emptyMap())
        try {
            if (conexion.responseCode == 404) return null
            if (conexion.responseCode != 200) throw IOException("HTTP ${conexion.responseCode}")
            val bytes = conexion.inputStream.use { entrada ->
                val salida = java.io.ByteArrayOutputStream()
                val trozo = ByteArray(8 * 1024)
                while (true) {
                    val n = entrada.read(trozo)
                    if (n < 0) break
                    salida.write(trozo, 0, n)
                    if (salida.size() > MANIFIESTO_MAXIMO) throw IOException("Manifiesto demasiado grande")
                }
                salida.toByteArray()
            }
            return String(bytes, Charsets.UTF_8)
        } finally {
            cerrar(conexion)
        }
    }

    private fun ofrecer(app: Context, texto: String?) {
        val instalada = instalada(app)
        limpiar(app, instalada.codigo)
        val a = texto?.let { leerManifiesto(it, app.packageName, pruebas(app)) }
        if (a == null || a.codigo <= instalada.codigo) {
            poner(Estado(Fase.AL_DIA))
            return
        }
        val motivo = revisarAnuncio(a, instalada, Build.VERSION.SDK_INT)
        when {
            motivo != null -> poner(Estado(Fase.FALLO, a, motivo = motivo))
            apk(app, a).exists() -> { poner(Estado(Fase.COMPROBANDO, a)); revisar(app, a) }
            else -> poner(Estado(Fase.DISPONIBLE, a, leido = parcial(app, a).length()))
        }
    }

    /** Los archivos de versiones ya instaladas no hacen falta. */
    private fun limpiar(app: Context, instalada: Long) {
        carpeta(app).listFiles()?.forEach { archivo ->
            val codigo = Regex("snake-(\\d+)\\..*").matchEntire(archivo.name)?.groupValues?.get(1)?.toLongOrNull()
            if (codigo == null || codigo <= instalada) archivo.delete()
        }
    }

    // ---- Descargar ----------------------------------------------------------------
    fun descargar(context: Context) {
        if (estado.fase == Fase.DESCARGANDO || estado.fase == Fase.COMPROBANDO) return
        if (!descargaPedida.compareAndSet(false, true)) return // doble toque
        parar = false
        val app = context.applicationContext
        tarea {
            val a = try { empezarDescarga(app) } finally { descargaPedida.set(false) } ?: return@tarea
            val error = try {
                bajar(app, a)
            } catch (_: IOException) {
                Motivo.RED
            }
            when {
                parar -> poner(Estado(Fase.DISPONIBLE, a, leido = parcial(app, a).length()))
                error != null -> fallo(error)
                else -> { poner(Estado(Fase.COMPROBANDO, a)); revisar(app, a) }
            }
        }
    }

    private fun empezarDescarga(app: Context): Anuncio? {
        val a = estado.anuncio ?: return null
        if (estado.fase != Fase.DISPONIBLE && estado.fase != Fase.FALLO) return null
        val motivo = revisarAnuncio(a, instalada(app), Build.VERSION.SDK_INT)
        if (motivo != null) { fallo(motivo); return null }
        poner(Estado(Fase.DESCARGANDO, a, leido = parcial(app, a).length()))
        return a
    }

    fun cancelar() {
        if (estado.fase != Fase.DESCARGANDO) return
        parar = true
        // Corta también una lectura bloqueada por la red.
        val conexion = conexionActiva
        if (conexion != null) Thread { runCatching { conexion.disconnect() } }.start()
    }

    private fun abrir(app: Context, inicio: String, cabeceras: Map<String, String>): HttpURLConnection {
        var direccion = inicio
        repeat(5) {
            if (!direccionPermitida(direccion, pruebas(app))) throw IOException("Dirección no permitida")
            val conexion = URL(direccion).openConnection() as HttpURLConnection
            conexionActiva = conexion
            conexion.connectTimeout = 15_000
            conexion.readTimeout = 20_000
            conexion.instanceFollowRedirects = false // cada salto se comprueba arriba
            conexion.setRequestProperty("Accept-Encoding", "identity")
            conexion.setRequestProperty("User-Agent", "SnakeEvolution-Android")
            cabeceras.forEach(conexion::setRequestProperty)
            if (conexion.responseCode !in setOf(301, 302, 303, 307, 308)) return conexion
            val siguiente = conexion.getHeaderField("Location") ?: throw IOException("Redirección vacía")
            conexion.disconnect()
            direccion = URL(URL(direccion), siguiente).toString()
        }
        throw IOException("Demasiadas redirecciones")
    }

    private fun cerrar(conexion: HttpURLConnection) {
        conexionActiva = null
        conexion.disconnect()
    }

    private fun bajar(app: Context, a: Anuncio): Motivo? {
        carpeta(app).mkdirs()
        val destino = parcial(app, a)
        val marca = etiqueta(app, a)
        if (destino.length() > a.tamano) destino.delete()
        var desde = destino.length()
        // Hace falta sitio para lo que falta y para la copia que hace el instalador.
        if (carpeta(app).usableSpace < (a.tamano - desde) + a.tamano) return Motivo.ESPACIO

        if (desde < a.tamano) {
            val version = marca.takeIf { it.exists() }?.readText()
            val seguir = if (desde > 0 && version != null) mapOf("Range" to "bytes=$desde-", "If-Range" to version) else emptyMap()
            val conexion = abrir(app, a.url, seguir)
            try {
                when (conexion.responseCode) {
                    HttpURLConnection.HTTP_PARTIAL -> Unit
                    HttpURLConnection.HTTP_OK -> desde = 0
                    416 -> { destino.delete(); marca.delete(); return Motivo.ARCHIVO }
                    else -> return Motivo.RED
                }
                val falta = conexion.contentLengthLong
                if (falta >= 0 && desde + falta != a.tamano) { destino.delete(); marca.delete(); return Motivo.ARCHIVO }
                conexion.getHeaderField("ETag")?.takeIf { !it.startsWith("W/") }?.let(marca::writeText) ?: marca.delete()

                var leido = desde
                var avisado = 0L
                conexion.inputStream.use { entrada ->
                    FileOutputStream(destino, desde > 0).use { salida ->
                        val trozo = ByteArray(64 * 1024)
                        while (!parar) {
                            val n = entrada.read(trozo)
                            if (n < 0) break
                            leido += n
                            if (leido > a.tamano) { destino.delete(); return Motivo.ARCHIVO }
                            salida.write(trozo, 0, n)
                            val ahora = System.currentTimeMillis()
                            if (ahora - avisado > 200) {
                                avisado = ahora
                                poner(Estado(Fase.DESCARGANDO, a, leido = leido))
                            }
                        }
                    }
                }
                if (parar) return null
                if (leido != a.tamano) return Motivo.RED
            } finally {
                cerrar(conexion)
            }
        }
        marca.delete()
        return if (destino.renameTo(apk(app, a))) null else Motivo.ARCHIVO
    }

    /** Deja el estado en LISTA o en FALLO. Un archivo que no pasa la revisión se borra. */
    private fun revisar(app: Context, a: Anuncio): Boolean {
        val archivo = apk(app, a)
        val motivo = when {
            !archivo.exists() -> Motivo.ARCHIVO
            sha256(archivo) != a.huella -> Motivo.HUELLA
            else -> revisarApk(datos(app, archivo), instalada(app), a, Build.VERSION.SDK_INT)
        }
        if (motivo == null) {
            poner(Estado(Fase.LISTA, a, leido = a.tamano))
            return true
        }
        archivo.delete()
        fallo(motivo)
        return false
    }

    // ---- Instalar -------------------------------------------------------------------
    /** Desde Android 8 el jugador debe permitir que esta app instale; antes lo gestiona el sistema. */
    fun puedeInstalar(context: Context) =
        Build.VERSION.SDK_INT < Build.VERSION_CODES.O || context.packageManager.canRequestPackageInstalls()

    /** El jugador salió sin contestar a Android: la respuesta no llegará y hay que poder reintentar. */
    private fun colgada() = estado.fase == Fase.INSTALANDO && pendientes.get() == 0

    fun instalar(context: Context) {
        val reintento = colgada()
        if (estado.fase != Fase.LISTA && !reintento) return
        val app = context.applicationContext
        tarea {
            if (estado.fase != Fase.LISTA && !(reintento && estado.fase == Fase.INSTALANDO)) return@tarea // doble toque
            val a = estado.anuncio ?: return@tarea
            if (!revisar(app, a)) return@tarea // el archivo pudo cambiar desde que se comprobó
            poner(Estado(Fase.INSTALANDO, a, leido = a.tamano))
            val instalador = app.packageManager.packageInstaller
            var sesion = -1
            try {
                instalador.mySessions.forEach { runCatching { instalador.abandonSession(it.sessionId) } }
                val archivo = apk(app, a)
                val datos = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL)
                datos.setAppPackageName(app.packageName)
                datos.setSize(archivo.length())
                sesion = instalador.createSession(datos)
                instalador.openSession(sesion).use { s ->
                    s.openWrite("snake.apk", 0, archivo.length()).use { salida ->
                        archivo.inputStream().use { it.copyTo(salida) }
                        s.fsync(salida)
                    }
                    s.commit(aviso(app, sesion).intentSender)
                }
            } catch (_: IOException) {
                if (sesion >= 0) runCatching { instalador.abandonSession(sesion) }
                fallo(Motivo.ESPACIO)
            } catch (_: SecurityException) {
                fallo(Motivo.BLOQUEADA)
            }
        }
    }

    private fun aviso(app: Context, sesion: Int): PendingIntent {
        // Mutable porque el instalador añade el resultado; el destino es explícito: nadie más lo recibe.
        val mutable = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) PendingIntent.FLAG_MUTABLE else 0
        val intent = Intent(app, ResultadoReceiver::class.java).setPackage(app.packageName)
        return PendingIntent.getBroadcast(app, sesion, intent, PendingIntent.FLAG_UPDATE_CURRENT or mutable)
    }

    /** Respuesta del instalador. Si todo va bien, Android cierra la app para reemplazarla. */
    fun resultado(context: Context, intent: Intent) {
        when (intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE)) {
            PackageInstaller.STATUS_PENDING_USER_ACTION -> {
                val confirmar = IntentCompat.getParcelableExtra(intent, Intent.EXTRA_INTENT, Intent::class.java)
                val abierta = confirmar != null &&
                    runCatching { context.startActivity(confirmar.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }.isSuccess
                if (!abierta) fallo(Motivo.INSTALAR)
            }
            PackageInstaller.STATUS_SUCCESS -> Unit
            // El jugador dijo que no: el archivo sigue listo para cuando quiera.
            PackageInstaller.STATUS_FAILURE_ABORTED -> poner(estado.copy(fase = Fase.LISTA, motivo = null))
            PackageInstaller.STATUS_FAILURE_STORAGE -> fallo(Motivo.ESPACIO)
            PackageInstaller.STATUS_FAILURE_BLOCKED -> fallo(Motivo.BLOQUEADA)
            PackageInstaller.STATUS_FAILURE_CONFLICT -> fallo(Motivo.FIRMA)
            PackageInstaller.STATUS_FAILURE_INCOMPATIBLE -> fallo(Motivo.ANDROID)
            else -> fallo(Motivo.INSTALAR)
        }
    }

    // ---- Datos de los APK -------------------------------------------------------------
    @Suppress("DEPRECATION")
    private val banderas =
        PackageManager.GET_SIGNATURES or (if (Build.VERSION.SDK_INT >= 28) PackageManager.GET_SIGNING_CERTIFICATES else 0)

    fun version(context: Context): String =
        context.packageManager.getPackageInfo(context.packageName, 0).versionName ?: ""

    private fun instalada(app: Context): DatosApk = leer(app.packageManager.getPackageInfo(app.packageName, banderas))

    private fun datos(app: Context, archivo: File): DatosApk? =
        app.packageManager.getPackageArchiveInfo(archivo.path, banderas)?.let(::leer)

    @Suppress("DEPRECATION")
    private fun leer(info: PackageInfo): DatosApk {
        val modernas = if (Build.VERSION.SDK_INT >= 28) info.signingInfo?.apkContentsSigners else null
        val firmas = (modernas?.takeIf { it.isNotEmpty() } ?: info.signatures).orEmpty()
        return DatosApk(
            info.packageName,
            PackageInfoCompat.getLongVersionCode(info),
            info.applicationInfo?.minSdkVersion ?: 0,
            firmas.map { sha256(it.toByteArray()) }.toSet(),
        )
    }
}
