import test from "node:test";
import assert from "node:assert/strict";
import { parseScrapedTitle } from "./docClean";

test("normal titles pass through untouched", () => {
  assert.deepEqual(parseScrapedTitle("ปริมาณคาร์บอนของซากพืชร่วงหล่นในป่าชายเลน"), {
    title: "ปริมาณคาร์บอนของซากพืชร่วงหล่นในป่าชายเลน",
  });
});

test("KU Forest scraped title splits out year, authors, and trailing ประเภท:", () => {
  const parsed = parseScrapedTitle(
    "เตาผลิตถ่านชีวภาพด้วยวิธีการแยกสลายมวลชีวภาพด้วยความร้อน (2010) นักวิจัย: Dr.Orasa Suksawang, Associate Professor , ประเภท:",
  );
  assert.equal(parsed.title, "เตาผลิตถ่านชีวภาพด้วยวิธีการแยกสลายมวลชีวภาพด้วยความร้อน");
  assert.equal(parsed.year, "2010");
  assert.deepEqual(parsed.authors, ["Dr.Orasa Suksawang, Associate Professor"]);
  assert.equal(parsed.funding, undefined);
});

test("KU Forest multi-author and Doner/ผลงาน scraped titles parse cleanly", () => {
  const parsed = parseScrapedTitle(
    "(วิจัย/สิ่งประดิษฐ์) โครงการประกวด (2020) ผลงาน:นวัตกรรมแบตเตอรี่ นักวิจัย: ดร.ก , ดร.ข Doner:กระทรวงพลังงาน",
  );
  assert.equal(parsed.title, "(วิจัย/สิ่งประดิษฐ์) โครงการประกวด");
  assert.equal(parsed.year, "2020");
  assert.equal(parsed.work, "นวัตกรรมแบตเตอรี่");
  assert.deepEqual(parsed.authors, ["ดร.ก", "ดร.ข"]);
  assert.equal(parsed.funding, "กระทรวงพลังงาน");
});
