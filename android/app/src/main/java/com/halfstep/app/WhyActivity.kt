package com.halfstep.app

import android.app.Activity
import android.os.Bundle
import android.util.TypedValue
import android.widget.ScrollView
import android.widget.TextView

/** Health Connect opens this from its permission screen, to explain why the app reads steps. */
class WhyActivity : Activity() {
    override fun onCreate(b: Bundle?) {
        super.onCreate(b)
        val pad = (24 * resources.displayMetrics.density).toInt()
        val t = TextView(this).apply {
            setPadding(pad, pad * 2, pad, pad); setTextSize(TypedValue.COMPLEX_UNIT_SP, 17f); setLineSpacing(0f, 1.25f); setTextColor(getColor(R.color.ink))
            text = "Halfstep and your steps\n\nHalfstep reads your daily step totals, so you do not have to type them. It reads steps only, and it never changes anything in Health Connect. If you use the home-screen widget, you can also let it read steps while the app is closed.\n\nThe totals are saved with your diary on this phone and, if you sign in, in your own private Firebase. Weekly step averages can be part of the summary sent to the AI coach when you ask it something. Nothing is sold or used for ads.\n\nYou can stop this at any time in Health Connect, under App permissions."
        }
        setContentView(ScrollView(this).apply { addView(t) })
    }
}
