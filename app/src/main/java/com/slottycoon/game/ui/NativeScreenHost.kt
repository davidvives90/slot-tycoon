package com.slottycoon.game.ui

import android.app.Activity
import android.widget.Toast
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.displayCutout
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import com.slottycoon.game.champ.ChampRoute
import com.slottycoon.game.champ.FinalRoute
import com.slottycoon.game.champ.QualiRoute
import com.slottycoon.game.champ.SponsorRoute
import com.slottycoon.game.champs.ChampsRoute
import com.slottycoon.game.champs.CustomRoute
import com.slottycoon.game.dealer.DealerRoute
import com.slottycoon.game.engine.GameEngine
import com.slottycoon.game.engine.NativeScreen
import com.slottycoon.game.garage.GarageRoute
import com.slottycoon.game.home.HomeRoute
import com.slottycoon.game.menus.AchRoute
import com.slottycoon.game.menus.DailyRoute
import com.slottycoon.game.menus.GalleryRoute
import com.slottycoon.game.menus.SettingsRoute
import com.slottycoon.game.menus.TeamRoute
import com.slottycoon.game.menus.PilotRoute
import com.slottycoon.game.menus.OnlineRoute
import com.slottycoon.game.race.PracticeRoute
import com.slottycoon.game.race.QuickRoute
import com.slottycoon.game.race.SetupRoute
import com.slottycoon.game.result.ResultRoute
import com.slottycoon.game.shop.ShopRoute
import kotlinx.coroutines.launch

/** Todos los menús del juego en Compose. Se pintan encima del WebView, que queda para la pista y el editor. */
@Composable
fun NativeScreenHost(screen: NativeScreen, engine: GameEngine) {
    val scope = rememberCoroutineScope()
    val context = LocalContext.current
    var message by remember { mutableStateOf<String?>(null) }
    LaunchedEffect(Unit) { engine.toasts.collect { Toast.makeText(context, it, Toast.LENGTH_SHORT).show() } }
    LaunchedEffect(Unit) { engine.messages.collect { message = it } }
    BackHandler {
        when (screen) {
            NativeScreen.HOME -> (context as? Activity)?.finish()
            NativeScreen.CHAMP, NativeScreen.SPONSOR, NativeScreen.QUALI -> scope.launch { engine.champAction("home") }
            NativeScreen.RESULT -> scope.launch { engine.champAction("next") }
            NativeScreen.SETUP -> scope.launch { engine.go("setupBack") }
            NativeScreen.CUSTOM -> scope.launch { engine.go("champs") }
            else -> engine.close()
        }
    }
    LaunchedEffect(screen) { engine.refresh() }
    Surface(color = Pit.Navy, modifier = Modifier.fillMaxSize()) {
        Box(Modifier.fillMaxSize().windowInsetsPadding(WindowInsets.displayCutout)) {
            when (screen) {
                NativeScreen.HOME -> HomeRoute()
                NativeScreen.DEALER -> DealerRoute()
                NativeScreen.GARAGE -> GarageRoute()
                NativeScreen.SHOP -> ShopRoute()
                NativeScreen.CHAMPS -> ChampsRoute()
                NativeScreen.CHAMP -> ChampRoute()
                NativeScreen.RESULT -> ResultRoute()
                NativeScreen.PRACTICE -> PracticeRoute()
                NativeScreen.QUICK -> QuickRoute()
                NativeScreen.SETTINGS -> SettingsRoute()
                NativeScreen.TEAM -> TeamRoute()
                NativeScreen.PILOT -> PilotRoute()
                NativeScreen.ONLINE -> OnlineRoute()
                NativeScreen.ACH -> AchRoute()
                NativeScreen.GALLERY -> GalleryRoute()
                NativeScreen.DAILY -> DailyRoute()
                NativeScreen.SPONSOR -> SponsorRoute()
                NativeScreen.QUALI -> QualiRoute()
                NativeScreen.FINAL -> FinalRoute()
                NativeScreen.CUSTOM -> CustomRoute()
                NativeScreen.SETUP -> SetupRoute()
            }
        }
    }
    message?.let { m ->
        AlertDialog(onDismissRequest = { message = null }, confirmButton = { Button(onClick = { message = null }) { Text(tr("Vale")) } }, text = { Text(m) })
    }
}
