#!/usr/bin/env node
"use strict";

/**
 * sarvesh-singh — GitHub Contribution Graph Artwork Generator
 * -------------------------------------------------------
 * Renders "SARVESH SINGH" as artwork on the GitHub contribution graph by
 * creating back-dated commits: one commit per lit pixel, each with the
 * author + committer date set to the exact day that pixel belongs to.
 *
 * Based on: "HACK GITHUB CONTRIBUTION GRAPH! (2026)" by Fenrir
 *            https://www.youtube.com/watch?v=LlkcvvGbs9I
 *            (which credits Akshay Saini's original 28-minute video)
 *
 * How the graph works
 * -------------------
 * The GitHub contribution graph is a grid: one COLUMN == one week,
 * one ROW == one day of the week. A single commit on a given day lights
 * up exactly one cell. So we render the name with a tiny 3x5 pixel font
 * and create one commit per lit pixel, back-dated to that cell's day.
 *
 * Usage
 * -----
 *   git clone https://github.com/sarveshsinghthakur/sarvesh-singh.git
 *   cd sarvesh-singh
 *   npm install
 *   node index.js            # dry run — prints the plan, pushes nothing
 *   node index.js --push     # creates the commits and pushes them
 *
 * Note: a repo must be PUBLIC (or "Show private contributions" enabled)
 * for the commits to show up on the profile graph.
 */

const jsonfile = require("jsonfile");
const moment = require("moment");
const simpleGit = require("simple-git");

const CONFIG = {
  authorName: "Sarvesh Singh",
  authorEmail: "sarvesh2589477@gmail.com",
  text: "SARVESH SINGH",
  // Sunday of the first graph column that the artwork occupies.
  // 2026-01-04 => the artwork renders entirely inside the 2026 calendar year
  // (column 0 = week of Sun 4 Jan 2026, last column = week of Sun 1 Nov 2026).
  firstColumnSunday: "2026-01-04",
  // Commits per lit pixel. 1 = lightest green, 4 = darkest green.
  density: 1,
  dataFile: "data.json",
  branch: "main",
  // Commit time (local clock) used for every pixel.
  hour: 12,
};

// 3x5 pixel font ("1" = lit cell). "I" and " " are 1 column wide.
const FONT = {
  A: ["010", "101", "111", "101", "101"],
  B: ["110", "101", "110", "101", "110"],
  C: ["011", "100", "100", "100", "011"],
  D: ["110", "101", "101", "101", "110"],
  E: ["111", "100", "110", "100", "111"],
  F: ["111", "100", "110", "100", "100"],
  G: ["011", "100", "101", "101", "011"],
  H: ["101", "101", "111", "101", "101"],
  I: ["1", "1", "1", "1", "1"],
  J: ["001", "001", "001", "101", "010"],
  K: ["101", "101", "110", "101", "101"],
  L: ["100", "100", "100", "100", "111"],
  M: ["101", "111", "111", "101", "101"],
  N: ["101", "110", "110", "011", "101"],
  O: ["010", "101", "101", "101", "010"],
  P: ["110", "101", "110", "100", "100"],
  Q: ["010", "101", "101", "011", "001"],
  R: ["110", "101", "110", "101", "101"],
  S: ["011", "100", "010", "001", "110"],
  T: ["111", "010", "010", "010", "010"],
  U: ["101", "101", "101", "101", "010"],
  V: ["101", "101", "101", "010", "010"],
  W: ["101", "101", "111", "111", "101"],
  X: ["101", "101", "010", "101", "101"],
  Y: ["101", "101", "010", "010", "010"],
  Z: ["111", "001", "010", "100", "111"],
  " ": ["00", "00", "00", "00", "00"],
};

const GLYPH_HEIGHT = 5;
const LETTER_GAP = 1; // blank columns between two letters
const DAY_OFFSET = 1; // row 0 of a glyph == Monday (Sunday is skipped)

/**
 * Turn CONFIG.text into a flat list of lit pixels.
 * Each pixel knows its graph column (week) and row (weekday).
 */
function buildPixels() {
  const pixels = [];
  let x = 0;

  for (const ch of CONFIG.text) {
    const glyph = FONT[ch];
    if (!glyph) throw new Error(`No glyph defined for "${ch}"`);
    const width = glyph[0].length;

    if (ch !== " ") {
      for (let row = 0; row < GLYPH_HEIGHT; row++) {
        for (let col = 0; col < width; col++) {
          if (glyph[row][col] === "1") {
            pixels.push({ column: x + col, row, char: ch });
          }
        }
      }
    }

    x += width;
    if (ch !== " ") x += LETTER_GAP;
  }

  const start = moment(CONFIG.firstColumnSunday, "YYYY-MM-DD").startOf("day");

  return pixels.map((p) => {
    const date = start
      .clone()
      .add(p.column, "weeks")
      .add(DAY_OFFSET + p.row, "days")
      .hour(CONFIG.hour)
      .minute(0)
      .second(0)
      .millisecond(0);

    return { ...p, date, iso: date.format() };
  });
}

async function main() {
  const shouldPush = process.argv.includes("--push");
  const pixels = buildPixels();
  const columns = pixels.reduce((max, p) => Math.max(max, p.column), 0) + 1;

  console.log(`Text      : "${CONFIG.text}"`);
  console.log(`Columns   : ${columns} weeks`);
  console.log(`Pixels    : ${pixels.length} commits`);
  console.log(`Date range: ${pixels[0].iso} -> ${pixels[pixels.length - 1].iso}`);

  if (!shouldPush) {
    console.log("\nDry run. Re-run with --push to create and push the commits.");
    return;
  }

  const git = simpleGit();
  if (!(await git.checkIsRepo())) {
    throw new Error("Not a git repository — clone the repo first.");
  }

  for (const p of pixels) {
    const day = p.date.format("YYYY-MM-DD");
    await jsonfile.writeFile(CONFIG.dataFile, {
      date: p.iso,
      char: p.char,
      column: p.column,
      weekday: p.date.format("dddd"),
    });

    await git.add([CONFIG.dataFile]);
    await git
      .env({ GIT_AUTHOR_DATE: p.iso, GIT_COMMITTER_DATE: p.iso })
      .commit(`art: ${p.char} @ ${day}`, {
        "--author": `${CONFIG.authorName} <${CONFIG.authorEmail}>`,
        "--date": p.iso,
      });
    await git.push("origin", CONFIG.branch);

    console.log(`pushed ${p.char} -> ${day}`);
  }

  console.log("\nDone — check https://github.com/sarveshsinghthakur");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
