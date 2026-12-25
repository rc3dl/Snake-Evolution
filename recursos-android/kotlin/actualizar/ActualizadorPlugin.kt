package com.snakeevolution.game.actualizar

import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

/** Puente con la web (src/lib/actualizaciones.js). La web solo pide y pinta: aquí se decide y se comprueba todo. */
@CapacitorPlugin(name = "Actualizador")
class ActualizadorPlugin : Plugin() {
    override fun load() {
        Actualizador.alCambiar = { notifyListeners("cambio", describir(it)) }
    }

    override fun handleOnDestroy() {
        Actualizador.alCambiar = null
    }

    @PluginMethod
    fun estado(call: PluginCall) = call.resolve(describir(Actualizador.estado))

    @PluginMethod
    fun buscar(call: PluginCall) {
        Actualizador.buscar(context, call.getBoolean("forzar") ?: false)
        call.resolve()
    }

    @PluginMethod
    fun descargar(call: PluginCall) {
        Actualizador.descargar(context)
        call.resolve()
    }

    @PluginMethod
    fun cancelar(call: PluginCall) {
        Actualizador.cancelar()
        call.resolve()
    }

    @PluginMethod
    fun instalar(call: PluginCall) {
        val permitido = Actualizador.puedeInstalar(context)
        if (permitido) Actualizador.instalar(context)
        call.resolve(JSObject().put("permitido", permitido))
    }

    /** Lleva al ajuste de Android donde el jugador permite que Snake Evolution instale su actualización. */
    @PluginMethod
    fun abrirPermiso(call: PluginCall) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val ajuste = Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:${context.packageName}"))
            runCatching { activity.startActivity(ajuste) }.onFailure { return call.reject("Sin ajustes") }
        }
        call.resolve()
    }

    private fun describir(e: Estado): JSObject {
        val salida = JSObject()
            .put("fase", e.fase.name)
            .put("motivo", e.motivo?.name)
            .put("leido", e.leido)
            .put("instalada", Actualizador.version(context))
        e.anuncio?.let {
            salida.put(
                "nueva",
                JSObject().put("version", it.version).put("tamano", it.tamano)
                    .put("novedades", it.novedades).put("obligatoria", it.obligatoria),
            )
        }
        return salida
    }
}
