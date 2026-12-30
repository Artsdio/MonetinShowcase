export function parseRoute() {
  const raw = window.location.hash.replace(/^#/, "") || "/";
  const parts = raw.split("/").filter(Boolean);

  if (parts.length === 0) return { name: "home" };
  if (parts[0] === "kategori" && parts[1]) return { name: "category", slug: decodeURIComponent(parts[1]) };
  if (parts[0] === "karya" && parts[1]) return { name: "item", slug: decodeURIComponent(parts[1]) };
  if (parts[0] === "kreator" && parts[1]) return { name: "creator", id: decodeURIComponent(parts[1]) };

  return { name: "not-found" };
}

export function navigateTo(hash) {
  if (window.location.hash === hash) {
    window.dispatchEvent(new HashChangeEvent("hashchange"));
    return;
  }
  window.location.hash = hash;
}
