package com.halfstep.app

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class FeelTest {
    @Test fun everyBuzzIsShortAndWellFormed() {
        for (k in listOf("tick", "click", "heavy", "double", "win", "no")) {
            val (t, p) = Feel.pattern(k)!!
            assertEquals(k, t.size, p.size); assertTrue(k, t.sum() < 400); assertTrue(k, p.all { it in 0..255 }); assertTrue(k, p.filterIndexed { i, _ -> i % 2 == 0 }.all { it == 0 })
        }
    }
    @Test fun unknownNamesDoNothing() = assertNull(Feel.pattern("rm -rf"))
}
