# Halfstep

A slow, safe weight-loss app for one person. Works offline and syncs through your own Firebase.

**Files the website needs:** `index.html` (the whole app), `sw.js` (offline), `manifest.json`, `icon-192.png`, `icon-512.png`. Everything else is source code and tests.

## 1. Put it online (GitHub website only)
1. Repository **Settings > General > Danger Zone > Change visibility > Public**. Free GitHub Pages needs this. Your health data is never in the repository.
2. **Settings > Pages > Source: Deploy from a branch**. Choose the branch with these files and `/ (root)`, then **Save**.
3. After a minute, open `https://<your-github-name>.github.io/Fitness-App/`. On the phone, use the browser menu > **Add to Home screen**.

The app works from here, saving on that device only. Do part 2 to sync phone and PC.

## 2. Turn on sync (Firebase, free Spark plan)
1. <https://console.firebase.google.com> > **Create a project** > name it `halfstep`. Analytics is not needed.
2. **Authentication > Get started > Google > Enable > Save**.
3. **Authentication > Settings > Authorised domains > Add domain**: `<your-github-name>.github.io`.
4. **Firestore Database > Create database** > location `asia-south1 (Mumbai)` > **production mode**.
5. Firestore **Rules** tab: replace everything with [`firestore.rules`](firestore.rules), put your own Gmail in place of `YOUR_EMAIL@gmail.com`, **Publish**. Change it only there. Do not save your Gmail in this repository.
6. **Project settings > General > Your apps > Web (`</>`)** > register `halfstep` (no hosting) > copy the `firebaseConfig` block.
7. In the app: **Settings > Account and backup > Connect Firebase**, paste, then **Sign in with Google**. Repeat this step on your other device.

The config is not a password. It only names the project; the rules keep the data yours. This copy already has its config in `src/config.js`, so step 7 is only **Sign in with Google**.

## 3. Turn on the coach (optional)
In the app: **Settings**, AI coach. Add at least one free key from Gemini, Groq or OpenRouter, on each device. Keys stay in that browser only. Never put a key in this repository.

## 4. The Android app
`Halfstep.apk` is all of Halfstep as a phone app. Download it on the phone from **Settings, Android app**. It adds:
- **Steps by themselves**, from Health Connect. It asks to read steps, and nothing else. Counting them for the widget while the app is closed is a separate yes.
- **Reminders that ring with the app closed**, and stay quiet when dinner or the workout is already logged.
- **A home-screen widget**: calories left, water with a one-tap **+**, and steps. Add it from **Settings, Android app**.
- **A barcode scanner** for packets (**Food, Scan**). In a browser you type the number instead.
- **Scale reports**: share the body report picture from the Dr Trust app to **Halfstep** in the share menu. The phone reads it itself (ML Kit, inside the app, no internet needed).
- **Lab reports**: share the PDF or a photo of it to **Halfstep** in the same way. A PDF that is only a photo of a page is read by the phone too.
- **Menus and food orders**: share a screenshot from a food app, or a photo of a printed menu in English, the same way. Halfstep finds the dishes and tells what fits today.
- **Buttons on the reminders** (1.5.0): log a usual dinner, a short workout, the small habit or "going to bed now" from the notification, with the app closed.
- **Kitchen alarm** (1.5.0): see *The kitchen alarm* below.
- **The postman** (1.5.0): one ring when counted steps have opened the next chapter or story. Only on days without another ring, unless it is asked for every day (**The Halfstep Times**, at the bottom of its page). It needs steps to be counted while the app is closed.
- **Words from other apps and several pictures at once** (1.5.0): share a text, and it lands in the plus. Share up to eight screenshots, and they are read as one long page.
- **A microphone** in the plus (1.5.0), using the voice typing of the phone.
- The phone's own Google sign-in, files saved to Downloads, voice, and the back button.

It shows the live website, so new versions of Halfstep arrive by themselves. A new APK is only needed when something in `android/` changes.

**Google sign-in needs one setup step, once.** Firebase console, **Project settings**, **Your apps**, **Add app**, **Android**:

| Field | Value |
|---|---|
| Package name | `com.halfstep.app` |
| SHA-1 | `F1:06:F9:04:D0:23:0A:AD:37:54:4F:70:BC:BC:5F:3D:78:1D:6E:6A` |

Tap **Register app**, then close the page. Skip the other steps there: `google-services.json` is not used.

