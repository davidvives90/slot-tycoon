package com.slottycoon.game.engine

import kotlinx.serialization.Serializable

@Serializable
data class CarClass(val id: String, val name: String)

@Serializable
data class CatalogCar(
    val id: Int,
    val pc: Int = 0,
    val name: String,
    val year: Int,
    val cls: String,
    val cv: Int,
    val kg: Int,
    val pot: Int,
    val price: Long,
    val mono: String? = null,
    /** Velocidad, aceleración y agarre de 0 a 100. */
    val bars: List<Int> = emptyList(),
) {
    val cvPerTon: Int get() = if (kg > 0) cv * 1000 / kg else 0
}

@Serializable
data class Catalog(val classes: List<CarClass> = emptyList(), val cars: List<CatalogCar> = emptyList()) {
    val className: Map<String, String> by lazy { classes.associate { it.id to it.name } }
    val byId: Map<Int, CatalogCar> by lazy { cars.associateBy { it.id } }
}

@Serializable
data class OwnedCar(
    val id: Int,
    val rented: Boolean = false,
    val used: Int = 0,
    val cv: Int = 0,
    val kg: Int = 0,
    val motor: String = "",
    val tyre: Double = 0.0,
    val braid: Double = 0.0,
    val value: Double = 0.0,
    val bars: List<Int> = emptyList(),
)

@Serializable
data class GameState(
    val money: Double = 0.0,
    val active: Int = -1,
    val inChamp: Int = -1,
    val favs: List<Int> = emptyList(),
    val owned: List<OwnedCar> = emptyList(),
) {
    val ownedIds: Set<Int> get() = owned.mapTo(HashSet()) { it.id }
}

@Serializable
data class ActionResult(val ok: Boolean, val msg: String = "", val state: GameState)

@Serializable
data class MaintItem(val part: String, val name: String, val desc: String, val wear: Double, val cost: Double)

@Serializable
data class UpgradeItem(val id: String, val name: String, val desc: String, val level: Int, val max: Int, val cost: Double, val gain: String = "", val now: String = "")

/** Motor real de slot (rpm en vacío y par de arranque a 12 V). */
@Serializable
data class MotorItem(
    val id: String = "", val brand: String = "", val name: String = "", val rpm: Int = 0, val tq: Int = 0, val can: String = "",
    val tier: Int = 0, val stock: Boolean = false, val price: Double = 0.0, val owned: Boolean = false, val current: Boolean = false,
    val fits: Boolean = true, val gain: String = "", val cv: Int = 0,
)

@Serializable
data class ShopState(
    val carId: Int = -1,
    val name: String = "",
    val cls: String = "",
    val used: Int = 0,
    val pot: Int = 0,
    val bars: List<Int> = emptyList(),
    val vmaxKmh: Int = 0,
    val money: Double = 0.0,
    val maint: List<MaintItem> = emptyList(),
    val upgrades: List<UpgradeItem> = emptyList(),
    val cvBase: Int = 0,
    val cv: Int = 0,
    val kgBase: Int = 0,
    val kg: Int = 0,
    val accPct: Int = 0,
    val gripPct: Int = 0,
    val motor: MotorItem? = null,
    val legacyMot: Int = 0,
    val motors: List<MotorItem> = emptyList(),
    val locked: String = "",
    val dev: TeamDevInfo? = null,
    val error: String = "",
)

/** v6.9: desarrollo del coche del equipo (nivel 1 a 5). */
@Serializable
data class TeamDevInfo(val team: String = "", val lvl: Int = 1, val max: Int = 5, val pts: Int = 0, val next: Int = 100, val how: String = "")

@Serializable
data class ShopResult(val ok: Boolean, val msg: String = "", val shop: ShopState)

@Serializable
data class ChampInfo(
    val id: String,
    val name: String,
    val custom: Boolean = false,
    val cls: String = "",
    val req: String = "",
    val races: Int = 0,
    val laps: Int = 0,
    val minutes: Int = 0,
    val fee: Double = 0.0,
    val prize: Double = 0.0,
    val bonus: Double = 0.0,
    val friendly: Boolean = false,
    val diff: Int = 1,
    val badges: List<String> = emptyList(),
    val unlocked: Boolean = true,
    val lock: String = "",
    val result: Int = 0,
    val eligible: Int = 0,
    val rentFee: Double = 0.0,
    val rentCar: String = "",
    val buyFrom: Double = 0.0,
    val dealerCls: String = "",
)

@Serializable
data class ChampSection(val title: String, val custom: Boolean = false, val disc: String = "", val champs: List<ChampInfo> = emptyList(), val sub: String = "", val plan: Boolean = false)

@Serializable
data class CurrentChamp(val id: String, val name: String, val race: Int, val total: Int)

@Serializable
data class ChampsState(val money: Double = 0.0, val season: Int = 1, val current: CurrentChamp? = null, val sections: List<ChampSection> = emptyList())

