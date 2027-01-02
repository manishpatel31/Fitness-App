package com.halfstep.app

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Test
import java.time.LocalDateTime

class TodayTest {
    private val page = JSONObject("""{"day":"2026-12-29","target":1700,"ate":600,"water":3,"waterGoal":8,"steps":4000,"stepGoal":5000}""")
    private fun o(s: String = "{}") = JSONObject(s)

    @Test fun day_starts_at_three() { assertEquals("2026-12-28", Today.day(LocalDateTime.parse("2026-12-29T02:59"))); assertEquals("2026-12-29", Today.day(LocalDateTime.parse("2026-12-29T03:00"))) }
    @Test fun glasses_from_the_widget_are_added() { val v = Today.view(page, o("""{"2026-12-29":2}"""), o(), "2026-12-29"); assertEquals(5, v.water); assertEquals(600, v.ate) }
    @Test fun a_new_day_is_empty_with_the_same_goals() { val v = Today.view(page, o("""{"2026-12-29":2,"2026-12-30":1}"""), o(), "2026-12-30"); assertEquals(1, v.water); assertEquals(0, v.ate); assertEquals(0, v.steps); assertEquals(1700, v.target) }
    @Test fun steps_only_go_up_and_only_for_the_day() { assertEquals(5200, Today.view(page, o(), o("""{"day":"2026-12-29","n":5200}"""), "2026-12-29").steps); assertEquals(4000, Today.view(page, o(), o("""{"day":"2026-12-28","n":9000}"""), "2026-12-29").steps) }
    @Test fun saved_glasses_are_taken_away_and_later_ones_stay() { assertEquals("""{"b":1}""", Today.minus(o("""{"a":2,"b":3}"""), o("""{"a":2,"b":2}""")).toString()) }
    @Test fun nothing_yet() = assertFalse(Today.view(o(), o(), o(), "2026-12-29").known)
}
