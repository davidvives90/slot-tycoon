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

enum class NativeScreen(val key: String) { DEALER("dealer"), GARAGE("garage");
    companion object { fun of(key: String) = entries.firstOrNull { it.key == key } }
}
