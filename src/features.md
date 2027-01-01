# Feature files
`src/app.js` owns the shell, Today, Food and Settings. Each other feature is one file, `export default H => ({...})`:

- `tab: { id, label, view() }`: a tab. `off()`: true hides the tab. Ids `work`, `body`, `coach`, `prog` have a place in the tab order (and an icon of the same name). On a phone `body` is a part of Me (`H.meSeg(on)` draws the switch) and `coach` is the face in the top bar: a class `wide` in the menu is shown on a PC only.
- `actions: { name(button) }`: run by `data-a="name"` on any button. Names are shared, so start them with the feature name.
- `today(day)`: HTML added on Today below the calories. `first(day)`: above them, only for what cannot wait. `settings()`: a Settings card. `after(tab)`: runs after every render.
- `csv(day, add)`: more lines in the Excel export, `csvAll(rows)`: lines that belong to no day. `back()`: true when the phone's back button was used.
- parts, joined from all features: `foodTop()` (under the food search), `roadCard(day)`, `newsCard(day)`, `bodyCard()`, `labCard()`, `futureCard()`, `checkupCard()`, `journeyCard()`, `bodyTourCard()`.
- `todayLines(day)`: `{ key: { ic|pic|img, t, s, ready, btn, act } }`, one line for the short Today on a phone. `workoutLine(day)` does it for the workout.
- `doorCard(day)`, `lampScene(day)`: the evening door, and the lamps in the picture on Today.
- `sayCard(q, at)`: the card for one typed sentence (`src/say.js`), `platesLink(slot)`, `burnCard()` on Progress, `ladderCard()` on Workout. `H.rung`: the ladders inside the guided player. `H.bf()`: what his own weeks say about the burning formula, 1 is the formula.
- rings: `H.rings.push(() => [{ id, pri, time, days, title, text, done }])`. All of them together ring at most once a day (`oneRing` in `measure.js`), and the phone opens Today for them.
- `H.night.next()`: bed and alarm for tonight (`src/sleep.js`, minutes after noon), or null. `H.onUp`, `H.onNight(plan)`: called after "I am up" and "Good night".
- `H.asks()` is true while the way-back card asks something: then nothing else on Today asks. `H.playing()`: the folded part (stories, streak, ghost, games) is open.
- overrides: `workoutTile(day)`, `checkin(target)` (plain text), `searchFoot(query)`.

- the top of a page: `H.stage(back, inner, cls)`. `back` holds only what stands on that page's place, sky and land come from `src/vale.js`. Pages without a stage hide the land.
- a new thing to add gets a button in `src/plus.js`, a new card on Progress gets a `line(…)` in `src/progress.js`, so the phone page stays short.

`H` holds the helpers (see the `const H` line). Save with `H.save({ 'path.to.field': value })` for the open day or `H.store.main({...})`; the page redraws by itself.
Escape everything typed or fetched with `H.esc`. Hide calorie numbers when `H.noK()` is true (class `kc` does it).
New maps saved on a day or on main must also be listed in `MAPS` in `src/store.js`, so two devices merge entry by entry.
The 3D films open with `data-a="journey"` (`data-v`: a stop, such as `sahib` or `here`) and `data-a="bodytour"` (`data-v`: a part, such as `heart`). Class names inside a film start with `fm-`, `bt-` or `t-`, because `app.css` already uses short ones such as `.start`.
A toast lies under an open sheet and cannot be tapped there: show messages and Undo inside the sheet.

## Phone only (`src/phone.js`, `src/wake.js`)
- `H.acts(id)` gives the buttons for the ring with this id: `[{ t, say, data, kcal, arm }]`. `android.js` adds them to the plan. An older app ignores them. A new kind of button needs a case in `H.acts` and one in `fields()`, nothing in Kotlin.
- `H.post(busy)` gives the days and step counts for the postman, `H.postOpen()` opens what he brought.
- `H.heard(text)` takes words from elsewhere, `H.plus(text)` opens the plus with them, `H.listen(hint)` is the microphone or null.
- `H.wake`: `{ on(), night(early), at(), row(), can }`. Everything checks `app.wakePlan`, `app.inbox`, `app.listen` first, because the page is newer than the installed app.
