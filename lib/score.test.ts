import assert from "node:assert/strict";
import { test } from "node:test";
import { CAST, cited, podium, readBoard, rivalOf, saveScore, toBoard } from "./score.ts";

const rows: [string, number][] = [["Zoe", 90000], ["Marc", 15000], ["Ines", 100]];

test("guests and characters are ranked together", () => {
  const board = toBoard(rows, "Marc");
  assert.deepEqual(board.pilots.slice(0, 5).map((p) => p.name), ["Zoe", "The bride", "Grandma", "Marc", "The groom"]);
  assert.equal(board.best, 15000);
  assert.equal(toBoard([], "Marc").best, null);
});

test("a guest further down still sees their own place", () => {
  assert.deepEqual(podium(toBoard(rows, "Ines").pilots).map((r) => r.rank), [1, 2, 3, 7, 8]);
  assert.deepEqual(podium(toBoard(rows, "Zoe").pilots).map((r) => r.rank), [1, 2, 3, 4, 5]);
});

test("a guest in the middle is shown between two neighbours", () => {
  const pilots = Array.from({ length: 12 }, (_, i) => ({ name: `P${i}`, score: 1200 - i * 100, ...(i === 6 && { you: true }) }));
  assert.deepEqual(podium(pilots).map((r) => r.rank), [1, 2, 6, 7, 8]);
});

test("only the best flight of each name is kept, with or without storage", () => {
  assert.equal(readBoard("Zoe").best, null);
  assert.equal(saveScore("Zoe", 500).best, 500);
  assert.equal(saveScore("Zoe", 200).best, 500);
  const board = saveScore("Marc", CAST[0].score);
  // Level with a character: ahead of it.
  assert.ok(board.pilots[0].you);
  assert.equal(board.pilots.length, CAST.length + 2);
});

test("the next rival is the closest one above", () => {
  const { pilots } = toBoard(rows, "Marc");
  assert.equal(rivalOf(pilots, 0)!.name, "Ines");
  assert.equal(rivalOf(pilots, 89999)!.name, "Zoe");
  assert.equal(rivalOf(pilots, 9e6), undefined);
});

test("characters read well in the middle of a sentence", () => {
  assert.equal(cited(CAST[0]), "the bride");
  assert.equal(cited({ name: "The Rock", score: 1 }), "The Rock");
});
