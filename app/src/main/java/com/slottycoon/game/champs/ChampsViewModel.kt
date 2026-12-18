package com.slottycoon.game.champs

import com.slottycoon.game.ui.tr

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.slottycoon.game.SlotTycoonApp
import com.slottycoon.game.engine.ChampInfo
import com.slottycoon.game.engine.ChampsState
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

/** Confirmación pendiente: inscribirse (avisando si se abandona el actual) o borrar uno propio. */
sealed interface ChampConfirm {
    data class Enter(val champ: ChampInfo, val replacing: String?) : ChampConfirm
    data class Delete(val champ: ChampInfo) : ChampConfirm
}

data class ChampsUiState(val data: ChampsState? = null, val confirm: ChampConfirm? = null, val expanded: Set<String> = setOf(tr("Mis campeonatos"), tr("Temporada oficial")))

interface ChampsActions {
    fun onEnter(c: ChampInfo)
    fun onRent(c: ChampInfo) {}
    fun onDealer(c: ChampInfo) {}
    fun onDelete(c: ChampInfo)
    fun onConfirm()
    fun onDismiss()
    fun onContinue()
    fun onCreate()
    fun onFind() {}
    fun onToggleSection(title: String)
    fun onBack()
}

class ChampsViewModel(app: Application) : AndroidViewModel(app), ChampsActions {
    private val engine = (app as SlotTycoonApp).engine
    private val _ui = MutableStateFlow(ChampsUiState())
    val ui: StateFlow<ChampsUiState> = _ui.asStateFlow()

    fun reload() { viewModelScope.launch { engine.champs()?.let { d -> _ui.value = _ui.value.copy(data = d) } } }

    override fun onEnter(c: ChampInfo) {
        val cur = _ui.value.data?.current
        _ui.value = _ui.value.copy(confirm = ChampConfirm.Enter(c, cur?.takeIf { it.id != c.id }?.name))
    }
    override fun onDelete(c: ChampInfo) { _ui.value = _ui.value.copy(confirm = ChampConfirm.Delete(c)) }
    override fun onDismiss() { _ui.value = _ui.value.copy(confirm = null) }
    override fun onConfirm() {
        val c = _ui.value.confirm ?: return
        _ui.value = _ui.value.copy(confirm = null)
        viewModelScope.launch {
            when (c) {
                is ChampConfirm.Enter -> engine.champAction("enter", c.champ.id)
                is ChampConfirm.Delete -> { engine.champAction("delete", c.champ.id); reload() }
            }
        }
    }
    override fun onContinue() { viewModelScope.launch { engine.champAction("continue") } }
    override fun onCreate() { viewModelScope.launch { engine.champAction("create") } }
    override fun onFind() { viewModelScope.launch { engine.openWeb("champfind") } } // pantalla web: hay que quitar la capa nativa
    override fun onToggleSection(title: String) {
        val e = _ui.value.expanded
        _ui.value = _ui.value.copy(expanded = if (title in e) e - title else e + title)
    }
    override fun onRent(c: ChampInfo) { viewModelScope.launch { engine.champAction("rent", c.id) } }
    override fun onDealer(c: ChampInfo) { engine.dealerPreset = c.dealerCls; viewModelScope.launch { engine.go("dealer") } }
    override fun onBack() = engine.close()
}
