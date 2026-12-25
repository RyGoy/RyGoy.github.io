# Flash cards

The debit and credit game at `/accounting/flashcards/`. Each card describes a transaction, and the player marks which accounts to debit and to credit.

## How it's made

- **Decks** are YAML files in `data/flashcards/`: 312 cards in all. How to write one: [Writing flash card decks](../flashcards.md).
- **The template checks every deck at build time** (`layouts/_default/flashcards.html`): missing fields, an account on both sides, a story card without an amount. A bad deck stops the build and names the card.
- **The game runs in the browser** (`static/js/flashcards.js`). The template embeds the decks as JSON, and the script deals them.

## For beginners

- **[Start Here: Debits and Credits](https://thetenderforlaw.com/accounting/start-here/)** (`content/accounting/start-here.md`) explains the idea in five minutes: what the stand has equals what it owes plus Mia's stake. It is careful that Mia, the equity holder, has a claim on the stand, not title to its things.
- **The game opens on Mia's Lemonade Stand** (`data/flashcards/0-lemonade-stand.yaml`), a story deck: its cards are played in order, and *the stand's books* under the card write each answer in and show the two sides still match. Then it moves on to the company decks.

## Progress

- **The card:** each account has a Debit and a Credit button at least 48px tall (`.fc-pick`, a checkbox under the label), and the answer so far is written beside **Check answer**, which stays at the foot of the screen. After an answer the verdict comes above the accounts. A− and A+ set `--fc-size`, which scales the whole game. There is no timer.
- **The sabers:** debit's lights on the left and credit's on the right as accounts are chosen. A right answer crosses them; after a wrong one they flicker and settle on the right accounts (`sabers()`, `.fc-duel`). The same is always said in words, and reduced motion shows still blades. Sounds are made in the browser and are off until asked for.
- **The scene:** behind the sabers is a backdrop for the reader's Allegiance: a throne room (Force), walkers in the snow (Trooper), two suns over the desert (Hunter). The deck's name shows as an episode, a droid says a line (`LINES`; it never hints at an answer), a ship moves one stop for each card, and a medal lights for each deck finished. The cards take the Allegiance's colours. It is all drawn in `layouts/partials/flashcards-scene.html` and styled in `static/css/flashcards-scene.css`; it is decoration, hidden from screen readers, and anything it shows is also in words.
- **Ranks:** counted from the decks finished, in the words of the reader's Allegiance (`RANKS`): Youngling to Master (Force), Cadet to Commander (Trooper), a growing bounty (Hunter). Nothing new is stored for them. Text size and sound are kept under `ttfl-flashcards-look`.
- **In the browser:** progress is kept in `localStorage` (key `ttfl-flashcards`): where the player is in each deck, each deck's best score, and each card's last answer. **Practise my mistakes** deals the cards last answered wrong.
- **What a rename resets:** a deck is known by its file name, and a card by its deck and prompt. Renaming a deck file or rewording a prompt starts it afresh for everyone. Rewording an explanation doesn't.
- **On every device:** a player who signs in with Telegram keeps their progress in their account too. See [Flash card accounts](flash-card-accounts.md).

## Connected

- [Library](library.md): the accounting subject it belongs to.
- [Flash card accounts](flash-card-accounts.md): keeping progress across devices.
- [Content model](content-model.md): `data/flashcards/`.

Details: [Writing flash card decks](../flashcards.md).
