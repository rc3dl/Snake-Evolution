package com.snakeevolution.game.actualizar

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class ComprobarTest {
    private val paquete = "com.snakeevolution.game"
    private val firma = "a".repeat(64)
    private val base = "https://github.com/rc3dl/Snake-Evolution/releases/download/v1.1.1/"
    private val instalada = DatosApk(paquete, 10100, 24, setOf(firma))
    private val nueva = DatosApk(paquete, 10101, 24, setOf(firma))

    private fun manifiesto(cambio: JSONObject.() -> Unit = {}) = JSONObject()
        .put("applicationId", paquete).put("versionName", "1.1.1").put("versionCode", 10101).put("minSdk", 24)
        .put("url", base + "Snake-Evolution-v1.1.1.apk").put("size", 5_000_000).put("sha256", "B".repeat(64))
        .put("certSha256", firma).put("notes", " Novedades ").apply(cambio).toString()

    private fun leer(pruebas: Boolean = false, cambio: JSONObject.() -> Unit = {}) = leerManifiesto(manifiesto(cambio), paquete, pruebas)
    private val anuncio = leer()!!

    @Test fun leeUnManifiestoCorrecto() {
        assertEquals(10101L, anuncio.codigo)
        assertEquals("b".repeat(64), anuncio.huella)
        assertEquals("Novedades", anuncio.novedades)
        assertFalse(anuncio.obligatoria)
    }

    @Test fun rechazaManifiestosMalos() {
        assertNull(leerManifiesto("no es json", paquete, false))
        assertNull(leer { put("applicationId", "com.fiao.panama") })
        assertNull(leer { remove("sha256") })
        assertNull(leer { put("sha256", "123") })
        assertNull(leer { put("certSha256", "") })
        assertNull(leer { put("versionName", "1.1") })
        assertNull(leer { put("versionCode", 0) })
        assertNull(leer { put("size", TAMANO_MAXIMO + 1) })
        assertNull(leer { put("url", base + "otro.zip") })
        assertNull(leer { put("url", "https://ejemplo.com/a.apk") })
    }

    @Test fun soloDescargaDeLasReleasesDelJuego() {
        assertTrue(direccionPermitida(CANAL, false))
        assertTrue(direccionPermitida("https://release-assets.githubusercontent.com/x?sig=1", false))
        listOf(
            "http://github.com/rc3dl/Snake-Evolution/releases/a.apk",
            "https://github.com/otro/repo/releases/download/v1/a.apk",
            "https://github.com/rc3dl/Snake-Evolution/releases/../../../otro/a.apk",
            "https://githubusercontent.com.ejemplo.com/a.apk",
            "https://ejemplogithubusercontent.com/a.apk",
            "https://usuario@github.com/rc3dl/Snake-Evolution/releases/a.apk",
            "https://github.com:8443/rc3dl/Snake-Evolution/releases/a.apk",
            "http://127.0.0.1:8099/a.apk",
            "file:///a.apk",
            "",
        ).forEach { assertFalse(it, direccionPermitida(it, false)) }
        assertTrue(direccionPermitida("http://127.0.0.1:8099/a.apk", true))
        assertFalse(direccionPermitida("http://10.0.2.2/a.apk", true))
        assertNotNull(leer(true) { put("url", "http://127.0.0.1:8099/a.apk") })
    }

    @Test fun avisaAntesDeDescargar() {
        assertNull(revisarAnuncio(anuncio, instalada, 34))
        assertEquals(Motivo.OTRA_FIRMA, revisarAnuncio(anuncio, instalada.copy(firmas = setOf("c".repeat(64))), 34))
        assertEquals(Motivo.ANDROID, revisarAnuncio(anuncio.copy(minSdk = 30), instalada, 29))
    }

    @Test fun revisaElArchivoDescargado() {
        assertNull(revisarApk(nueva, instalada, anuncio, 34))
        assertEquals(Motivo.ARCHIVO, revisarApk(null, instalada, anuncio, 34))
        assertEquals(Motivo.PAQUETE, revisarApk(nueva.copy(paquete = "otra"), instalada, anuncio, 34))
        assertEquals(Motivo.FIRMA, revisarApk(nueva.copy(firmas = setOf("c".repeat(64))), instalada, anuncio, 34))
        assertEquals(Motivo.FIRMA, revisarApk(nueva.copy(firmas = emptySet()), instalada, anuncio, 34))
        assertEquals(Motivo.VERSION, revisarApk(nueva.copy(codigo = 10100), instalada, anuncio, 34))
        assertEquals(Motivo.VERSION, revisarApk(nueva.copy(codigo = 10102), instalada, anuncio, 34))
        assertEquals(Motivo.ANDROID, revisarApk(nueva.copy(minSdk = 35), instalada, anuncio, 34))
    }
}
