# AnkiKai

*Kai* is 改 (かい), Japanese for "amend" or "revise", as in 改善 (*kaizen*, improvement).

A userscript that makes studying on [AnkiWeb](https://ankiweb.net) smoother.

- **Enter always advances to the answer card.** Previously, this would fail if the button didn't have focus and would require awkward tabbing or using the mouse.
- **1 to 4 animate when answering the card** (Again, Hard, Good, Easy). An icon pops up to show which one you chose, so no more uncertainty.
- **Answer buttons are color-coded** like in the Anki mobile apps, instead of all being blue.

## Installing with Violentmonkey

1. Install [Violentmonkey](https://violentmonkey.github.io/) for your browser.
2. In Chrome, open `chrome://extensions`, click **Details** on Violentmonkey, and turn on **Allow User Scripts**.
   Without this, the script is installed but never runs.
3. Open [ankikai.user.js](https://raw.githubusercontent.com/bitspittle/ankikai/main/ankikai.user.js). Violentmonkey
   recognizes the file and shows an install page. Click **Confirm installation**.
4. Reload AnkiWeb and start studying.

Violentmonkey checks for new versions automatically. To check right away, open its dashboard and click the update
button on the script.
