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
7. In the app: **Settings > Connect Firebase**, paste, then **Sign in with Google**. Repeat this step on your other device.

The config is not a password. It only names the project; the rules keep the data yours. This copy already has its config in `src/config.js`, so step 7 is only **Sign in with Google**.

## 3. Turn on the coach (optional)
In the app: **Settings**, AI coach. Add at least one free key from Gemini, Groq or OpenRouter, on each device. Keys stay in that browser only. Never put a key in this repository.

## Safety rules in the code (`src/plan.js`)
- At most 500 kcal, 20% of what you burn, or 0.75% of body weight a week, whichever is gentlest. Never under 1,500 kcal (men) or 1,200 (women).
- No goal below BMI 20. At the goal, the target switches to keeping the weight.
- No calorie cut under 18, in pregnancy, with an eating-disorder history, or for diabetes, heart, kidney, liver or BP conditions until a doctor agrees.
- Missed or big days never change the next target. Losing too fast raises it.
- Workouts never include moves that clash with a saved injury, and get harder only after three comfortable sets and your yes.
- The coach cannot change targets. Danger signs get fixed advice (`src/safety.js`) before any AI is asked.
- Dish calories carry a 10% safety margin (`MARGIN` in `src/foods.js`).

## Data layout
`users/{uid}/app/main` holds profile, goals, dishes and usual meals. `users/{uid}/days/{yyyy-mm-dd}` holds one day: food, water, weight, steps, walks, workouts. Steps are stored per source, so a future Android app can add Health Connect data with `window.Halfstep.importHealth([{type:'steps', date, value, source:'healthconnect'}])`. Google Fit is not used.

## For development
```bash
npm install && npm run build && npm test
```
Browser tests: `node test/coach.browser.cjs`, `test/progress.browser.cjs` and `test/workouts.browser.cjs` need only Playwright. `node test/browser.test.cjs` also needs the Firebase emulators (auth 9099, firestore 8085, project `demo-halfstep`, rules with `me@example.com`).
