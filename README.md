# Cookie Combo v6.1

Cookie Combo is a browser addon for Cookie Clicker. It forecasts Force the Hand of Fate (FtHoF), finds consecutive effects, rehearses singles, doubles and quads against your resources, and executes a sequence you approve. Frozen Cookies (FC) 2.0.0 is bundled with the addon.

## Install or update

1. For a repository installation, extract the release ZIP and place `cookie-combo-v6.1.js` at the root of the repository's `main` branch. Keep older versioned scripts available for existing bookmarks.
2. Create a browser bookmark and paste the following line into its URL field.
3. Open Cookie Clicker in the browser. When upgrading, reload the game tab before clicking the new bookmark. Confirm the panel title reads **Cookie Combo v6.1**.

```javascript
javascript:void(Game.LoadMod('https://cdn.jsdelivr.net/gh/Snapdrag0n13/cookie-combo@main/cookie-combo-v6.1.js'))
```

If the panel fails to appear, check the filename and branch in the bookmark and confirm the script has been uploaded. Fresh installs and FC startup need network access to load CDN dependencies. Once loaded, forecasting and rehearsal run locally. The addon checks for web game versions 2.031 and 2.058. The panel flags 2.058 as outside bundled FC's tested range.

## Run a planned double

1. Enable **Master**, **Combo finder**, and **Cast rehearsal**. Open **Frozen Cookies controls** and start bundled FC. For assisted queue advancement, enable FC auto-casting and leave your usual earning settings active.
2. Choose the effects and search depth (up to 1,000 casts), then **Find combos**. Select **Double** and a numbered **Start**. For Click Frenzy + Building Special, you can enable collection between casts before searching. For multi-effect Elder Frenzy searches, review the timing attached to each match.
3. Select **Pause FC at selected combo**. Watch the status for distance to target and mana readiness. At +0, FC holds the spell index while mana continues regenerating.
4. When ready to control the natural opener, select **Prepare combo**. FC yields golden-cookie collection. It also yields Godzamok and Golden switch actions when you assign those to Cookie Combo. Check the switch is off if waiting for a natural cookie. Use **Return control to FC** to abandon the prepared attempt.
5. After clicking the natural cookie you want, leave the numbered match selected and **Rehearse** with **Dry run** on. Check each cast, tower sale and rebuy, resource cost, and optional action. Enable tower sales and rebuys when the planned double requires them.
6. Enable **Live casts**, turn off **Dry run**, and select **Run rehearsed casts**. The addon rechecks the plan before casting. **Alt+Shift+X** turns Master off and cancels a queued run during its two-second countdown. Completed casts and trades are final.

## Controls and resources

- **Rehearsal details** contains mana thresholds and simulation assumptions. The main status shows the countdown or blocker. **Save details**, **Ten-cast forecast**, and **Action log** provide additional readings.
- **Quad casts** require the one-lump refill option. Sugar frenzy is a separate expenditure. Check all four predicted effects when a search specified only the first pair.
- **Collection timing** controls whether summoned cookies are collected between casts. Final collection is a separate option. The ten-second click burst yields to FC's active big-cookie click timers.
- **Godzamok** supports building quantities and rehearsed rebuys. FC purchase caps apply to FC purchases. Cookie Combo's own restore uses the quantity approved in rehearsal.
- **Pantheon and auras** can be configured under Combo actions. Review required worship swaps and the aura sacrifice. The chosen Pantheon lineup stays equipped after execution.
- **Golden switch** cleanup applies when Cookie Combo turns the switch on. It retries when funds are insufficient. A pre-existing active switch remains under the player's control.
- A successful matching run releases the FC spell hold. A blocked or aborted run can leave the hold armed for another rehearsal. Reloading clears the numbered hold.

## Credits and release history

Bundled Frozen Cookies is based on Icehawk78 and contributors' commit `4a64057708d4bf182b42889340393d7dcbf46440`. Cookie Combo and the bundled source carry the GNU GPL v3-or-later notice. See [LICENSE](LICENSE) and [v6.1 release notes](RELEASE-v6.1.md).
