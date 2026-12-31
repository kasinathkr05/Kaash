<p align="center">
  <img src="docs/images/icon.png" width="112" alt="Kaash app icon">
</p>

<h1 align="center">Kaash</h1>

<p align="center">
  A private expense tracker and savings challenge for iPhone.<br>
  No account, no server, no ads. Everything stays on the phone.
</p>

<p align="center">
  <a href="https://github.com/kasinathkr05/Kaash/actions/workflows/tests.yml"><img src="https://github.com/kasinathkr05/Kaash/actions/workflows/tests.yml/badge.svg" alt="Tests"></a>
  <a href="https://github.com/kasinathkr05/Kaash/actions/workflows/ios.yml"><img src="https://github.com/kasinathkr05/Kaash/actions/workflows/ios.yml/badge.svg" alt="iOS build"></a>
  <img src="https://img.shields.io/badge/iOS-16%2B-0d4631" alt="iOS 16 or later">
  <img src="https://img.shields.io/badge/Swift-5-f05138" alt="Swift 5">
</p>

<p align="center">
  <img src="docs/images/preview.png" alt="Home, savings and monthly pages in the light and dark themes">
</p>

<p align="center"><sub>All amounts in the pictures are made-up sample data.</sub></p>

## Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [How it works](#how-it-works)
- [Getting started](#getting-started)
- [Project structure](#project-structure)
- [Tests](#tests)
- [Privacy](#privacy)
- [Author](#author)
- [Credits](#credits)

## Features

**Every day**
- Total balance at the top, with an eye button that hides every amount
- Add an expense or income in a few taps, with 18 expense categories
- The category is chosen from the note or shop name, and the app remembers your corrections
- Swipe an entry left to delete it, with undo

**Every month**
- Spending by month, by day and by category, compared with the month before
- A monthly budget and a limit for each category, with alerts at 80% and 100%
- Bills with a due day and a reminder, marked as paid in one tap
- A spending summary every Sunday evening

**Savings challenge**
- 94 boxes from ₹20 to ₹1,880, ticked in any order, plus final boxes that bring the total to exactly ₹1,00,000
- Checkpoints that show how little is left until the next one
- Kept fully apart from the bank balance

**Freelance work**
- Work to deliver, sorted by delivery day, with who gave it, the details and the price
- Tick a job when it is delivered, and it waits for its payment
- A filter for each client, and a reminder the day before delivery
- What each month brought in, compared with the month before, and the year so far
- Any type of work you type, offered again the next time, with a total for each type
- Work that is not paid yet, marked as paid in one tap
- Kept apart from the bank balance, so nothing is counted twice

**On the iPhone**
- Face ID lock, with the iPhone passcode as a fallback
- Adds payments from bank SMS through an automation in the Shortcuts app
- Light and dark themes that follow the iPhone, and haptics
- Full backup and restore to a file, and CSV export

## Screenshots

| Home | Savings | Monthly | Freelance work | Freelance income | Add an entry |
|:---:|:---:|:---:|:---:|:---:|:---:|
| ![Home, dark](docs/images/home-dark.png) | ![Savings, dark](docs/images/savings-dark.png) | ![Monthly, dark](docs/images/monthly-dark.png) | ![Work, dark](docs/images/work-dark.png) | ![Freelance, dark](docs/images/freelance-dark.png) | ![Add, dark](docs/images/add-dark.png) |
| ![Home, light](docs/images/home-light.png) | ![Savings, light](docs/images/savings-light.png) | ![Monthly, light](docs/images/monthly-light.png) | ![Work, light](docs/images/work-light.png) | ![Freelance, light](docs/images/freelance-light.png) | ![Add, light](docs/images/add-light.png) |

## How it works

### Using the app

```mermaid
flowchart TD
    open([Open Kaash]) --> lock{Face ID or passcode}
    lock -- not recognised --> lock
    lock -- unlocked --> home[Home<br/>balance, today, this week, bills]

    home --> add[Add income or expense]
    add --> cat[Category suggested<br/>from the note]
    cat --> save[(Saved on the phone)]

    home --> monthly[Monthly<br/>charts, budget, categories]
    home --> savings[Savings<br/>tick a box]
    savings --> save
    home --> free[Freelance<br/>work to deliver, income]
    free --> save

    sms[Bank SMS arrives] --> shortcut[Shortcuts automation]
    shortcut --> inbox[(Waits on the phone)]
    inbox -- next time Kaash opens --> home

    save --> check{Budget at 80%<br/>or bill due?}
    check -- yes --> alert[Notification]
```

### Inside the app

Kaash is a small native app around one page. Swift handles what needs the iPhone (Face ID, storage, haptics, notifications, Shortcuts) and the page draws everything else. The rules for categories, bank messages and budgets live in one file that both sides run.

```mermaid
flowchart LR
    subgraph phone[iPhone app]
        subgraph web[Page in a WKWebView]
            ui[src.html<br/>pages and sheets]
            bridge[bridge.js]
            rules[rules.js]
        end
        subgraph swift[KaashApp.swift]
            lockv[LockView<br/>Face ID]
            store[Store]
            intent[AddBankMessage<br/>Shortcuts action]
            plan[Plan<br/>notifications]
        end
        file[(kaash.json)]
    end

    ui <--> bridge
    ui --> rules
    bridge <--> store
    store <--> file
    intent --> rules
    plan --> rules
    store --> plan
```

More detail, including the data format and the SMS flow, is in [docs/architecture.md](docs/architecture.md).

## Getting started

You need a Mac with Xcode 15 or later, an iPhone with iOS 16 or later, and an Apple ID. A free Apple ID works.

```sh
git clone https://github.com/kasinathkr05/Kaash.git
cd Kaash
cp ios/Config/Local.example.xcconfig ios/Config/Local.xcconfig
```

1. Put your team ID and your own bundle ID in `ios/Config/Local.xcconfig`. Git ignores this file.
2. Open `ios/Kaash.xcodeproj` in Xcode.
3. Connect the iPhone, choose it as the destination and press **Run**.

The built page is already in the repository, so Node.js is only needed to change it:

```sh
npm install
npm run build
```

> [!IMPORTANT]
> With a free Apple ID, an installed app stops opening after 7 days. Install it again **over the top** to continue. Deleting the app deletes its data. [tools/refresh](tools/refresh) can renew it over Wi-Fi from a Mac.

## Project structure

```
app/                  The page
  src.html            Pages, styles and behaviour
  rules.js            Categories, SMS reader, budgets, weekly summary
  bridge.js           Connects the page to Swift
  build.mjs           Builds the page into ios/Kaash/index.html
ios/                  Xcode project
  Kaash/KaashApp.swift
  Config/             Build settings, and your private signing settings
tests/                Browser and rule tests
tools/
  refresh/            Renews a free-account install over Wi-Fi
  screenshots.mjs     Takes the pictures above with sample data
  icon.mjs            Draws the app icon
docs/                 Architecture and images
```

## Tests

```sh
npx playwright install chromium   # once
npm run build
npm test                          # everything, about a minute
npm test -- sms week              # only some
```

The tests open the built page in Chromium with a stand-in for the Swift side. They cover amounts and saving, backup and restore, the SMS reader, notifications, touch gestures, freelance work and income, text contrast, and that both themes share one layout. Face ID, real haptics and the Shortcuts action need a real iPhone.

## Privacy

- Entries are stored in one file inside the app on the phone. The app makes no network requests.
- The text of a bank SMS is read and then thrown away. Only the amount, name, date and reference are kept.
- This repository holds code only. Backups, exported data and signing settings are ignored by git.

## Author

Designed and made by [Kasinath KR](https://github.com/kasinathkr05).

## Credits

Icons by [Lucide](https://lucide.dev) and the [Anek Latin](https://github.com/EkType/Anek) typeface by Ek Type. Licences are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
