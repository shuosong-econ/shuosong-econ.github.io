const KEY = "ss-archive:visit";
const routes = new Set([
  "archive",
  "intro",
  "research",
  "journal",
  "library",
  "gallery",
]);
const filters = new Set(["all", "france", "china", "other"]);

export function parseVisit(raw) {
  try {
    const data = JSON.parse(raw);
    if (
      !data ||
      data.version !== 1 ||
      typeof data.name !== "string" ||
      data.name.length > 48 ||
      typeof data.pass !== "string" ||
      !/^V—\d{4}$/.test(data.pass)
    )
      return null;
    return {
      version: 1,
      name: data.name.trim(),
      pass: data.pass,
      location:
        typeof data.location === "string" && data.location.trim()
          ? data.location.trim().slice(0, 162)
          : null,
      discovered: data.discovered === true,
      slab:
        Number.isInteger(data.slab) && data.slab >= 0 && data.slab < 4
          ? data.slab
          : 0,
      photo:
        Number.isSafeInteger(data.photo) && data.photo >= 0 ? data.photo : 0,
      filter: filters.has(data.filter) ? data.filter : "all",
      view: routes.has(data.view) ? data.view : "archive",
      scroll:
        Number.isFinite(data.scroll) && data.scroll >= 0
          ? Math.min(data.scroll, 1000000)
          : 0,
    };
  } catch {
    return null;
  }
}

// Resolve storage inside each try: browsers can also deny access to the getter.
export function createVisitStore(getStorage) {
  return {
    read() {
      try {
        return parseVisit(getStorage().getItem(KEY));
      } catch {
        return null;
      }
    },
    write(visit) {
      try {
        const value = parseVisit(JSON.stringify(visit));
        if (value) getStorage().setItem(KEY, JSON.stringify(value));
      } catch {
        // Admission and navigation remain available when storage is blocked.
      }
    },
    clear() {
      try {
        getStorage().removeItem(KEY);
      } catch {
        // Browsers with unavailable storage keep only the in-memory visit.
      }
    },
  };
}
