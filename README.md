<p align="center"><img src="assets/images/icon.png" width="96" alt=""></p>

# Leben in Deutschland

A free app to practise for the German **"Leben in Deutschland"** test and the **Einbürgerungstest** (naturalisation test). It runs on the **web, iOS and Android**, with no ads and no account.

| Platform | Get the app |
| --- | --- |
| **Web** | [lebenexamprep.de](https://lebenexamprep.de) |
| **iOS** (iPhone and iPad) | [App Store](https://apps.apple.com/de/app/leben/id6670170670) |
| **Android** | [Google Play](https://play.google.com/store/apps/details?id=com.de.leben) |

[![CI](https://github.com/aminnoura/leben-in-deutschland/actions/workflows/ci.yml/badge.svg)](https://github.com/aminnoura/leben-in-deutschland/actions/workflows/ci.yml)

> [!IMPORTANT]
> **This is not an official app.** It is a private project with no connection to BAMF or any other German authority. For official information, see [bamf.de](https://www.bamf.de).

<p align="center">
  <img src="docs/1-learn.png" width="24%" alt="A practice question in German with its English translation and the correct answer in green">
  <img src="docs/2-progress.png" width="24%" alt="The progress screen with an exam countdown, answer statistics and questions due for review">
  <img src="docs/3-exam.png" width="24%" alt="The result of a passed mock exam with 30 of 33 correct answers">
  <img src="docs/4-persian.png" width="24%" alt="The app in Persian, laid out right to left in dark mode">
</p>

## Features

- **All 460 questions:** 300 general ones and 10 for each of the 16 federal states, matching the BAMF catalogue of 7 May 2025.
- **Translations** below every question and answer: English, Persian, Arabic, Turkish, Russian and Ukrainian.
- **Mock exams** like the real test: 33 questions, 60 minutes, 17 correct answers to pass.
- **Smart review:** wrong answers come back straight away, correct ones after a few days.
- **A study plan:** set your exam date to get a countdown and a daily goal.
- **Help while learning:** read questions aloud, save them, or search by number or word.
- **Daily reminders** on iOS and Android.
- **Backup:** export your progress and import it on another device.
- **Seven app languages:** English, German, Persian, Arabic, Turkish, Russian and Ukrainian, with right-to-left layout and dark mode.

## Privacy

Your answers and progress stay on your device. The app has no account, ads or analytics. If you choose to suggest a better translation, your suggestion and the text it refers to are sent to the developer's server. The iOS and Android apps also check Expo's update service for new versions.

## Run it yourself

You need [Node.js](https://nodejs.org) 22 or newer. The app is built with [Expo](https://expo.dev) (SDK 58), React Native and TypeScript.

```bash
git clone https://github.com/aminnoura/leben-in-deutschland.git
cd leben-in-deutschland
npm ci
```

| Platform | Start | You also need |
| --- | --- | --- |
| **Web** | `npm run web` | A browser |
| **iOS** | `npm run ios` | A Mac with Xcode |
| **Android** | `npm run android` | Android Studio with an emulator or a connected device |

### Settings

Translation suggestions need a server address. Copy `.env.example` to `.env` and set it there:

| Variable | Purpose |
| --- | --- |
| `EXPO_PUBLIC_SUGGESTION_URL` | Receives suggestions as a JSON `POST` with `questionNumber`, `answerIndex`, `text` and `suggestion`. Without it, the suggest buttons are hidden. |

`EXPO_PUBLIC_` values are built into the app, so anyone can read them. Don't put secrets there.

### Question photos

Five questions show a placeholder instead of a photo, because the photos can't be shared here. [NOTICE.md](NOTICE.md) explains why and how to add them.

### Check your changes

```bash
npm run typecheck
npm test
```

The tests check that every question has four answers, exactly one correct answer, all translations and its image.

### Build for release

```bash
npm run build:web                                  # static website in dist/
npx eas-cli build --platform ios --profile production
npx eas-cli build --platform android --profile production
```

To publish your own version, first replace the name, icon, bundle ID, `owner`, EAS `projectId` and updates URL in `app.json`.

## Project structure

| Folder | Contents |
| --- | --- |
| `app/` | Screens: Learn, Progress, Exam, Settings, About |
| `components/` | Question card, first-run setup and shared UI |
| `assets/js/` | Questions, answers and translations (`comprehensive.js` is the general part, the other files are one per state) |
| `i18n/` | App texts in seven languages |
| `state/`, `utils/` | Saved progress, review schedule, study plan, reminders and backup |
| `__tests__/` | Tests for the questions, translations and study plan |

## Contributing

Found a wrong or awkward translation? Please [open an issue](https://github.com/aminnoura/leben-in-deutschland/issues) with the question number, or send a pull request. For a security problem, use [private reporting](https://github.com/aminnoura/leben-in-deutschland/security/advisories/new) instead.

## Licence

The code is available under the [MIT licence](LICENSE). It does not cover the official questions and images, or the app's name and icon. See [NOTICE.md](NOTICE.md).