**Making a new APK:** raise `versionCode` and `versionName` in `android/app/build.gradle.kts`, and `APK` in `src/android.js`. Run `npm run build`, then in `android/`:
```bash
HALFSTEP_KEY=/path/to/key.properties gradle assembleRelease
```
Copy `app/build/outputs/apk/release/app-release.apk` to `Halfstep.apk`. It needs JDK 17 or newer, the Android SDK (platform 36) and Gradle 8.14.

**The signing key is not in this repository, because the repository is public.** Keep it private and never lose it: Android only accepts an update signed with the same key, and Google sign-in is tied to it.

### The kitchen alarm
It rings until one chosen packet in the kitchen is scanned (`src/wake.js`, `Wake.kt`). It is in **Settings, Evening and morning**.
- Only the **Good night** tap sets it: for the hour of the plan, or seven and a half hours after the tap, whichever is later. One tap chooses the early hour anyway.
- It uses the alarm clock of Android (`setAlarmClock`) and the alarm loudness, also on silent. It starts soft and is full after a minute, rings 15 minutes, rests 5, three times in all. One snooze of 5 minutes.
- Three sums stop it after ten minutes, or at once when the scanner does not open within eight seconds or the phone was not unlocked since a restart. So it can always be stopped.
- While it rings, switching it off in the app does not stop it. After a restart in the night it is set again, before the first unlock.
- Until it has rung 14 times, the app asks to keep the phone's own alarm as well. **Try it** rings in 15 seconds, shows the sums after 20 more, and leaves tonight's alarm as it is.

**How taps travel:** a button on a notification writes one entry into the phone (`Inbox.kt`). The page fetches the entries, saves each into its own day, and only then tells the phone to forget them. Every entry has a fixed id, so nothing is saved twice. What an entry means is known only to `src/phone.js`.

