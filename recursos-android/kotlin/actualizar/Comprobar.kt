package com.snakeevolution.game.actualizar

import java.io.File
import java.net.URI
import java.security.MessageDigest
import org.json.JSONObject

/** Por qué no se puede actualizar. La web traduce cada uno a una frase (src/lib/actualizaciones.js). */
enum class Motivo { RED, MANIFIESTO, OTRA_FIRMA, ESPACIO, ARCHIVO, HUELLA, PAQUETE, FIRMA, VERSION, ANDROID, INSTALAR, BLOQUEADA }

/** Lo que dice release-manifest.json, el archivo que acompaña a cada versión en GitHub Releases. */
data class Anuncio(
    val paquete: String,
    val version: String,
    val codigo: Long,
    val minSdk: Int,
    val url: String,
    val tamano: Long,
    val huella: String,
    val firma: String,
    val novedades: String,
    val obligatoria: Boolean,
)

/** Datos de un APK (el descargado o el instalado). firmas = SHA-256 de sus certificados. */
data class DatosApk(val paquete: String, val codigo: Long, val minSdk: Int, val firmas: Set<String>)

const val CANAL = "https://github.com/rc3dl/Snake-Evolution/releases/latest/download/release-manifest.json"
private const val DESCARGAS = "/rc3dl/Snake-Evolution/releases/"
const val TAMANO_MAXIMO = 200L * 1024 * 1024
private val HEX64 = Regex("[0-9a-f]{64}")

/**
 * Solo se descarga de las Releases de este juego. GitHub responde con una redirección a su
 * almacén (*.githubusercontent.com), así que se comprueba cada salto. `pruebas` abre además
 * el propio teléfono (adb reverse) y solo es true en los APK de depuración.
 */
fun direccionPermitida(direccion: String, pruebas: Boolean): Boolean {
    val uri = runCatching { URI(direccion) }.getOrNull() ?: return false
    val servidor = uri.host ?: return false
    if (uri.userInfo != null) return false
    if (pruebas && uri.scheme == "http" && servidor == "127.0.0.1") return true
    if (uri.scheme != "https" || (uri.port != -1 && uri.port != 443)) return false
    if (servidor == "github.com") return uri.path.startsWith(DESCARGAS) && !uri.path.contains("..")
    return servidor.endsWith(".githubusercontent.com")
}

/** null si el manifiesto está mal escrito o no es de este juego: entonces no se ofrece nada. */
fun leerManifiesto(texto: String, paquete: String, pruebas: Boolean): Anuncio? = runCatching {
    val j = JSONObject(texto)
    val a = Anuncio(
        paquete = j.getString("applicationId"),
        version = j.getString("versionName"),
        codigo = j.getLong("versionCode"),
        minSdk = j.getInt("minSdk"),
        url = j.getString("url"),
        tamano = j.getLong("size"),
        huella = j.getString("sha256").lowercase(),
        firma = j.getString("certSha256").lowercase(),
        novedades = j.optString("notes").trim().take(2000),
        obligatoria = j.optBoolean("mandatory", false),
    )
    a.takeIf {
        it.paquete == paquete && Regex("\\d+\\.\\d+\\.\\d+").matches(it.version) && it.codigo > 0 && it.minSdk > 0 &&
            it.tamano in 1..TAMANO_MAXIMO && HEX64.matches(it.huella) && HEX64.matches(it.firma) &&
            it.url.endsWith(".apk") && direccionPermitida(it.url, pruebas)
    }
}.getOrNull()

/** Lo que se puede saber antes de gastar datos en la descarga; null = se puede actualizar. */
fun revisarAnuncio(a: Anuncio, instalada: DatosApk, sdk: Int): Motivo? = when {
    a.minSdk > sdk -> Motivo.ANDROID
    a.firma !in instalada.firmas -> Motivo.OTRA_FIRMA // p. ej. un APK de pruebas
    else -> null
}

/**
 * Lo que tiene que cumplir el archivo descargado; null = todo bien. La prueba de autenticidad es la
 * firma: la misma que la de la app instalada. Android vuelve a comprobarla al instalar.
 */
fun revisarApk(nuevo: DatosApk?, instalada: DatosApk, a: Anuncio, sdk: Int): Motivo? = when {
    nuevo == null -> Motivo.ARCHIVO
    nuevo.paquete != instalada.paquete -> Motivo.PAQUETE
    nuevo.firmas.isEmpty() || nuevo.firmas != instalada.firmas -> Motivo.FIRMA
    nuevo.codigo <= instalada.codigo || nuevo.codigo != a.codigo -> Motivo.VERSION
    nuevo.minSdk > sdk -> Motivo.ANDROID
    else -> null
}

fun sha256(bytes: ByteArray): String = hex(MessageDigest.getInstance("SHA-256").digest(bytes))

fun sha256(archivo: File): String {
    val resumen = MessageDigest.getInstance("SHA-256")
    archivo.inputStream().use { entrada ->
        val trozo = ByteArray(64 * 1024)
        while (true) {
            val leidos = entrada.read(trozo)
            if (leidos < 0) break
            resumen.update(trozo, 0, leidos)
        }
    }
    return hex(resumen.digest())
}

private fun hex(bytes: ByteArray) = bytes.joinToString("") { "%02x".format(it) }
