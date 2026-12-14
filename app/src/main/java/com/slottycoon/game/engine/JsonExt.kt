package com.slottycoon.game.engine

import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.doubleOrNull

/** Lectura cómoda de las respuestas JSON del motor (sin una clase por pantalla). */
fun JsonElement?.jGet(key: String): JsonElement? = (this as? JsonObject)?.get(key)?.takeIf { it !is JsonNull }
fun JsonElement?.jStr(key: String): String = (jGet(key) as? JsonPrimitive)?.contentOrNull ?: ""
fun JsonElement?.jDbl(key: String): Double = (jGet(key) as? JsonPrimitive)?.let { it.doubleOrNull ?: it.booleanOrNull?.let { b -> if (b) 1.0 else 0.0 } } ?: 0.0
fun JsonElement?.jInt(key: String): Int = jDbl(key).toInt()
fun JsonElement?.jBool(key: String): Boolean = (jGet(key) as? JsonPrimitive)?.let { it.booleanOrNull ?: (it.doubleOrNull?.let { d -> d != 0.0 }) } ?: false
fun JsonElement?.jArr(key: String): List<JsonElement> = (jGet(key) as? JsonArray) ?: emptyList()
fun JsonElement?.jList(): List<JsonElement> = (this as? JsonArray) ?: emptyList()
val JsonElement?.jText: String get() = (this as? JsonPrimitive)?.contentOrNull ?: ""
val JsonElement?.jNum: Double get() = (this as? JsonPrimitive)?.doubleOrNull ?: 0.0
fun JsonElement?.jInts(key: String): List<Int> = jArr(key).map { it.jNum.toInt() }
/** Puntos [[x,y],…] del dibujo de un circuito. */
fun JsonElement?.jPoints(key: String): List<List<Double>> = jArr(key).map { p -> p.jList().map { it.jNum } }