## Packets and barcodes
A scan looks in your own dishes first, then in [Open Food Facts](https://world.openfoodfacts.org) (free, Open Database License). Only the barcode is sent. Volunteers type those numbers in, so the app compares them with the protein, carbs and fat, uses the higher one when they disagree, and adds the usual 10%. A packet that is not there goes into the food notebook. **Copy prompt** asks any AI about it, and pasting the answer links it to the barcode, so the next scan knows it.

## The look
The colours are at the top of `src/style.css`: two colourways, **Fresh** and **Violet**, each light and dark. The direction (flat blocks, bento tiles, one colour per habit, Outfit with Work Sans) was picked with the [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) design skill.

### One valley, the menu and the graph
- **One valley** (`src/vale.js`, `valley()` in `src/scene.js`): all pages stand on the same land. Changing the page walks the camera along it: far hills move little, near ones more. Only ready-made layers are shifted, nothing is drawn while it moves. The sky follows the clock, a tree is added for every five logged days, and the next place of the long walk stands on the far hills. With "reduce motion" the page simply changes.
- **Everything has one place** (`src/map.js`): one name, one page, and the words a person would search for. The menu has four pages, Today, Food, Move and **Me** (weight, scale reports, lab reports, goal date), and the plus. Coach and Settings are at the top of these pages. A row with an arrow opens a page, the arrow at the top or the phone's own back leads one step back. The search in Settings finds every feature, also with small mistakes ("shadi" finds the pause).
- **The plus** (`src/plus.js`) adds everything: one typed line ("2 roti, 1 dal, 3 glass pani"), a dish by name, or one tap for the usual meal, water, walk, weight, a packet, a menu, a workout or a report.
- **One graph to slide** (`src/timeline.js`): weight above, calories, steps, water or workout minutes below, each with its own scale. The line stays in place and the days move past it. Purple dots are scale reports, yellow ones lab reports. The dashed end is only a guess and is not shown while weight falls too fast. It lives in Me, "My weeks".
- **Today never moves** (`src/rooms.js`): the plate, one card "Now", five rows (water, steps, workout, weight, habit) that fill with colour, and three doors: "My book and stories", "Keep going", "Sleep and alarm". The card "Now" holds the one thing that fits this hour. Everything else that would like to ask waits behind it, and "Not now" counts for today. Questions of the day, offers and news all take this one seat, so nothing pushes the rows down.
- **What is new** (`src/fresh.js`): told once after a big update, later in Settings. It lists the old names with their new places (`MOVED` in `src/map.js`).

### Pictures and movement
- `src/pics.js` draws the Indian dishes as small SVGs and finds the right picture for a dish from its id, name or group. `src/pics-data.js` holds fruit, snacks and medals from [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) (© Microsoft Corporation, MIT licence). `tools/pics.mjs` makes that file again.
- `src/scene.js` draws the sky and walker, the thali, the mountain, the water, the coach and the tape body. `src/motion.js` animates from the old values to the new ones after each drawing. `src/alive.css` has the loops.
- `src/glass.css` has the glass and the spring. Real blur is used on the menu, and on a PC also on the top bar, sheets, messages and the panel that laps over each picture. Settings, Glass look turns it off.
- Loops use only `transform` and `opacity`, pause off screen, and are all off when the phone asks for less motion.

### Moving parts
Three small MIT libraries are bundled in: Motion (the 5 KB build, for springs), NumberFlow (rolling digits) and Bezier Easing (drawing curves). The rest is plain CSS and JavaScript in the spirit of dnd kit, Liquid Glass React, Animate UI, React Bits and Magic UI. No React. Licences are in `THIRD-PARTY.md`.
- `src/flow.js`: `spring()`, rolling digits for anything with `data-n`, and the chart line that draws itself. The real number is always in the page, the rolling one lies over it.
- `src/liquid.js`, `src/liquid.css`: the glass edges, the lean under a finger, the sliding choices. Settings, Bending glass, makes the bottom bar bend what is behind it (off at first, it needs a fast phone).
- Speed on a phone: only the bottom bar has real blur and the coloured background stands still. Blur is worked out again whenever anything behind it moves, so one moving layer under three blurred ones is the thing to avoid.
- `src/morph.js`: after a tap the page is compared with its last drawing and only the differences are changed, so pictures and charts are not painted again. While the page scrolls, the scenes hold still (`.hush`).
- `src/pics.js` finds a picture from the dish name. An AI answer can also say how a dish looks (`picture`): one of our names, or a shape with two colours, checked by `cleanPic`. A picture chosen in Edit dish wins over both.
- `src/sort.js`: drag a row by its handle, or use the arrow keys. Your order is kept in `fit.ord` and holds on other days too (`arrange` and `mergeOrder` in `src/moves.js`).
- `src/cheer.js`: one short celebration per goal per day. Eating less is never celebrated.
- With "reduce motion" on, all of this shows its end state at once.

### Touch, sound, fidgets and surprises
- `src/feel.js` makes every tone with Web Audio (no sound files) and asks the phone to buzz. `VOICE` in `src/app.js` says which button sounds like what. In the Android app the tones stop when the phone is on silent or vibrate.
- `src/play.js` holds the fidget box, the plate that spins and ten hidden surprises (`EGGS`). What was found is kept on the device only.
- `feast()` in `src/scene.js` lists the special days: fireworks at New Year and Diwali (add the next Diwali dates there), the tricolour on 26 January and 15 August.

### The long walk, the ghost and the shelf
- **The long walk** (`src/route.js`, `src/places.js`): every saved step moves you along a real route from Patna to Nainital, 21 places. Kilometres are steps × height × 0.414, road distances are rounded. It is worked out from the saved days each time, so it needs no storage of its own; only "already told" marks (`seen.pc_…`, `seen.sh_…`) are saved.
- **The ghost**: the same weekday one week ago (or the average of the last 7 days), spread evenly between 6:00 and 22:00. The app does not save steps by the hour, so its place during the day is an estimate; its total is real.
- **The shelf** (`src/shelf.js`): everyday things as heavy as the weight lost, by the 7-day average. Nothing is ever taken off it. With an eating disorder history there is no ghost and no shelf, and when weight falls too fast the next thing is not shown.

### My journey and the tour of my body (3D)
- **My journey** (Today, "Keep going", the walk page and every postcard: "Fly there in 3D"): scrolling flies a camera along the road from Patna to Nainital, with your own moments beside it. `src/moments.js` picks the moments from saved days (the first log, the best day, a comeback, the lowest average weight …) and never tells a gain or a gap as a failure. Nothing extra is saved.
- **Tour of my body** (Body, for scale and lab reports): the same way of flying, through a drawn glass body. `src/tour-data.js` puts the newest saved values at the part they are about. It is a drawing, not a picture of your body. When a value cannot wait, the lab page shows the doctor card instead of the tour.
- **How it is built**: `src/film/` with three.js is built into one extra file, `more/film-<hash>.js`, that is loaded only when a film is opened and then works offline. `engine.js` scrolls, smooths and lowers the quality when a phone is too slow; `world.js`, `sky.js` and `kit.js` draw the road; `body.js` and `sdf.js` draw the body; `air.js` makes the sound (off until you ask). `src/story.js` opens the screen and writes every word.
- **The still version**: with "reduce motion", on a phone without WebGL 2, or the first time without internet, the same story is a page of pictures and words.
- With an eating disorder history there is no weight in the journey and no scale values in the tour.

### The Halfstep Times
- **Five envelopes a day** (`src/news.js`, `src/press.js`), opened by steps: a health tip or health fact at 500, gossip at 1,500, a story chapter at 3,000, a surprise at 4,000 and a secret of the road at the step goal. With a goal under 5,000 they sit closer together. What a day brought is saved in that day (`news.a` to `news.e`, `news.ao` = opened), so all devices show the same.
- **A novel, one part a day** (`src/book.js`, `src/press.js`): opened at 40% of the step goal, at most 2,000 steps. The twelve free books are files in `books/`, made by `node tools/books.mjs <folder>` from Standard Ebooks. A day's part is saved as `news.n` (`dracula.4`) and `news.no`, so every book keeps its place.
- **Books of your own** (PDF, EPUB, TXT) are read on the device and kept in its own storage (IndexedDB `halfstep-books`). Only title, author and number of days are synced. Never add a book under copyright to this public repository.
- **The Sunday paper** is worked out from the seven days before it. It can be saved as a picture, which is drawn on the device. Weight and the race are left out with an eating disorder history.
- **The texts** are in `src/news-data.js`. Add new ones only at the end of a list. When stories or colony gossip run low and an AI key is saved, the coach writes more, at most once a day, and no personal data is sent for it. Facts and health pieces are never written by AI.

### The page Body report
- **A report from a smart scale** comes as a shared picture, a picture chosen in the app, or typed numbers. `android/.../WebActivity.kt` turns the picture into words with their places. `src/body.js` finds the 29 values, repairs a lost decimal point when the sums prove it, fills gaps, and marks what does not fit. Nothing is saved before **Save**. The picture is never uploaded or kept.
- **Each value** has a graph, what it is, what it means for you, how to change it, and tips (`src/body-data.js`). Ranges are shown only where independent sources agree. The screen is `src/scale.js`, the charts are in `src/charts.js`.
- **Insights** tell fat from muscle and water, and ignore changes smaller than the scale's own noise (`same` in `VALUES`). The calorie target never comes from the scale.
- The picture has no date, so the app asks for the day each time. One day holds one report. A second one for the same day replaces it only after a question, and a report can be moved to another day.
- Numbers are proven by each other: the sums, the BMR that is printed twice, and the body age with "5y older" and the own age. What cannot be proven or jumps far from the last report is marked.
- The coach sees the newest and the first report, unless **Share my scale report** is off in the coach settings. With an eating disorder history this part is left out.
- `test/report-words.json` holds the layout of a report with made-up numbers. Never put a real report in this public repository.

### Lab reports
Under **Body, Lab reports**. No fixed format: any blood or urine report in English.
- **Getting it in** (`src/labs.js`): a PDF is opened with pdf.js on the device (`openPdf`), with a password if it has one. A photo, or a PDF that is only a photo, is read by the phone's own text reader (Android app 1.4.0). Or the values are typed. Nothing is uploaded, and only values, day and an own name are saved: never the file, the name of a person or the name of the lab.
- **Reading** (`src/lab.js`, no network, no page): words with places become rows (also on a tilted or turned photo and with two tables side by side), a row becomes test, value, unit and range. `src/lab-data.js` knows 137 tests by their many names, their units and what is possible at all. A lost decimal point is put back and marked, sums are checked, a number that a photo did not show is asked for. Nothing is saved before **Save**.
- **AI for unclear rows** is asked first, shows exactly what is sent (only those rows), and may only move a decimal point, name a test from the list or say in one sentence what a test measures. Everything else in its answer is thrown away (`applyAi`).
- **The review** (`src/lab-look.js`): the range printed on the own report decides, a usual one is used only when none is printed. Values are looked at together (`stories`), tips use the last 30 days of the own log (`life`, `tips`), and values far out say "Call a doctor today" (`TODAY` in `src/lab-data.js`). The texts are in `src/lab-info.js`. It names no disease and changes no medicine. Keep it like that.
- **Over time**: other units are turned into one (`UNITS`), reports within 14 days count as one visit. Values are on the monthly check-up, in the Excel export and, only when **Share my lab values** is on, with the coach.
- `test/lab-words.json` and all other test reports are made up. Never put a real report in this public repository.
- **Where the facts come from:** ADA Standards of Care 2026 for sugar limits ([PMC12690183](https://pmc.ncbi.nlm.nih.gov/articles/PMC12690183)), [triglyceride levels](https://medlineplus.gov/ency/article/003493.htm) and [TSH](https://medlineplus.gov/ency/article/003684.htm) (MedlinePlus), [vitamin D](https://ods.od.nih.gov/factsheets/vitaminD-healthProfessional/) and [B12](https://ods.od.nih.gov/factsheets/VitaminB12-HealthProfessional/) (NIH), [too much vitamin D](https://www.merckmanuals.com/professional/nutritional-disorders/vitamin-deficiency%2C-dependency%2C-and-toxicity/vitamin-d-toxicity) (Merck Manual), [HDL](https://medlineplus.gov/ency/article/007810.htm) and [urine pH](https://medlineplus.gov/ency/article/003583.htm) (MedlinePlus), [iron](https://www.nhs.uk/conditions/iron-deficiency-anaemia/) (NHS), [fatty liver](https://niddk.nih.gov/health-information/liver-disease/nafld-nash/treatment) and the [Diabetes Prevention Program](https://www.niddk.nih.gov/about-niddk/research-areas/diabetes/diabetes-prevention-program-dpp) (NIDDK), [triglycerides and weight](https://www.health.harvard.edu/heart-health/taming-high-triglycerides) (Harvard), [hard exercise and liver values](https://pmc.ncbi.nlm.nih.gov/articles/PMC2291230). Ranges differ from lab to lab.

### What fits today
- **From words to dishes** (`src/menu.js`): the phone reads the words (nothing is uploaded), `readMenu` joins names that go over two lines, finds prices and amounts (`2 x`), skips headings and buttons, and `dishFor` looks for the dish. A dish it only half knows is marked "Looks like". 96 restaurant dishes are in `MORE`; home dishes count 20% more when they come from a restaurant. All have the 10% extra.
- **The verdict** (`fits`): fits, half fits, or a big one today. Never a word about good or bad food. The screen is `src/orders.js`. In a browser the names are typed or pasted.
- **Corrections** are saved in `menu.<name of the dish>` on main, and used the next time. `test/menu-words.json` holds what the phone read from made-up pictures.

### The detective, the time machine and the check-up
- **The case** (`src/case.js`) is part of the Sunday paper: the biggest step on the scale in the last week, suspects from the log (salt, late dinner, water, a big meal, steps, workout and more), and the guess of the reader first (`seen.case_<sunday>`). A good guess, not a proof. Left out with an eating disorder history.
- **The time machine** (`src/future.js`, `src/machine.js`) is on the page "Goal date" in Me. With 8 weigh-ins over three weeks it uses the real pace (`pace` in `src/measure.js`), before that the plan. It always shows a range, and never goes faster than the safety rules below.
- **The monthly check-up** (`src/checkup.js`, `src/doctor.js`) compares a month with the one before. The PDF and the picture are made on the device, without name or email.

## Safety rules in the code (`src/plan.js`)
- At most 500 kcal, 20% of what you burn, or 0.75% of body weight a week, whichever is gentlest. Never under 1,500 kcal (men) or 1,200 (women).
- No goal below BMI 20. At the goal, the target switches to keeping the weight.
- No calorie cut under 18, in pregnancy, with an eating-disorder history, or for diabetes, heart, kidney, liver or BP conditions until a doctor agrees.
- Missed or big days never change the next target. Losing too fast raises it.
- Workouts never include moves that clash with a saved injury, and get harder only after three comfortable sets and your yes.
- The coach cannot change targets. Danger signs get fixed advice (`src/safety.js`) before any AI is asked.
- Dish calories carry a 10% safety margin (`MARGIN` in `src/foods.js`).

## Data layout
`users/{uid}/app/main` holds profile, goals, dishes, usual meals, corrected restaurant dishes (`menu`), lab reports (`labs`) and the planned next blood test (`labNext`). `users/{uid}/days/{yyyy-mm-dd}` holds one day: food, water, weight, steps, walks, workouts, and `scale` (one body report). Steps are stored per source, so the Android app adds Health Connect data with `window.Halfstep.importHealth([{type:'steps', date, value, source:'healthconnect'}])`. Google Fit is not used.

## One habit, two doors, the way back
- `src/lamps.js` (pure) and `src/habit.js`: one sentence ("After dinner, I walk for 2 minutes"), one lamp on the path for every day it was done (`day.hab`), one gift after it (`news.g`, a story or gossip). Eating less can never be a habit.
- The workout has an evening door (his hour, `reminders.work`) and a morning door; both count the same. Before the first workout of a day he guesses how a minute will feel, after a minute he says how it was (`day.guess`).
- `src/slip.js` (pure) and `src/back.js`: two quiet days, a thin week or eight days without the scale bring one calm card for at most seven days. A pause (`main.holds`) keeps the streak and holds the weight target. Three silent days: one ring.
- Streak, level, habit, the 3D road, the pause and the small games are on one page: Today, "Keep going".

## Evening and morning
- `src/sleep.js` (pure) and `src/nights.js`: bed and alarm move 15 minutes earlier together, only after four good mornings, never under seven and a half hours in bed. The plan is worked out from the days (`day.slp`: `in`, `up`) and `main.sleep`, so nothing else has to be stored. A pause freezes it.
- **Close the day** fills gaps with his usual meals as a guess (`guess: 1` on the food entry; a day with a guess is never a full day, `fullDay` in `src/plan.js`) and ends with a small painting made from the day (`src/painting.js`).

## Smart food and body
- `src/say.js`: one sentence in the food search ("do roti aur dedh katori dal, 2 glass pani, 10 min walk, wajan 84") becomes many entries, without internet.
- `src/plates.js`: dinner ideas from his own past plates that fit what is left today, with one small swap. A proper meal always fits, also after a big day. The same file scales list dishes to his own katori (`main.kit`); old days and his own dishes stay.
- `src/burn.js`: what his body really burns, from 16 full days and 8 weigh-ins over three weeks (the first two weeks do not count). Mixed with the formula, never more than 12% away from it. The target moves by at most 100 kcal in two weeks, only when he says yes (`main.burn`), and every limit in `LIMITS` stays above it. When the scale stands still, `stuck` names the first honest reason.
- `src/ladder.js` and `src/rungs.js`: four strength ladders. Counts are saved in `workouts.{id}.reps`, the chosen rungs in `main.fit.lad`.

## Nothing gets lost
- A write the phone refuses (no room, storage closed) waits in `waiting` (`src/store.js`, with a copy in localStorage), is tried again every 15 seconds and goes to the cloud anyway. The top line says "Not saving" until it is stored.
- A change Firestore refuses for good is set aside (`meta.aside`), stays on the phone, and the other changes go up.
- One copy of the whole diary a day (`src/copies.js`): seven daily, eight weekly and twelve monthly places, packed, in a separate IndexedDB `halfstep-copies` and in `users/{uid}/safe/{place}`. **Settings, Your data, Go back in time** brings back what is missing or everything (`src/safe.js`). Before going back, the present is kept as its own copy.
- A new version that cannot start opens the last one that did (`?old=1`, kept by `sw.js`). A part that breaks is left out, the rest of the page works (`guard` in `src/app.js`).

## For development
```bash
npm install && npm run build && npm test
```
Browser tests: `node test/look.browser.cjs`, `test/play.browser.cjs`, `test/coach.browser.cjs`, `test/progress.browser.cjs`, `test/workouts.browser.cjs`, `test/flow.browser.cjs`, `test/road.browser.cjs`, `test/news.browser.cjs`, `test/body.browser.cjs`, `test/five.browser.cjs`, `test/safe.browser.cjs`, `test/habit.browser.cjs`, `test/sleep.browser.cjs`, `test/smart.browser.cjs`, `test/story.browser.cjs` (groups `1`, `2`, `3`), `test/valley.browser.cjs`, `test/phone.browser.cjs` (groups `1`, `2`, `3`) and `test/android.browser.cjs` need only Playwright. `test/home.browser.cjs` (groups `1` to `5`) holds the promises of the layout: nothing on Today moves, every feature opens from its one place, the search knows the words. `test/nav.cjs` finds the way to a page the way a person does, from `src/map.js`. `node test/browser.test.cjs` also needs the Firebase emulators (auth 9099, firestore 8085, project `demo-halfstep`, rules with `me@example.com`).
