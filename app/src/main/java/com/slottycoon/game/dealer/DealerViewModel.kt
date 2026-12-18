package com.slottycoon.game.dealer

import com.slottycoon.game.ui.tr

import android.app.Application
import androidx.compose.runtime.Stable
import androidx.compose.ui.graphics.ImageBitmap
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.slottycoon.game.SlotTycoonApp
import com.slottycoon.game.engine.CarClass
import com.slottycoon.game.engine.CatalogCar
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.receiveAsFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import java.text.Normalizer

enum class DealerSort(val label: String) { PRICE(tr("Precio")), POWER(tr("Potencia")), PW("CV/t"), POTENTIAL(tr("Potencial")), YEAR(tr("Año")) }

sealed interface DealerTab {
    val label: String
    data object Used : DealerTab { override val label = tr("♻️ Ocasión") }
    data object Favs : DealerTab { override val label = "★" }
    data object All : DealerTab { override val label = tr("Todos") }
    data class Cls(val cls: CarClass) : DealerTab { override val label get() = cls.name }
}

data class DealerItem(val car: CatalogCar, val className: String, val owned: Boolean, val fav: Boolean, val affordable: Boolean)

data class DealerFilters(val tab: DealerTab = DealerTab.All, val query: String = "", val sort: DealerSort = DealerSort.PRICE, val affordOnly: Boolean = false, val pc: Int = 0)

data class DealerUiState(
    val money: Double = 0.0,
    val tabs: List<DealerTab> = listOf(DealerTab.Used, DealerTab.Favs, DealerTab.All),
    val filters: DealerFilters = DealerFilters(),
    val items: List<DealerItem> = emptyList(),
    val pendingBuy: CatalogCar? = null,
)

@Stable
interface DealerActions {
    fun onTab(tab: DealerTab)
    fun onQuery(q: String)
    fun onSort(sort: DealerSort)
    fun onToggleAfford()
    fun onFav(carId: Int)
    fun onBuy(car: CatalogCar)
    fun onConfirmBuy()
    fun onCancelBuy()
    fun onBack()
}

class DealerViewModel(app: Application) : AndroidViewModel(app), DealerActions {
    private val engine = (app as SlotTycoonApp).engine
    private val filters = MutableStateFlow(DealerFilters())
    private val pendingBuy = MutableStateFlow<CatalogCar?>(null)
    private val _messages = Channel<String>(Channel.BUFFERED)
    val messages: Flow<String> = _messages.receiveAsFlow()

    val uiState: StateFlow<DealerUiState> = combine(engine.catalog, engine.state, filters, pendingBuy) { catalog, state, f, pb ->
        val owned = state.ownedIds
        val favs = state.favs.toSet()
        val q = normalize(f.query)
        val list = catalog.cars.asSequence()
            .filter { c ->
                when (val t = f.tab) {
                    DealerTab.Favs -> c.id in favs
                    is DealerTab.Cls -> c.cls == t.cls.id
                    else -> true
                }
            }
            .filter { c -> q.isEmpty() || normalize(c.name + " " + c.year + " " + (catalog.className[c.cls] ?: "")).contains(q) }
            .filter { c -> !f.affordOnly || c.id in owned || c.price <= state.money }
            .filter { c -> f.pc == 0 || c.pc == f.pc }
            .sortedWith(
                when (f.sort) {
                    DealerSort.PRICE -> compareBy { it.price }
                    DealerSort.POWER -> compareByDescending { it.cv }
                    DealerSort.PW -> compareByDescending { it.cvPerTon }
                    DealerSort.POTENTIAL -> compareByDescending { it.pot }
                    DealerSort.YEAR -> compareBy { it.year }
                },
            )
            .map { DealerItem(it, catalog.className[it.cls] ?: it.cls, it.id in owned, it.id in favs, it.price <= state.money) }
            .toList()
        DealerUiState(
            money = state.money,
            tabs = listOf(DealerTab.Used, DealerTab.Favs, DealerTab.All) + catalog.classes.map { DealerTab.Cls(it) },
            filters = f,
            items = list,
            pendingBuy = pb,
        )
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), DealerUiState())

    init { viewModelScope.launch { engine.refresh() } }

    /** Si venimos de un campeonato sin coche válido, abre la pestaña de su clase. */
    fun applyPreset() {
        val cls = engine.dealerPreset ?: return
        engine.dealerPreset = null
        val cc = engine.catalog.value.classes.firstOrNull { it.id == cls } ?: return
        filters.value = filters.value.copy(tab = DealerTab.Cls(cc), affordOnly = false)
    }
    fun onPowerCat(pc: Int) { filters.value = filters.value.copy(pc = if (filters.value.pc == pc) 0 else pc) }

    suspend fun icon(id: Int, w: Int, h: Int): ImageBitmap? = engine.carIcon(id, w, h)

    override fun onTab(tab: DealerTab) {
        if (tab == DealerTab.Used) { viewModelScope.launch { engine.openWeb("dealer", "{\"tab\":\"USED\"}") }; return }
        filters.value = filters.value.copy(tab = tab)
    }
    override fun onQuery(q: String) { filters.value = filters.value.copy(query = q) }
    override fun onSort(sort: DealerSort) { filters.value = filters.value.copy(sort = sort) }
    override fun onToggleAfford() { filters.value = filters.value.copy(affordOnly = !filters.value.affordOnly) }
    override fun onFav(carId: Int) { viewModelScope.launch { engine.action("fav", carId) } }
    override fun onBuy(car: CatalogCar) { pendingBuy.value = car }
    override fun onCancelBuy() { pendingBuy.value = null }
    override fun onConfirmBuy() {
        val car = pendingBuy.value ?: return
        pendingBuy.value = null
        viewModelScope.launch {
            val r = engine.action("buy", car.id)
            if (r != null && r.msg.isNotEmpty()) _messages.send(r.msg)
        }
    }
    override fun onBack() = engine.close()

    private fun normalize(s: String) = Normalizer.normalize(s.lowercase(), Normalizer.Form.NFD).replace(Regex("\\p{M}+"), "")
}
