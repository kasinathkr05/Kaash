# Refresh

An app signed with a free Apple ID stops opening after 7 days. `refresh.py` signs Kaash again and installs it over the old copy, so the data stays.

```mermaid
flowchart TD
    timer([Every 2 hours]) --> days{Under 5 days left?}
    days -- no --> stop([Nothing to do])
    days -- yes --> reach{Phone reachable?}
    reach -- no --> warn[Try again later<br/>alert when under 3 days are left]
    reach -- yes --> copy1[Copy the data off the phone]
    copy1 --> build[Sign and build]
    build --> copy2[Copy the data once more]
    copy2 --> install[Install over the old app]
    install --> compare[Compare the data before and after]
```

## What it needs

- A Mac that is on and signed in, with Xcode signed in to your Apple ID
- The iPhone paired with that Mac, and on the same Wi-Fi or a cable
- One normal install from Xcode first

It keeps its files in `~/Library/Application Support/KaashRefresh`:

| Item | What it is |
|---|---|
| `project/` | A copy of the `ios/` folder. This is the version it installs |
| `state.json` | Your phone, team and app, in the shape of [state.example.json](state.example.json) |
| `data/` | The latest 15 copies of the phone's data |
| `force` | Create this empty file to install at the next run, whatever the date |

`state.json` and `data/` are personal. Never commit them.

## Start it every 2 hours

Fill in the paths and bundle ID in [refresh.example.plist](refresh.example.plist), save it in `~/Library/LaunchAgents/`, and load it:

```sh
launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.example.kaash.refresh.plist
```
