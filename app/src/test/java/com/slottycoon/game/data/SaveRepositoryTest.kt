package com.slottycoon.game.data

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class SaveRepositoryTest {
    @Test
    fun `una partida valida se resume bien`() {
        val json = """{"money":125400.5,"season":2,"owned":{"0":{},"12":{},"40":{}},"results":{"ini":1,"clapro":2,"tcr":1}}"""
        val r = SaveRepository.parse(json)
        assertTrue(r is SaveParseResult.Valid)
        assertEquals(SaveSummary(money = 125400, season = 2, cars = 3, titles = 2), (r as SaveParseResult.Valid).summary)
    }

    @Test
    fun `un archivo que no es partida se rechaza`() {
        assertEquals(SaveParseResult.Invalid, SaveRepository.parse("""{"hola":1}"""))
        assertEquals(SaveParseResult.Invalid, SaveRepository.parse("no es json"))
        assertEquals(SaveParseResult.Invalid, SaveRepository.parse("[1,2,3]"))
    }

    @Test
    fun `sin temporada se asume la primera`() {
        val r = SaveRepository.parse("""{"money":0,"owned":{}}""") as SaveParseResult.Valid
        assertEquals(1, r.summary.season)
    }
}
