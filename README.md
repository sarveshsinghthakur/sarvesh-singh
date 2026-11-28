# SARVESH SINGH — GitHub Contribution Graph Artwork

This repo renders the name **SARVESH SINGH** as artwork on the GitHub contribution
graph of [sarveshsinghthakur](https://github.com/sarveshsinghthakur) by creating
back-dated commits.

Based on the video **["HACK GITHUB CONTRIBUTION GRAPH! (2026)"](https://www.youtube.com/watch?v=LlkcvvGbs9I)**
by [Fenrir](https://github.com/fenrir2608) (full reference code: [`fenrir2608/goGreen`](https://github.com/fenrir2608/goGreen)),
which itself credits **Akshay Saini** for the original idea.

## How GitHub stores contributions

The contribution graph is a grid:

| axis | meaning |
| --- | --- |
| column | one **week** (Sunday → Saturday) |
| row | one **day of the week** |

One commit on a given day lights up exactly **one cell**. Therefore, to draw a
picture you:

1. render the picture into the grid (here: a 3×5 pixel font for the name), and
2. create one commit per lit cell, setting that commit's author/committer date
   to the day the cell represents.

That's the whole trick — GitHub stores the commit timestamp, so back-dating the
commit back-dates the contribution.

## The artwork

```
  # #   #   # #   # # #   # #   # # #     # #   #   # #   # #
  #   # # #   # #   #   #   # #   #       #   # #   # #   # #
    #   ###   ##   # ##   #   # # #        #   # #   ##   # #
  #   # # #   #   #  #   #   #   #        #   #  #   # #   # #
  ##   # #   #   #   ###   ##   # #       # #   #   #  #   # #
```

`SARVESH SINGH` — 47 columns wide (one column = one week), 5 rows tall
(Mon → Fri), **105 commits**.

## Run it yourself

```bash
git clone https://github.com/sarveshsinghthakur/sarvesh-singh.git
cd sarvesh-singh
npm install

node index.js          # dry run — print the plan, push nothing
node index.js --push   # create + push the back-dated commits
```

### Configure the artwork

Edit the `CONFIG` block at the top of `index.js`:

```js
const CONFIG = {
  authorName: "Sarvesh Singh",
  authorEmail: "sarvesh2589477@gmail.com",
  text: "SARVESH SINGH",       // any text supported by the FONT map
  firstColumnSunday: "2026-01-04", // first graph column used by the artwork
  density: 1,                  // commits per lit pixel (1 = lightest green)
  dataFile: "data.json",
  branch: "main",
  hour: 12,
};
```

### Notes / good practice

- Commit to a **dedicated repository** — don't pollute a real project.
- The repository must be **public**, or your profile must have
  **"Show private contributions"** enabled, otherwise nothing appears.
- Don't back-date into the **future**; GitHub ignores future-dated commits.
- Committing **one day at a time** (like this repo does) keeps the history
  readable and lets you re-run the script safely.

## How the commits are made

```js
await git.add(["data.json"]);
await git
  .env({ GIT_AUTHOR_DATE: p.iso, GIT_COMMITTER_DATE: p.iso })
  .commit(`art: ${p.char} @ ${day}`, {
    "--author": `${CONFIG.authorName} <${CONFIG.authorEmail}>`,
    "--date": p.iso,
  });
await git.push("origin", "main");
```

`GIT_AUTHOR_DATE` / `GIT_COMMITTER_DATE` are what actually move a commit on
the graph.

## Credits

- [Fenrir — HACK GITHUB CONTRIBUTION GRAPH! (2026)](https://www.youtube.com/watch?v=LlkcvvGbs9I)
- [fenrir2608/goGreen](https://github.com/fenrir2608/goGreen)
- Akshay Saini — original 28-minute video
