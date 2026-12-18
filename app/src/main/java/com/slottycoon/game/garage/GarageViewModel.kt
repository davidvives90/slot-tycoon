package com.slottycoon.game.garage

import com.slottycoon.game.ui.tr

import android.app.Application
import androidx.compose.runtime.Stable
import androidx.compose.ui.graphics.ImageBitmap
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.slottycoon.game.SlotTycoonApp
import com.slottycoon.game.engine.CatalogCar
import com.slottycoon.game.engine.OwnedCar
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.receiveAsFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

data class GarageItem(val car: CatalogCar, val className: String, val owned: OwnedCar, val active: Boolean, val inChamp: Boolean)

data class GarageUiState(
    val money: Double = 0.0,
    val items: List<GarageItem> = emptyList(),
    val pendingSell: GarageItem? = null,
)

@Stable
interface GarageActions {
    fun onUse(carId: Int)
    fun onPaint(carId: Int)
    fun onWorkshop(carId: Int)
    fun onSell(item: GarageItem)
    fun onConfirmSell()
    fun onCancelSell()
    fun onGoDealer()
    fun onBack()
}

class GarageViewModel(app: Application) : AndroidViewModel(app), GarageActions {
    private val engine = (app as SlotTycoonApp).engine
    private val pendingSell = MutableStateFlow<GarageItem?>(null)
    private val _messages = Channel<String>(Channel.BUFFERED)
    val messages: Flow<String> = _messages.receiveAsFlow()

    val uiState: StateFlow<GarageUiState> = combine(engine.catalog, engine.state, pendingSell) { catalog, state, ps ->
        val items = state.owned.mapNotNull { o ->
            val car = catalog.byId[o.id] ?: return@mapNotNull null
            GarageItem(car, catalog.className[car.cls] ?: car.cls, o, o.id == state.active, o.id == state.inChamp)
        }.sortedWith(compareByDescending<GarageItem> { it.active }.thenBy { it.car.price })
        GarageUiState(state.money, items, ps)
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), GarageUiState())

    init { viewModelScope.launch { engine.refresh() } }

    suspend fun icon(id: Int, w: Int, h: Int): ImageBitmap? = engine.carIcon(id, w, h)

    override fun onUse(carId: Int) { run("use", carId) }
    override fun onPaint(carId: Int) { viewModelScope.launch { engine.openWeb("garage", "{\"paint\":$carId}") } }
    override fun onWorkshop(carId: Int) {
        viewModelScope.launch { engine.action("shop", carId); engine.open(com.slottycoon.game.engine.NativeScreen.SHOP) }
    }
    override fun onSell(item: GarageItem) {
        if (item.inChamp) { viewModelScope.launch { _messages.send(tr("Lo estás usando en un campeonato")) }; return }
        pendingSell.value = item
    }
    override fun onCancelSell() { pendingSell.value = null }
    override fun onConfirmSell() {
        val it = pendingSell.value ?: return
        pendingSell.value = null
        run("sell", it.car.id)
    }
    override fun onGoDealer() { engine.open(com.slottycoon.game.engine.NativeScreen.DEALER) }
    override fun onBack() = engine.close()

    private fun run(action: String, id: Int) {
        viewModelScope.launch {
            val r = engine.action(action, id)
            if (r != null && r.msg.isNotEmpty()) _messages.send(r.msg)
        }
    }
}
