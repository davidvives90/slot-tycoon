package com.slottycoon.game.shop

import android.app.Application
import androidx.compose.ui.graphics.ImageBitmap
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.slottycoon.game.SlotTycoonApp
import com.slottycoon.game.engine.NativeScreen
import com.slottycoon.game.engine.ShopState
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.receiveAsFlow
import kotlinx.coroutines.launch

interface ShopActions {
    fun onUpgrade(id: String)
    fun onDowngrade(id: String)
    fun onMaint(part: String)
    fun onMotor(id: String)
    fun onSetup()
    fun onGarage()
    fun onBack()
}

class ShopViewModel(app: Application) : AndroidViewModel(app), ShopActions {
    private val engine = (app as SlotTycoonApp).engine
    private val _state = MutableStateFlow<ShopState?>(null)
    val state: StateFlow<ShopState?> = _state.asStateFlow()
    private val _messages = Channel<String>(Channel.BUFFERED)
    val messages: Flow<String> = _messages.receiveAsFlow()

    fun reload() { viewModelScope.launch { _state.value = engine.shop() } }
    suspend fun icon(id: Int, w: Int, h: Int): ImageBitmap? = engine.carIcon(id, w, h)

    override fun onUpgrade(id: String) = run("upgrade", id)
    override fun onDowngrade(id: String) = run("downgrade", id)
    override fun onMaint(part: String) = run("maint", part)
    override fun onMotor(id: String) = run("motor", id)
    override fun onSetup() { viewModelScope.launch { engine.go("setup", "{\"back\":\"shop\"}") } }
    override fun onGarage() = engine.open(NativeScreen.GARAGE)
    override fun onBack() = engine.close()

    private fun run(action: String, key: String) {
        viewModelScope.launch {
            val r = engine.shopAction(action, key) ?: return@launch
            _state.value = r.shop
            if (r.msg.isNotEmpty()) _messages.send(r.msg)
        }
    }
}
