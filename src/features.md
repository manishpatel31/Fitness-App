# Feature files
`src/map.js` says where everything lives: one name, one place, other words for the search. `src/rooms.js` draws the frame: the bar at the top, Today, the pages behind its rows, the search in Settings. `src/app.js` owns the shell, Food and Settings. Each other feature is one file, `export default H => ({...})`:

Rules of the house: nothing on Today moves (`test/home.browser.cjs` measures it at five times of day). A row with an arrow opens a page, a plus or a pill logs. A new thing gets a line in `map.js` and a row on the page it belongs to, never a new card on Today.

- `tab: { id, label, view() }`: a page of the menu (`work`, `prog`) or one that lies on top (`body`, `coach`).
- `rooms: { id() }`: the page behind a row. The id is the one in `map.js`; the bar at the top takes the name and the arrow back from there. Open it with `data-a="go" data-v="id"`.
- `now(day)`: what this feature would like to ask, or null: `{ id, at, k, pic, t, s, b: [action, label, attributes], alt: [...] }`. There is one seat on Today. The smallest `at` sits there, the rest waits; "Not now" counts for today. `nowNo(id)` hears about it. Below 20: cannot wait. 20: the meal of this hour. 60 to 80: offers.
- `actions: { name(button) }`: run by `data-a="name"` on any button. Names are shared, so start them with the feature name.
- `after(tab)`: runs after every render. `csv(day, add)`: more lines in the Excel export, `csvAll(rows)`: lines that belong to no day. `back()`: true when the phone's back button was used.
- the one line under a name: `bookLine`, `nightLine`, `walkLine`, `strongLine`, `scaleLine`, `labLine`, `pdfLine`, `noteLine`, `eggLine`. They tell a state, they do not advertise.
- cards a page asks for with `H.part(name)`: `habitCard`, `journeyCard`, `shelfCard`, `daysCard`, `remindCards`, `weekReview`, `bodyTourCard`, `newCards`.
- pieces: `H.to(id, icon, line, hue)` a row that opens a page, `H.list(rows, title)` a card of rows, `H.lane(...)` one thing of the day that fills with its colour, `H.pill`, `H.plusTo`, `H.tick`.
- `sayCard(q, at)`: the card for one typed sentence (`src/say.js`). `H.rung`: the ladders inside the guided player. `H.bf()`: what his own weeks say about the burning formula, 1 is the formula.
- rings: `H.rings.push(() => [{ id, pri, time, days, title, text, done }])`. All of them together ring at most once a day (`oneRing` in `measure.js`), and the phone opens Today for them.
- `H.night.next()`: bed and alarm for tonight (`src/sleep.js`, minutes after noon), or null. `H.onUp`, `H.onNight(plan)`: called after "I am up" and "Good night".
- `H.asks()` is true while the way-back card asks something: then nothing else on Today asks.
- overrides: `checkin(target)` (plain text), `workoutSay(default, day)`, `searchFoot(query)`.
- the top of a page: `H.stage(back, inner, cls)`. `back` holds only what stands on that page's place, sky and land come from `src/vale.js`. Pages without a stage hide the land.
- a new thing to log gets a button in `src/plus.js`.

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
