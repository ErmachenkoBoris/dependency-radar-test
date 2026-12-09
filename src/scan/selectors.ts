export function selectorList(raw: string | undefined, normalize: (value: string) => string) {
  if (!raw?.trim()) return []
  return [...new Set(raw.split(",").map(token => normalize(token.trim())))]
}

// Only return a path. Queries and fragments copied from the UI are never sent to the API.
export function pagePath(value: string, site: URL, message: string) {
  if (!value.includes("://")) return value
  const prefix = site.pathname.replace(/\/?$/, "/")
  try {
    const url = new URL(value)
    if (url.origin === site.origin && !url.username && !url.password && url.pathname.startsWith(prefix)) {
      return decodeURIComponent(url.pathname.slice(prefix.length)).replace(/\/$/, "")
    }
  } catch {
    // The browser URL may be malformed or contain an invalid percent escape.
  }
  throw new Error(message)
}
