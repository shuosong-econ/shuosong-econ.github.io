import assert from "node:assert/strict";
import { createVisitStore, parseVisit } from "../visitor-session.mjs";

const expected = {
  version: 1,
  name: "Ada",
  pass: "V—0042",
  location: "Paris, France",
  discovered: true,
  slab: 3,
  photo: 11,
  filter: "france",
  view: "gallery",
  scroll: 615,
};
const memory = new Map();
const backing = {
  getItem: (key) => memory.get(key) ?? null,
  setItem: (key, value) => memory.set(key, value),
  removeItem: (key) => memory.delete(key),
};
const store = createVisitStore(() => backing);
assert.equal(store.read(), null, "A fresh tab requires admission");
store.write(expected);
assert.deepEqual(
  createVisitStore(() => backing).read(),
  expected,
  "Reload retains the complete visit",
);
store.write({ ...expected, name: "" });
assert.equal(store.read().name, "", "Anonymous visits also survive reloads");
store.clear();
assert.equal(
  createVisitStore(() => backing).read(),
  null,
  "Sign-out survives reloads",
);
assert.equal(memory.size, 0);

for (const raw of [
  null,
  "",
  "broken",
  "null",
  "[]",
  "{}",
  '{"version":0}',
  JSON.stringify({ ...expected, name: 7 }),
  JSON.stringify({ ...expected, pass: "unrecognized" }),
  JSON.stringify({ ...expected, name: "x".repeat(49) }),
]) {
  assert.equal(parseVisit(raw), null, "Invalid admission cannot be restored");
}
assert.deepEqual(
  parseVisit(
    JSON.stringify({
      ...expected,
      name: "  Ada  ",
      location: {},
      slab: -1,
      photo: 1.5,
      filter: "unknown",
      view: "toString",
      scroll: -100,
      discovered: "true",
    }),
  ),
  {
    ...expected,
    location: null,
    slab: 0,
    photo: 0,
    filter: "all",
    view: "archive",
    scroll: 0,
    discovered: false,
  },
);
assert.equal(
  parseVisit(JSON.stringify({ ...expected, scroll: 1e100 })).scroll,
  1000000,
);
assert.equal(
  parseVisit(JSON.stringify({ ...expected, photo: Number.MAX_VALUE })).photo,
  0,
);
for (const getStorage of [
  () => {
    throw new Error("Storage access denied");
  },
  () => ({
    getItem() {
      throw new Error("Unavailable");
    },
    setItem() {
      throw new Error("Quota exceeded");
    },
    removeItem() {
      throw new Error("Unavailable");
    },
  }),
]) {
  const blocked = createVisitStore(getStorage);
  assert.equal(blocked.read(), null);
  assert.doesNotThrow(() => blocked.write(expected));
  assert.doesNotThrow(() => blocked.clear());
}
console.log(
  "PASS: named/anonymous visit reload, explicit sign-out, invalid data recovery, and blocked session storage.",
);
