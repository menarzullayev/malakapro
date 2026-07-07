import { test } from "node:test";
import assert from "node:assert";
import {
  signPayload,
  makeToken,
  verifyToken,
} from "../dist/storage/signing.js";

const SECRET = "test-secret-12345";
const ID = "file-abc-uuid";

// ─────────────── signPayload ───────────────
test("signPayload: deterministik (bir xil kirish → bir xil imzo)", () => {
  const a = signPayload(ID, 1000, SECRET);
  const b = signPayload(ID, 1000, SECRET);
  assert.equal(a, b);
  assert.ok(a.length > 0);
});

test("signPayload: id o'zgarsa imzo o'zgaradi", () => {
  assert.notEqual(signPayload(ID, 1000, SECRET), signPayload("boshqa-id", 1000, SECRET));
});

test("signPayload: expiry o'zgarsa imzo o'zgaradi", () => {
  assert.notEqual(signPayload(ID, 1000, SECRET), signPayload(ID, 2000, SECRET));
});

test("signPayload: secret o'zgarsa imzo o'zgaradi", () => {
  assert.notEqual(signPayload(ID, 1000, SECRET), signPayload(ID, 1000, "boshqa-secret"));
});

// ─────────────── makeToken / verifyToken ───────────────
test("makeToken → verifyToken: haqiqiy token qabul qilinadi", () => {
  const now = 1_000_000_000_000; // ms
  const token = makeToken(ID, SECRET, 300, now);
  assert.ok(verifyToken(ID, token, SECRET, now));
});

test("verifyToken: eskirgan token rad etiladi", () => {
  const now = 1_000_000_000_000;
  const token = makeToken(ID, SECRET, 300, now); // expiry = now/1000 + 300
  // 301 soniya keyin — muddat o'tgan
  const later = now + 301 * 1000;
  assert.equal(verifyToken(ID, token, SECRET, later), false);
});

test("verifyToken: muddat chegarasida (TTL ichida) qabul qilinadi", () => {
  const now = 1_000_000_000_000;
  const token = makeToken(ID, SECRET, 300, now);
  const later = now + 299 * 1000; // hali muddat o'tmagan
  assert.ok(verifyToken(ID, token, SECRET, later));
});

test("verifyToken: boshqa fayl id bilan rad etiladi (imzo mos emas)", () => {
  const now = 1_000_000_000_000;
  const token = makeToken(ID, SECRET, 300, now);
  assert.equal(verifyToken("boshqa-file-id", token, SECRET, now), false);
});

test("verifyToken: buzilgan secret bilan rad etiladi", () => {
  const now = 1_000_000_000_000;
  const token = makeToken(ID, SECRET, 300, now);
  assert.equal(verifyToken(ID, token, "notogri-secret", now), false);
});

test("verifyToken: buzilgan imzo (tampered) rad etiladi", () => {
  const now = 1_000_000_000_000;
  const token = makeToken(ID, SECRET, 300, now);
  const [expiry] = token.split(".");
  const tampered = `${expiry}.AAAABBBBCCCCDDDD`;
  assert.equal(verifyToken(ID, tampered, SECRET, now), false);
});

test("verifyToken: buzilgan expiry (imzo endi mos emas) rad etiladi", () => {
  const now = 1_000_000_000_000;
  const token = makeToken(ID, SECRET, 300, now);
  const sig = token.slice(token.indexOf(".") + 1);
  const forged = `${Math.floor(now / 1000) + 99999}.${sig}`;
  assert.equal(verifyToken(ID, forged, SECRET, now), false);
});

test("verifyToken: format noto'g'ri (nuqta yo'q) rad etiladi", () => {
  assert.equal(verifyToken(ID, "notoken", SECRET, Date.now()), false);
  assert.equal(verifyToken(ID, "", SECRET, Date.now()), false);
  assert.equal(verifyToken(ID, ".sigonly", SECRET, Date.now()), false);
});
