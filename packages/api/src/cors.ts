/**
 * Origin policy.
 *
 * The allow-list is configuration, not a hardcoded domain, because the site is
 * served from emmanuel.style and previews run on workers.dev and localhost.
 * Entries may contain a single `*` wildcard within a hostname label (for example
 * `https://*-emmanuel-style.hebilicious.workers.dev`); anything not matched is
 * refused rather than echoed, so a stray origin cannot read responses.
 */
const matchesOrigin = (origin: string, entry: string): boolean => {
	if (!entry.includes("*")) return origin === entry
	const [prefix, suffix, ...rest] = entry.split("*")
	if (rest.length > 0 || prefix === undefined || suffix === undefined) return false
	if (!origin.startsWith(prefix) || !origin.endsWith(suffix)) return false
	const middle = origin.slice(prefix.length, origin.length - suffix.length)
	return middle.length > 0 && !middle.includes("/") && !middle.includes(".")
}

export const isAllowedOrigin = (origin: string, configured: string): boolean => {
	const allowed = configured
		.split(",")
		.map((value) => value.trim())
		.filter(Boolean)

	// With nothing configured, allow same-origin and local development only.
	if (allowed.length === 0) {
		return origin.startsWith("http://localhost:") || origin.startsWith("http://127.0.0.1:")
	}

	return allowed.some((entry) => matchesOrigin(origin, entry))
}
