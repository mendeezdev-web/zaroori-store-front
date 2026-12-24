// Run with: node --test tests/*.test.mts  (no database or build needed)
import assert from "node:assert/strict";
import { test } from "node:test";

import { badName, basketKey, phoneKey, pkMobile, waNumber } from "../lib/store/checks.ts";
import { searchProducts } from "../lib/store/search.ts";

test("a Pakistani mobile is read however it is typed", () => {
  for (const typed of ["0300 1234567", "0300-1234567", "+92 300 1234567", "+92 0300 1234567", "00923001234567", "923001234567", "3001234567", "۰۳۰۰۱۲۳۴۵۶۷"]) {
    assert.equal(pkMobile(typed), "03001234567", typed);
  }
});

test("other input is not a mobile", () => {
  for (const typed of ["", "abc", "1234567", "0421234567", "030012345", "030012345678", "*", "0300123456*", "+1 415 555 0100"]) {
    assert.equal(pkMobile(typed), null, typed);
  }
});

test("a phone on an old order matches the same number typed with +92", () => {
  assert.equal(phoneKey(pkMobile("0300-1234567") ?? ""), phoneKey(pkMobile("+923001234567") ?? ""));
});

test("WhatsApp is offered only for a mobile", () => {
  assert.equal(waNumber("0300 1234567"), "923001234567");
  assert.equal(waNumber("042 35761234"), null);
  assert.equal(waNumber(null), null);
});

test("names with links or numbers are refused", () => {
  assert.equal(badName("Ayesha Khan"), false);
  assert.equal(badName("عائشہ"), false);
  assert.equal(badName("Win cash at http://bad.example"), true);
  assert.equal(badName("call 03001234567"), true);
  assert.equal(badName("x".repeat(81)), true);
});

test("the same basket in another order is the same basket", () => {
  const a = basketKey([{ code: "A", qty: 1 }, { code: "B", qty: 2 }]);
  assert.equal(a, basketKey([{ code: "B", qty: 2 }, { code: "A", qty: 1 }]));
  assert.notEqual(a, basketKey([{ code: "A", qty: 2 }, { code: "B", qty: 2 }]));
});

test("search finds by words, everyday Urdu names and small typing slips", () => {
  const items = [
    { code: "ZR-1", name: "Steel Water Bottle", category: "Kitchen" },
    { code: "ZR-2", name: "Microfiber Cleaning Cloth", category: "Cleaning" },
  ];
  const codes = (q: string) => searchProducts(items, q).map((item) => item.code);
  assert.deepEqual(codes(""), ["ZR-1", "ZR-2"]);
  assert.deepEqual(codes("bottle steel"), ["ZR-1"]);
  assert.deepEqual(codes("botle"), ["ZR-1"]);
  assert.deepEqual(codes("zr-2"), ["ZR-2"]);
  assert.deepEqual(codes("sofa"), []);
});
