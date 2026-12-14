package com.slottycoon.game.ui

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.displayCutout
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.rememberCoroutineScope
import kotlinx.coroutines.launch
import com.slottycoon.game.champ.ChampRoute
import com.slottycoon.game.result.ResultRoute
import androidx.compose.ui.Modifier
import com.slottycoon.game.dealer.DealerRoute
import com.slottycoon.game.engine.GameEngine
import com.slottycoon.game.engine.NativeScreen
import com.slottycoon.game.garage.GarageRoute
import com.slottycoon.game.shop.ShopRoute
import com.slottycoon.game.champs.ChampsRoute

/** Pantallas del juego que ya son nativas. Se pintan encima del WebView. */
@Composable
fun NativeScreenHost(screen: NativeScreen, engine: GameEngine) {
    val scope = rememberCoroutineScope()
    BackHandler {
        when (screen) {
            NativeScreen.CHAMP -> scope.launch { engine.champAction("home") }
            NativeScreen.RESULT -> scope.launch { engine.champAction("next") }
            else -> engine.close()
        }
    }
    LaunchedEffect(screen) { engine.refresh() }
    Surface(color = Pit.Navy, modifier = Modifier.fillMaxSize()) {
        Box(Modifier.fillMaxSize().windowInsetsPadding(WindowInsets.displayCutout)) {
            when (screen) {
                NativeScreen.DEALER -> DealerRoute()
                NativeScreen.GARAGE -> GarageRoute()
                NativeScreen.SHOP -> ShopRoute()
                NativeScreen.CHAMPS -> ChampsRoute()
                NativeScreen.CHAMP -> ChampRoute()
                NativeScreen.RESULT -> ResultRoute()
            }
        }
    }
}
