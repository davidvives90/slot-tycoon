package com.slottycoon.game.engine

import kotlinx.serialization.Serializable

@Serializable
data class CarClass(val id: String, val name: String)

@Serializable
data class CatalogCar(
    val id: Int,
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
    val used: Int = 0,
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
data class UpgradeItem(val id: String, val name: String, val desc: String, val level: Int, val max: Int, val cost: Double)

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
)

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
)

@Serializable
data class ChampSection(val title: String, val custom: Boolean = false, val champs: List<ChampInfo> = emptyList())

@Serializable
data class CurrentChamp(val id: String, val name: String, val race: Int, val total: Int)

@Serializable
data class ChampsState(val money: Double = 0.0, val season: Int = 1, val current: CurrentChamp? = null, val sections: List<ChampSection> = emptyList())

enum class NativeScreen(val key: String) { DEALER("dealer"), GARAGE("garage"), SHOP("shop"), CHAMPS("champs");
    companion object { fun of(key: String) = entries.firstOrNull { it.key == key } }
}
