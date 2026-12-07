# 🧩 The Case of the Absent Professor – Tech Fest

*A standalone, browser-based detective escape room for Manchester Metropolitan University Library.*

Five puzzles reveal the numbers needed to open Professor Al Beback's lockbox. The build is designed for a single player, but works just as well for a small group sharing one screen.

Original escape room design by **Mark Burgess**. Maintained by **David Haigh** ([@Git-Lister](https://github.com/Git-Lister)).

---

## 🚀 Quick start

The game is a static site. It must be served over HTTP because it loads `data/config.json` with `fetch()`.

```bash
python -m http.server 8000
```

Then open:

```text
http://localhost:8000
```

Opening `index.html` directly as a `file://` URL will not work.

---

## 🎮 How to play

1. Enter a name on the entry screen. There is no session code.
2. Read through the short story introduction.
3. Solve the five puzzles. Each solved puzzle adds its answer to the lockbox grid.
4. Work out the five-digit combination and enter it on the lockbox dials.
5. The completion screen shows a personalised **Detective Badge** with your name and completion time, a **Share Results** button, and a **Next Steps** section linking to:

   - the Virtual Library Tour
   - MMU Library Search
   - your Reading Lists

Progress is saved in the browser's `localStorage` under `absent_`. Refreshing the page resumes the saved game, including a completed lockbox. The reset control clears that saved progress and returns to the entry screen.

Nothing is sent to a server. The Share button uses the browser's native `navigator.share` API (or clipboard fallback) and does not transmit data anywhere.

---

## 🧠 Puzzles and configuration

Puzzle data lives in `data/config.json`. The array order is the display order, and puzzle IDs do not match that order.

| Display order | Puzzle | ID | Answer |
|---:|---|---:|---|
| 1 | Open All Hours | 4 | `247` |
| 2 | Check it, Return it, Laptop Locker it! | 1 | `158` |
| 3 | Library Layers | 2 | `1423` |
| 4 | Email Chain | 3 | `2022` |
| 5 | Reading List Roadmap | 5 | `6471` |

The lockbox target code is `78227`, stored directly in `data/config.json` as `targetCode`. It is **not** calculated at runtime. The lockbox does calculate the grid layout by mapping display order to the stored answer array; it does not derive the final code from the answers.

The third character of each answer in display order happens to produce `78227`:

```text
247 -> 7
158 -> 8
1423 -> 2
2022 -> 2
6471 -> 7
```

### Configuration notes

- Puzzles 1–3 intentionally hardcode their accepted answers in `js/puzzles.js` for this build. Changing `expectedAnswer` for those puzzles in `data/config.json` will not change what they accept. This is a known consistency issue for a later refactor.
- Puzzle 4 reads its expected answer from `data/config.json`.
- Puzzle 5 reads its expected answer from `data/config.json` and points to the Tech Fest Talis reading list (`63f6fcb5-c4be-4f42-bd5b-d10020a83fc4`).

---

## 📁 Project structure

```text
TheAbsentProfessor-TechFest/
├── index.html
├── css/
│   └── style.css
├── data/
│   └── config.json
├── js/
│   ├── app.js
│   ├── config.js
│   ├── storage.js
│   ├── puzzles.js
│   ├── lockbox.js
│   ├── audio.js
│   └── ambient.js
├── images/
├── prompts/
│   ├── tranche-01/
│   ├── tranche-02/
│   ├── tranche-03/
│   ├── tranche-04/
│   └── tranche-05/
├── favicon.png
├── LICENSE
└── README.md
```

There is no build step, package manager, framework, or automated test suite.

---

## ♿ Accessibility and display

- A high-contrast toggle is available in the game UI.
- The choice is stored separately in `localStorage` and survives a game reset.
- Puzzle modals and the story use the existing responsive layout in `css/style.css`.
- Mobile safe-area insets and scroll-locking are applied to modals and floating controls.

---

## 🌐 Deployment

Deploy the repository root as a static site. For GitHub Pages:

1. Push the event build to the agreed repository.
2. Open **Settings → Pages**.
3. Select the agreed branch and the `/ (root)` folder.
4. Verify the published URL on desktop and mobile.

---

## ⚖️ Licence

The **source code** in this repository is licensed under the **MIT License**. See the `LICENSE` file for the full text.

**MMU-specific content is not covered by the MIT License.** This includes, but is not limited to, the MMU logo (`images/mmu-logo.png`), the story text, puzzle narratives, and any branding or copy that identifies Manchester Metropolitan University. Those elements remain the property of the University and are provided for the purpose of this event build only. If you reuse the code structure, replace the MMU-specific content with your own.

This project is not an official MMU software release. It is an event build maintained by Library staff.

---

## 🙏 Credits

- Original game design: **Mark Burgess**, Academic Liaison Librarian, MMU Library
- Digital development and maintenance: **David Haigh**, Library Services and Discovery Adviser, MMU Library ([@Git-Lister](https://github.com/Git-Lister))

---

## Maintainers

- **David Haigh** — [@Git-Lister](https://github.com/Git-Lister)


