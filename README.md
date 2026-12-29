# Tech Cookie Circle

A learning-only community that works on phones and computers, in three sections:

- **Community**: people ask questions, share resources, vote up or down and reply to each other in threads. Moderators can review reports, delete posts and ban people.
- **Blog**: only admins write; everyone can read.
- **Learn**: a daily challenge with a streak, learning paths made of videos, quizzes, written lessons and labs, and a certificate for each finished path. One path, *Trending languages for the next 5 years*, covers ten languages and the compiler or toolchain that runs each (`js/lessons.js`).
- Polls, topics to follow, a private saved list, and badges on profiles.
- **Lab**: twenty guided hacking exercises on pretend computers that run entirely inside the visitor's browser, plus the **Open Range** — a simulated network of machines to hack through with real commands (scan, break in, capture flags and pivot from one box to the next).

Live at <https://sunildennisb7.github.io/tech-cookie-circle/>. Without Firebase settings in `js/config.js` it runs in
**demo mode**, where posts stay in one browser only.

## 1. Put it online for free (GitHub Pages)

1. The repository must be **public** for free hosting.
2. Open the repository on GitHub, then **Settings > Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, branch **main**, folder **/ (root)**, and save.
4. After a minute or two the page shows your address: `https://YOUR-NAME.github.io/REPOSITORY/`

## 2. Let people really talk to each other (Firebase free plan)

GitHub Pages only serves files, so accounts and posts are stored in Firebase.
Use the free **Spark** plan. It needs no payment card and stops at its daily limit instead of charging.

1. Go to <https://console.firebase.google.com> and create a project.
2. **Authentication > Sign-in method**: turn on **Google** and **Email/Password**.
3. **Authentication > Settings > Authorized domains**: add `YOUR-NAME.github.io`.
4. **Firestore Database**: create a database in **production mode**, in a location near your users (for India, Mumbai).
5. **Firestore Database > Rules**: replace everything with the contents of `firestore.rules`, then **Publish**. Do not skip this. These rules protect people's data. Do this again whenever `firestore.rules` changes.
6. **Project settings > Your apps**: add a **Web app** and copy its `firebaseConfig` values.
7. Paste them into `js/config.js` in place of `null`, and commit. These values are meant to be public.

### Make yourself the teacher and moderator

1. Join in the app, then open your user in **Firebase > Authentication** and copy the **User UID**.
2. In **Firestore Database**, start a collection called `admins` and add a document whose ID is that UID. It needs no fields.

You now have a Teacher badge, a Reports page, Delete and Ban buttons, and **Write an article** in the blog. Repeat this for anyone else who should be an admin; they get all of these powers.

## Change things

- Languages (English, Tinglish, Telugu, Hindi): `js/translations.js`. If you change any English text elsewhere, change it there too.
- Topics, rules and report reasons: `js/topics.js`
- Learning paths and their videos: `js/paths.js`. Quiz and daily questions: `js/questions.js`. Badges: `js/badges.js`.
- Ready-made articles: one file each in `content/blog`. After a change, run `npm run articles`. Until an admin chooses **Publish all** on the blog, everyone reads them straight from here. After that, the blog's own copies are shown and edited there.
- Lab exercises: `js/labs.js`. The practice terminal's commands are in `js/terminal.js`. Answers are in the public code, so the lab suits practice, not prizes.
- Open Range: the network and its machines are defined in `js/range.js` (no page code, so it can be unit-tested), and the page in `js/range-ui.js`. It is fully simulated — no real computer or network is ever touched, and nothing leaves the browser.
- Colours and fonts: the top of `css/style.css`
- The 3D cookie and its other shapes: `js/cookie3d.js`
- Other animations: `js/motion.js`, and "Motion" in `css/style.css`

## For developers

No build step. `npm start` serves the app at <http://127.0.0.1:8080>. Add `?demo` to use sample posts instead of the real database.

- `npm install`, then `npm run test:rules` tests the security rules (needs Java 11 or newer).
- `npm run test:articles` runs the programs in the articles and compares what they print.
- `npm run test:text` checks that every text has all its translations and that every lab can be solved.
- `node --test tests/range.test.js` plays the whole Open Range attack path and checks every flag can be captured. `node tests/range.cjs <dir>` does the same in a real browser.
- `tests/e2e.cjs`, `tests/sections.cjs`, `tests/features.cjs`, `tests/guides.cjs`, `tests/languages.cjs` and `tests/notifications.cjs` drive the pages in a browser.
- `npm run vendor` rebuilds the files in `vendor/` after a Firebase or Three.js update.
