package com.snakeevolution.game.actualizar

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Lo que contesta el instalador de Android. No está exportado: solo llega por el PendingIntent de Actualizador. */
class ResultadoReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) = Actualizador.resultado(context, intent)
}
