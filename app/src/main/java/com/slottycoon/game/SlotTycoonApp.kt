package com.slottycoon.game

import android.app.Application
import com.slottycoon.game.data.SaveRepository
import com.slottycoon.game.engine.GameEngine

/** Contenedor sencillo de dependencias de la app (un solo módulo, sin framework de inyección). */
class SlotTycoonApp : Application() {
    val saves: SaveRepository by lazy { SaveRepository(this) }
    val engine: GameEngine by lazy { GameEngine() }
}
