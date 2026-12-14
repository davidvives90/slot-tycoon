package com.slottycoon.game.backup

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import com.slottycoon.game.R
import com.slottycoon.game.data.SaveSummary
import com.slottycoon.game.ui.SlotTycoonTheme
import java.text.NumberFormat
import java.util.Locale

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun BackupSheet(state: BackupUiState, actions: BackupActions) {
    ModalBottomSheet(onDismissRequest = actions::onDismiss) {
        BackupContent(state, actions, Modifier.navigationBarsPadding())
    }
    state.pendingImport?.let { incoming ->
        AlertDialog(
            onDismissRequest = actions::onCancelImport,
            title = { Text(stringResource(R.string.backup_import_confirm_title)) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text(stringResource(R.string.backup_import_confirm_text))
                    SummaryCard(incoming)
                }
            },
            confirmButton = { Button(onClick = actions::onConfirmImport) { Text(stringResource(R.string.backup_import_ok)) } },
            dismissButton = { TextButton(onClick = actions::onCancelImport) { Text(stringResource(R.string.cancel)) } },
        )
    }
}

@Composable
private fun BackupContent(state: BackupUiState, actions: BackupActions, modifier: Modifier = Modifier) {
    Column(modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 8.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text(stringResource(R.string.backup_title), style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Black)
        Text(stringResource(R.string.backup_intro), style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        if (state.summary != null) SummaryCard(state.summary) else Text(stringResource(R.string.backup_no_save))
        Button(onClick = actions::onExport, enabled = state.summary != null, modifier = Modifier.fillMaxWidth()) { Text(stringResource(R.string.backup_export)) }
        OutlinedButton(onClick = actions::onShare, enabled = state.summary != null, modifier = Modifier.fillMaxWidth()) { Text(stringResource(R.string.backup_share)) }
        OutlinedButton(onClick = actions::onImport, modifier = Modifier.fillMaxWidth()) { Text(stringResource(R.string.backup_import)) }
        TextButton(onClick = actions::onDismiss, modifier = Modifier.align(Alignment.End)) { Text(stringResource(R.string.close)) }
        Spacer(Modifier.height(8.dp))
    }
}

@Composable
private fun SummaryCard(s: SaveSummary) {
    val money = NumberFormat.getIntegerInstance(Locale("es", "ES")).format(s.money) + " €"
    Card(Modifier.fillMaxWidth()) {
        Row(Modifier.fillMaxWidth().padding(14.dp), horizontalArrangement = Arrangement.SpaceBetween) {
            Stat(stringResource(R.string.summary_money), money)
            Stat(stringResource(R.string.summary_season), s.season.toString())
            Stat(stringResource(R.string.summary_cars), s.cars.toString())
            Stat(stringResource(R.string.summary_titles), s.titles.toString())
        }
    }
}

@Composable
private fun Stat(label: String, value: String) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(value, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary)
        Text(label, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@Preview
@Composable
private fun BackupContentPreview() {
    SlotTycoonTheme {
        BackupContent(
            BackupUiState(visible = true, summary = SaveSummary(125_400, 2, 14, 9)),
            object : BackupActions {
                override fun onExport() {}
                override fun onShare() {}
                override fun onImport() {}
                override fun onConfirmImport() {}
                override fun onCancelImport() {}
                override fun onDismiss() {}
            },
        )
    }
}
