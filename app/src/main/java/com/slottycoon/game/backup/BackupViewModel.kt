package com.slottycoon.game.backup

import android.app.Application
import android.net.Uri
import androidx.compose.runtime.Stable
import androidx.core.content.FileProvider
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.slottycoon.game.R
import com.slottycoon.game.SlotTycoonApp
import com.slottycoon.game.data.SaveParseResult
import com.slottycoon.game.data.SaveRepository
import com.slottycoon.game.data.SaveSummary
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.receiveAsFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

data class BackupUiState(
    val visible: Boolean = false,
    val summary: SaveSummary? = null,
    val pendingImport: SaveSummary? = null,
)

sealed interface BackupEffect {
    data class PickExportTarget(val suggestedName: String) : BackupEffect
    data object PickImportFile : BackupEffect
    data class Share(val uri: Uri) : BackupEffect
    /** Hay que pasar la partida al motor web (que se recarga con ella). */
    data class LoadIntoGame(val json: String) : BackupEffect
    data class Message(val text: String) : BackupEffect
}

@Stable
interface BackupActions {
    fun onExport()
    fun onShare()
    fun onImport()
    fun onConfirmImport()
    fun onCancelImport()
    fun onDismiss()
}

class BackupViewModel(app: Application) : AndroidViewModel(app), BackupActions {
    private val saves: SaveRepository = (app as SlotTycoonApp).saves
    private val visible = MutableStateFlow(false)
    private val pendingImport = MutableStateFlow<SaveParseResult.Valid?>(null)
    private val _effects = Channel<BackupEffect>(Channel.BUFFERED)
    val effects: Flow<BackupEffect> = _effects.receiveAsFlow()

    val uiState: StateFlow<BackupUiState> = combine(visible, saves.latest, pendingImport) { v, json, imp ->
        val summary = json?.let { (SaveRepository.parse(it) as? SaveParseResult.Valid)?.summary }
        BackupUiState(visible = v, summary = summary, pendingImport = imp?.summary)
    }.stateIn(viewModelScope, SharingStarted.Eagerly, BackupUiState())

    fun show() { visible.value = true }
    override fun onDismiss() { visible.value = false; pendingImport.value = null }

    override fun onExport() { send(BackupEffect.PickExportTarget(fileName())) }
    override fun onImport() { send(BackupEffect.PickImportFile) }

    override fun onShare() {
        val json = saves.mirror() ?: return message(R.string.backup_no_save)
        viewModelScope.launch {
            val app = getApplication<Application>()
            val uri = withContext(Dispatchers.IO) {
                val dir = File(app.cacheDir, "backups").apply { mkdirs() }
                val f = File(dir, fileName()).apply { writeText(json) }
                FileProvider.getUriForFile(app, app.packageName + ".files", f)
            }
            _effects.send(BackupEffect.Share(uri))
        }
    }

    /** El usuario eligió dónde guardar la copia. */
    fun writeExport(uri: Uri) {
        val json = saves.mirror() ?: return message(R.string.backup_no_save)
        viewModelScope.launch {
            val ok = withContext(Dispatchers.IO) {
                runCatching { getApplication<Application>().contentResolver.openOutputStream(uri, "wt")?.use { it.write(json.toByteArray()) } != null }.getOrDefault(false)
            }
            if (ok) message(R.string.backup_exported) else error("escritura")
        }
    }

    /** El usuario eligió un archivo para recuperar: se valida y se pide confirmación. */
    fun readImport(uri: Uri) {
        viewModelScope.launch {
            val text = withContext(Dispatchers.IO) {
                runCatching { getApplication<Application>().contentResolver.openInputStream(uri)?.use { it.readBytes().toString(Charsets.UTF_8) } }.getOrNull()
            }
            when (val parsed = text?.let { SaveRepository.parse(it) } ?: SaveParseResult.Invalid) {
                is SaveParseResult.Valid -> pendingImport.value = parsed
                SaveParseResult.Invalid -> message(R.string.backup_invalid)
            }
        }
    }

    override fun onConfirmImport() {
        val imp = pendingImport.value ?: return
        pendingImport.value = null
        viewModelScope.launch {
            saves.writeNow(imp.json)
            _effects.send(BackupEffect.LoadIntoGame(imp.json))
            visible.value = false
            message(R.string.backup_imported)
        }
    }

    override fun onCancelImport() { pendingImport.value = null }

    private fun fileName() = "SlotTycoon " + SimpleDateFormat("yyyy-MM-dd HH-mm", Locale.ROOT).format(Date()) + ".json"
    private fun send(e: BackupEffect) { viewModelScope.launch { _effects.send(e) } }
    private fun message(res: Int) = send(BackupEffect.Message(getApplication<Application>().getString(res)))
    private fun error(what: String) = send(BackupEffect.Message(getApplication<Application>().getString(R.string.backup_error, what)))
}
