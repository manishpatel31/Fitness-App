package com.halfstep.app

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test
import java.time.LocalDateTime

class RemindersTest {
    private val all = (0..6).toSet()
    private fun next(t: String, d: Set<Int>, now: String) = Reminders.next(t, d, LocalDateTime.parse(now))?.toString()

    @Test fun later_today() = assertEquals("2026-12-28T21:00", next("21:00", all, "2026-12-28T20:59"))
    @Test fun the_same_minute_means_tomorrow() = assertEquals("2026-12-29T21:00", next("21:00", all, "2026-12-28T21:00"))
    @Test fun only_chosen_days() = assertEquals("2026-12-30T07:00", next("07:00", setOf(1, 3, 5), "2026-12-28T08:00"))   // Monday -> Wednesday
    @Test fun sunday_is_zero() = assertEquals("2027-01-03T07:00", next("07:00", setOf(0), "2026-12-28T08:00"))
    @Test fun one_day_a_week_comes_back() = assertEquals("2027-01-04T07:00", next("07:00", setOf(1), "2026-12-28T07:00"))
    @Test fun nothing_to_ring() { assertNull(next("07:00", emptySet(), "2026-12-28T08:00")); assertNull(next("7 am", all, "2026-12-28T08:00")) }
}