@Serializable data class TrackView(val name: String = "", val country: String = "", val km: Double = 0.0, val length: Double = 0.0, val record: String = "", val map: List<List<Double>> = emptyList())
@Serializable data class Banter(val who: String, val line: String)
@Serializable data class SponsorView(val name: String, val color: String = "#888888", val goal: String = "", val bonus: Double = 0.0)
@Serializable data class ChampCar(val id: Int, val name: String, val bars: List<Int> = emptyList(), val tyre: Double = 0.0, val braid: Double = 0.0)
@Serializable data class QualiView(val done: Boolean, val pos: Int = 0, val text: String = "", val laneColor: String = "")
@Serializable data class StandingRow(val pos: Int, val name: String, val car: String, val trait: String = "", val duels: String = "", val pts: Int = 0, val me: Boolean = false, val mate: Boolean = false)
@Serializable data class LogEntry(val track: String, val pos: Int)

@Serializable
data class ChampView(
    val active: Boolean = false,
    val quick: Boolean = false,
    val name: String = "",
    val race: Int = 0,
    val total: Int = 0,
    val money: Double = 0.0,
    val track: TrackView = TrackView(),
    val rain: Boolean = false,
    val forecast: String = "",
    val twoComp: Boolean = false,
    val night: Boolean = false,
    val dusk: Boolean = false,
    val laps: Int = 0,
    val minutes: Int = 0,
    val digital: Boolean = false,
    val notes: List<String> = emptyList(),
    val banter: Banter? = null,
    val sponsor: SponsorView? = null,
    val car: ChampCar? = null,
    val quali: QualiView? = null,
    val standings: List<StandingRow> = emptyList(),
    val team: String = "",
    val log: List<LogEntry> = emptyList(),
    val format: RoundFormat? = null,
    val upcoming: List<UpcomingRound> = emptyList(),
    val event: ChampEvent? = null,
    val nemesis: Nemesis? = null,
    val news: List<String> = emptyList(),
    val mods: List<String> = emptyList(),
)

@Serializable data class RoundFormat(val id: String = "", val label: String = "", val desc: String = "")
@Serializable data class UpcomingRound(val track: String = "", val format: String = "", val done: Boolean = false, val now: Boolean = false)
@Serializable data class ChampEvent(val title: String = "", val text: String = "", val a: String = "", val ad: String = "", val b: String = "", val bd: String = "")
@Serializable data class Nemesis(val name: String = "", val diff: Int = 0)
@Serializable data class ResultExtra(val label: String = "", val amount: Double = 0.0)

@Serializable data class MateResult(val name: String, val pos: Int, val prize: Double)
@Serializable data class SponsorResult(val name: String, val goal: String, val ok: Boolean, val pay: Double = 0.0)
@Serializable
data class ResultRow(
    val pos: Int, val name: String, val car: String, val color: String = "#888888", val me: Boolean = false,
    val total: Double = -1.0, val gap: Double = -1.0, val best: Double = 0.0, val fastest: Boolean = false,
    val sectors: List<Double> = emptyList(), val secColors: List<String> = emptyList(),
    val pts: Int = 0, val offs: Int = 0, val stops: Int = 0, val pen: Double = 0.0, val top: Int = 0,
    val tTotal: String = "", val tInt: String = "", val tLead: String = "", val tBest: String = "", val tAvg: String = "",
    val kmh: Int = 0, val lapsDone: Int = 0, val tSec: List<String> = emptyList(),
)
@Serializable
data class ResultView(
    val ok: Boolean = false, val clip: Boolean = false, val online: Boolean = false, val pos: Int = 0, val track: String = "", val prize: Double = 0.0, val replay: Boolean = false,
    val timed: Boolean = false, val laps: Int = 0, val money: Double = 0.0, val mate: MateResult? = null, val wages: Double = 0.0,
    val sponsor: SponsorResult? = null, val tyre: Double = 0.0, val braid: Double = 0.0, @kotlinx.serialization.SerialName("final") val isFinal: Boolean = false,
    val rows: List<ResultRow> = emptyList(),
    val extras: List<ResultExtra> = emptyList(),
    val dmg: Double = 0.0,
    val hits: Int = 0,
    val format: String = "",
    val notes: List<String> = emptyList(),
    val report: kotlinx.serialization.json.JsonElement? = null,
)

enum class NativeScreen(val key: String) {
    HOME("home"), DEALER("dealer"), GARAGE("garage"), SHOP("shop"), CHAMPS("champs"), CHAMP("champ"), RESULT("result"),
    PRACTICE("practice"), QUICK("quick"), SETTINGS("settings"), TEAM("team"), ACH("ach"), GALLERY("gallery"), DAILY("daily"),
    SPONSOR("sponsor"), QUALI("quali"), FINAL("final"), CUSTOM("custom"), SETUP("setup"), PILOT("pilot"), ONLINE("online");
    companion object { fun of(key: String) = entries.firstOrNull { it.key == key } }
}
