# Architecture

Kaash is one page inside a native iPhone app. There is no server and no framework: the page is plain HTML, CSS and JavaScript, and the Swift side is one file.

| Part | File | Job |
|---|---|---|
| Page | `app/src.html` | The three pages, the sheets, the charts and all changes to the data |
| Rules | `app/rules.js` | Categories, the bank SMS reader, weekly figures, what to notify about |
| Bridge | `app/bridge.js` | Gives the page a small database interface backed by Swift |
| Native app | `ios/Kaash/KaashApp.swift` | Face ID, the data file, haptics, notifications, the Shortcuts action |

`rules.js` is built into the page between two markers. Swift reads the same text from the bundled page and runs it in JavaScriptCore, so there is only one copy of the rules.

## Saving an entry

```mermaid
sequenceDiagram
    actor You
    participant Page as Page (src.html)
    participant Bridge as bridge.js
    participant Swift as KaashApp.swift
    participant File as kaash.json

    You->>Page: Add ₹180, Food
    Page->>Page: Put the change in the outbox and redraw
    Page->>Bridge: update(month, change)
    Bridge->>Swift: save(all data as JSON)
    Swift->>File: Replace the file in one step
    Swift-->>Bridge: done
    Bridge-->>Page: Remove it from the outbox
    Swift->>Swift: Plan notifications again
```

The screen changes at once. If a save fails, the change stays in the outbox and is tried again. The file is always replaced in one step, so a crash leaves the last good copy.

## A payment from a bank SMS

```mermaid
flowchart TD
    sms[Bank SMS arrives] --> auto[Shortcuts automation runs<br/>Add bank SMS to Kaash]
    auto --> read{Has money<br/>already moved?}
    read -- "no: OTP, offer, due, failed" --> ignore[Ignored]
    read -- yes --> parse[Read amount, name and reference]
    parse --> guess[Choose a category<br/>your own earlier choice wins]
    guess --> inbox[(Inbox on the phone)]
    inbox --> note[Notification]
    inbox --> open[Page opens or is open]
    open --> same{Payment already added?}
    same -- yes --> skip[Skipped]
    same -- no --> added[Entry added, with undo]
```

The message text is never stored. iOS does not let apps read messages by themselves, so this works only after the automation is set up in the Shortcuts app.

## Data format

Everything is one JSON object. Months are separate documents, and entries are kept under their id.

```json
{
  "main": {
    "start": 0,
    "open": 15000,
    "budget": 20000,
    "caps": { "food": 3000 },
    "boxes": { "b17": { "d": "2026-12-11", "at": 1 } },
    "bills": { "l1": { "n": "Electricity", "amt": 900, "day": 22, "c": "bills", "from": "2026-12" } },
    "paid": { "2026-12": { "l1": "m202612-abc" } }
  },
  "m202612": {
    "items": {
      "m202612-abc": { "k": "out", "amt": 180, "c": "food", "n": "Lunch", "d": "2026-12-18", "at": 2 }
    }
  },
  "f202612": {
    "items": {
      "f202612-xyz": { "k": "fr", "amt": 2500, "w": "Poster design", "n": "Bakery", "d": "2026-12-14", "at": 3 }
    }
  }
}
```

| Field | Meaning |
|---|---|
| `start` | Money saved before the challenge |
| `open` | Bank balance before the first entry |
| `boxes` | Ticked savings boxes. `b17` is the 17th box, ₹340 |
| `paid` | The entry that paid each bill in a month |
| `k` | `in` for income, `out` for an expense, `fr` for freelance work |
| `w`, `n`, `x` | Type of freelance work, client and details, as typed |
| `st`, `by` | `todo` while the work is still to be delivered, and the day to deliver it |
| `due` | `1` while delivered work is not paid yet |
| `null` in place of an item | Removed |

The balance is `open` plus income minus expenses. The savings total is `start` plus the ticked boxes. Freelance income is the paid work in the `fYYYYMM` documents. The three never affect each other.

## Build

`npm run build` puts the icons and rules into `src.html`, embeds the font, adds the bridge and writes `ios/Kaash/index.html`. It stops with an error if the result still links to the network. The built file is committed so that Xcode needs nothing else.
