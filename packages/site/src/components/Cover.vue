<script setup lang="ts">
/**
 * A project's cover: a plate drawn for it, the way a paper illustrates a story it
 * has no photograph for.
 *
 * Each motif says what the project is at a glance: poll lines for the forecaster,
 * a market's candles for Agris, one catalog fanned out to its surfaces for
 * AcidCat, a timeline of merged pull requests for outside work. The drawing is
 * seeded by the project's name, so a cover is the same on every visit and no two
 * covers of one motif are alike. It is ink, the accent and the theme's three other
 * hues (`--secondary`, `--tertiary`, `--link`) on the paper's sunk tone, over a
 * halftone screen, so it sits in either theme like the rest of the page.
 *
 * The plate is drawn to the shape of its box. `ratio` is the shape it starts at;
 * once mounted, the cover reads its own size and draws again for it, so a plate
 * that a grid stretches (the front page, a shelf's rows) is never cropped, and
 * every motif lays itself out from the height it is given.
 *
 * A plate in this paper is not still. Its lines are drawn in again when the
 * reading cursor (or the mouse, which carries it) lands on its card.
 */
import { computed, onBeforeUnmount, onMounted, ref } from "vue"

const props = withDefaults(
	defineProps<{
		motif: string
		seed: string
		/** The months of merged pull requests, for the `timeline` motif. */
		activity?: readonly string[]
		/** The big figure the timeline carries, its count of merged pull requests. */
		count?: number | null
		/** Width over height, until the cover has read its own size. */
		ratio?: number
	}>(),
	{ activity: () => [], count: null, ratio: 16 / 7 }
)

const W = 320
/** The height in drawing units, from the box once it is measured. */
const measured = ref<number | null>(null)
const H = computed(() => measured.value ?? Math.round(W / props.ratio))

const root = ref<SVGSVGElement | null>(null)
let observer: ResizeObserver | null = null

onMounted(() => {
	if (root.value === null || typeof ResizeObserver === "undefined") return
	observer = new ResizeObserver(([entry]) => {
		const box = entry?.contentRect
		if (box === undefined || box.width < 1 || box.height < 1) return
		// Kept within shapes a plate can take, so a box caught mid-layout draws nothing odd.
		const next = Math.max(48, Math.min(480, Math.round((W * box.height) / box.width)))
		if (next !== H.value) measured.value = next
	})
	observer.observe(root.value)
})

onBeforeUnmount(() => observer?.disconnect())

/** A small seeded generator (mulberry32), so a cover draws the same every time. */
const random = computed(() => {
	let state = 2166136261
	for (const char of props.seed) state = Math.imul(state ^ char.charCodeAt(0), 16777619)
	return () => {
		state = (state + 0x6d2b79f5) | 0
		let t = Math.imul(state ^ (state >>> 15), 1 | state)
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296
	}
})

const id = computed(() => `cover-${props.seed.replace(/[^a-z0-9]/gi, "")}`)

/**
 * A tone of the theme: `ink` (the muted ink), `strong` (the full ink), `faint`,
 * `accent`, `secondary`, `tertiary` and `link`, or a colour of its own (the
 * palette's swatches).
 */
type Tone =
	| "ink"
	| "strong"
	| "faint"
	| "accent"
	| "secondary"
	| "tertiary"
	| "link"
	| (string & {})
/** A stroke, a wash (`fill`), or both. */
type Path = {
	d: string
	stroke?: Tone | undefined
	fill?: Tone | undefined
	width?: number
	dash?: string
}
type Box = {
	x: number
	y: number
	w: number
	h: number
	stroke?: Tone | undefined
	fill?: Tone | undefined
	dash?: string
}
type Label = {
	x: number
	y: number
	text: string
	size?: number
	tone?: Tone
	anchor?: "start" | "middle" | "end"
	display?: boolean
}
type Dot = { x: number; y: number; r: number; tone?: Tone }

interface Drawing {
	paths: Path[]
	boxes: Box[]
	labels: Label[]
	dots: Dot[]
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))
const f = (value: number) => value.toFixed(1)

/** The width a label of monospace text takes, at the letter spacing the plate sets. */
const textWidth = (text: string, size: number) => text.length * size * 0.68

const smooth = (points: [number, number][]): string =>
	points
		.map(([x, y], index) => {
			if (index === 0) return `M${f(x)} ${f(y)}`
			const [px, py] = points[index - 1] as [number, number]
			const mid = (px + x) / 2
			return `C${f(mid)} ${f(py)} ${f(mid)} ${f(y)} ${f(x)} ${f(y)}`
		})
		.join(" ")

const drawing = computed<Drawing>(() => {
	const rnd = random.value
	const h = H.value
	const paths: Path[] = []
	const boxes: Box[] = []
	const labels: Label[] = []
	const dots: Dot[] = []
	const left = 22
	const right = W - 22
	// The margin follows the height, so a shallow plate keeps room to draw in.
	const pad = clamp(h * 0.14, 10, 22)
	const top = pad
	const bottom = h - pad
	const span = bottom - top
	/** The scale against the plate the motifs were first drawn for (16:7, 96 units tall). */
	const s = clamp(span / 96, 0.45, 1.6)

	switch (props.motif) {
		case "polls": {
			// Four candidates' lines across a campaign, the leader in the accent with its band.
			const steps = 14
			const today = right - 30
			const xs = Array.from({ length: steps }, (_, i) => left + ((today - left) * i) / (steps - 1))
			const band = 7 * s
			const levels = [0.3, 0.42, 0.62, 0.78]
			const tones: Tone[] = ["accent", "secondary", "faint", "faint"]
			for (let i = 0; i < 5; i += 1)
				paths.push({
					d: `M${left} ${f(top + (span * i) / 4)} H${today}`,
					stroke: "faint",
					width: 0.4
				})
			levels.forEach((level, line) => {
				let y = top + span * level
				const points = xs.map((x) => {
					y += (rnd() - 0.5) * 9 * s
					y = clamp(y, top + band + 1, bottom - band - 1)
					return [x, y] as [number, number]
				})
				if (line === 0) {
					const upper = points.map(([x, y]) => [x, y - band] as [number, number])
					const lower = points.map(([x, y]) => [x, y + band] as [number, number]).reverse()
					paths.push({ d: `${smooth(upper)} L${smooth(lower).slice(1)} Z`, fill: "accent" })
				}
				const tone = tones[line] ?? "faint"
				paths.push({ d: smooth(points), stroke: tone, width: line === 0 ? 2.2 : 1.4 })
				const last = points.at(-1) as [number, number]
				dots.push({ x: last[0], y: last[1], r: line === 0 ? 3 : 2, tone })
			})
			paths.push({ d: `M${today} ${f(top)} V${f(bottom)}`, stroke: "faint", dash: "2 3" })
			const size = clamp(10 * s, 7, 10)
			labels.push({ x: today + 5, y: top + size * 0.8, text: "2027", size, tone: "accent" })
			break
		}
		case "market": {
			// Candles over a session, rising ones in the accent, with the average drawn through them.
			const count = 22
			const step = (right - left) / count
			let price = top + span * 0.55
			const average: [number, number][] = []
			for (let i = 0; i < count; i += 1) {
				const open = price
				price = clamp(price + (rnd() - 0.52) * 22 * s, top + 10 * s, bottom - 10 * s)
				const close = price
				const high = Math.max(top, Math.min(open, close) - rnd() * 10 * s)
				const low = Math.min(bottom, Math.max(open, close) + rnd() * 10 * s)
				const x = left + i * step + step / 2
				const up = close < open
				paths.push({
					d: `M${f(x)} ${f(high)} V${f(low)}`,
					stroke: up ? "accent" : "ink",
					width: 1
				})
				boxes.push({
					x: x - step * 0.3,
					y: Math.min(open, close),
					w: step * 0.6,
					h: Math.max(1.5, Math.abs(close - open)),
					fill: up ? "accent" : "ink"
				})
				average.push([x, clamp((open + close) / 2 + 6 * s, top, bottom)])
			}
			paths.push({ d: smooth(average), stroke: "secondary", width: 1.2 })
			break
		}
		case "catalog":
		case "surfaces": {
			// One catalog, fanned out to the surfaces it is served on.
			const all =
				props.motif === "catalog"
					? ["CLI", "MCP", "WEBMCP", "HTTP", "CODE"]
					: ["VAPOR", "WEBMCP", "CLI", "MCP", "RPC"]
			// A shallow plate has room for three surfaces, not five.
			const surfaces = span >= 56 ? all : all.slice(0, 3)
			const tag = Math.min(16, span / (surfaces.length * 1.3))
			const slot = (span - tag) / (surfaces.length - 1)
			const tagSize = clamp(tag * 0.55, 5.5, 8)
			const cx = left + 46
			const cy = h / 2
			const boxH = Math.min(44, span * 0.7)
			const name = props.motif === "catalog" ? "catalog" : "capability"
			const nameSize = clamp(Math.min(10, boxH * 0.3, 52 / textWidth(name, 1)), 6, 10)
			boxes.push({
				x: cx - 34,
				y: cy - boxH / 2,
				w: 68,
				h: boxH,
				stroke: "accent",
				fill: "secondary"
			})
			labels.push({
				x: cx,
				y: cy + nameSize * 0.35,
				text: name,
				size: nameSize,
				tone: "strong",
				anchor: "middle"
			})
			const tones: Tone[] = ["ink", "accent", "link", "ink", "secondary"]
			surfaces.forEach((label, i) => {
				const yy = top + tag / 2 + slot * i
				const x = right - 62
				const tone = tones[i] ?? "ink"
				paths.push({
					d: `M${cx + 34} ${f(cy)} C${cx + 90} ${f(cy)} ${x - 60} ${f(yy)} ${x} ${f(yy)}`,
					stroke: i === 1 ? "accent" : "faint",
					width: i === 1 ? 1.6 : 0.9
				})
				boxes.push({
					x,
					y: yy - tag / 2,
					w: 62,
					h: tag,
					stroke: tone,
					fill: i === 1 ? "accent" : undefined
				})
				labels.push({
					x: x + 31,
					y: yy + tagSize * 0.36,
					text: label,
					size: tagSize,
					tone: i === 1 ? "strong" : tone,
					anchor: "middle"
				})
			})
			break
		}
		case "paper": {
			// A front page in miniature: the nameplate, a rule, and columns of text.
			const size = clamp(span * 0.17, 8, 15)
			labels.push({
				x: W / 2,
				y: top + size * 0.8,
				text: "THE EMMANUEL STYLE",
				size,
				tone: "strong",
				anchor: "middle",
				display: true
			})
			const rule = top + size + 3
			paths.push({
				d: `M${left} ${f(rule)} H${right} M${left} ${f(rule + 3)} H${right}`,
				stroke: "ink",
				width: 0.8
			})
			const columns = 4
			const gap = 10
			const width = (right - left - gap * (columns - 1)) / columns
			const body = rule + 3 + Math.max(5, 8 * s)
			const leading = clamp(6 * s, 4.5, 7)
			const lead = Math.min(30 * s, (bottom - body) * 0.42)
			const photo = (bottom - body) * 0.5
			for (let c = 0; c < columns; c += 1) {
				const x = left + c * (width + gap)
				let y = body
				if (c === 0)
					boxes.push({ x, y, w: width * 2 + gap, h: lead, fill: "accent", stroke: "accent" })
				if (c === 3) boxes.push({ x, y, w: width, h: photo, fill: "link", stroke: "link" })
				if (c < 2) y += lead + leading + 1
				if (c === 3) y += photo + leading + 1
				while (y <= bottom) {
					paths.push({
						d: `M${f(x)} ${f(y)} H${f(x + width * (0.6 + rnd() * 0.4))}`,
						stroke: "faint",
						width: Math.min(1.4, leading * 0.3)
					})
					y += leading
				}
			}
			break
		}
		case "signal": {
			// Waves on a line: a device answering, a stream of messages.
			const band = span / 4
			const tones: Tone[] = ["faint", "accent", "faint", "link"]
			for (let i = 0; i < 4; i += 1) {
				const amplitude = band * (0.18 + rnd() * 0.3) * (i === 1 ? 1.3 : 0.8)
				const frequency = 1.5 + rnd() * 3
				const offset = top + band * (i + 0.5)
				const points: [number, number][] = []
				for (let x = left; x <= right; x += 6)
					points.push([
						x,
						offset + Math.sin((x / (right - left)) * Math.PI * frequency + i) * amplitude
					])
				paths.push({
					d: smooth(points),
					stroke: tones[i] ?? "faint",
					width: i === 1 ? 2 : i === 3 ? 1.2 : 1
				})
			}
			break
		}
		case "box": {
			// A drop box: an open crate, and a report dropped into it.
			const k = clamp(span / 80, 0.5, 1.25)
			const cx = W / 2 + 30
			const base = bottom - 16 * k
			const half = 70 * k
			paths.push({
				d: `M${f(cx - half)} ${f(base - 40 * k)} L${f(cx)} ${f(base - 18 * k)} L${f(cx + half)} ${f(base - 40 * k)} L${f(cx)} ${f(base - 62 * k)} Z`,
				stroke: "ink",
				fill: "faint",
				width: 1
			})
			paths.push({
				d: `M${f(cx - half)} ${f(base - 40 * k)} V${f(base - 6 * k)} L${f(cx)} ${f(base + 16 * k)} V${f(base - 18 * k)} M${f(cx)} ${f(base + 16 * k)} L${f(cx + half)} ${f(base - 6 * k)} V${f(base - 40 * k)}`,
				stroke: "ink",
				width: 1
			})
			const rh = Math.min(46, span * 0.62)
			const rw = rh * 0.78
			const rx = left + 18
			const ry = top
			boxes.push({ x: rx, y: ry, w: rw, h: rh, stroke: "accent", fill: "accent" })
			const lines = Math.max(2, Math.min(5, Math.floor((rh - 8) / 7)))
			for (let i = 0; i < lines; i += 1)
				paths.push({
					d: `M${f(rx + 6)} ${f(ry + 7 + ((rh - 14) * i) / Math.max(1, lines - 1))} H${f(rx + rw - 6 - rnd() * rw * 0.3)}`,
					stroke: i === 0 ? "strong" : "accent",
					width: 1
				})
			// The way in: from the report, arcing over into the crate's mouth, the head along the curve.
			const end: [number, number] = [cx, base - 40 * k - 2]
			const from: [number, number] = [rx + rw + 6, ry + rh * 0.4]
			const control: [number, number] =
				end[1] > from[1] + 10
					? [cx, from[1]]
					: [(from[0] + cx) / 2 + 20, Math.max(2, Math.min(from[1], end[1]) - 18 * k)]
			paths.push({
				d: `M${f(from[0])} ${f(from[1])} Q${f(control[0])} ${f(control[1])} ${f(end[0])} ${f(end[1])}`,
				stroke: "secondary",
				width: 1.4
			})
			const angle = Math.atan2(end[1] - control[1], end[0] - control[0])
			const head = (turn: number): string =>
				`${f(end[0] - 6 * Math.cos(angle + turn))} ${f(end[1] - 6 * Math.sin(angle + turn))}`
			paths.push({
				d: `M${head(0.5)} L${f(end[0])} ${f(end[1])} L${head(-0.5)}`,
				stroke: "secondary",
				width: 1.4
			})
			break
		}
		case "lock": {
			// Rings around a keyhole: a session, a key, an identity.
			const cx = W / 2 + (rnd() - 0.5) * 60
			const cy = h / 2
			const k = clamp(h / 140, 0.6, 1.3)
			const inner = h * 0.36
			let ring = 0
			for (let r = 14 * k; r < W; r += 12 * k, ring += 1) {
				const near = r < inner
				paths.push({
					d: `M${f(cx - r)} ${f(cy)} a${f(r)} ${f(r)} 0 1 0 ${f(r * 2)} 0 a${f(r)} ${f(r)} 0 1 0 ${f(-r * 2)} 0`,
					stroke: near ? "accent" : ring % 5 === 3 ? "secondary" : "faint",
					width: near ? 1.4 : 0.6
				})
			}
			paths.push({
				d: `M${f(cx)} ${f(cy - 9 * k)} a${f(5 * k)} ${f(5 * k)} 0 1 1 0.1 0 Z M${f(cx - 3 * k)} ${f(cy - 5 * k)} L${f(cx - 5 * k)} ${f(cy + 10 * k)} H${f(cx + 5 * k)} L${f(cx + 3 * k)} ${f(cy - 5 * k)}`,
				fill: "accent"
			})
			break
		}
		case "form": {
			// A form: labels, fields, the one being typed in, and the button that posts it.
			const rows = 3
			const slot = span / rows
			const field = slot * 0.5
			const width = right - left - 90
			for (let i = 0; i < rows; i += 1) {
				const y = top + i * slot
				paths.push({
					d: `M${left} ${f(y + slot * 0.08)} H${f(left + 30 + rnd() * 40)}`,
					stroke: "faint",
					width: Math.min(1.6, slot * 0.06)
				})
				const fy = y + slot * 0.25
				boxes.push({ x: left, y: fy, w: width, h: field, stroke: i === 1 ? "accent" : "ink" })
				if (i === 0) {
					// Filled in, and checked.
					paths.push({
						d: `M${left + 8} ${f(fy + field / 2)} H${left + 96}`,
						stroke: "ink",
						width: 1.4
					})
					const cx = left + width - 12
					const cy = fy + field / 2
					const t = Math.min(4, field * 0.3)
					paths.push({
						d: `M${f(cx - t)} ${f(cy)} L${f(cx - t / 3)} ${f(cy + t * 0.7)} L${f(cx + t)} ${f(cy - t * 0.7)}`,
						stroke: "secondary",
						width: 1.4
					})
				}
				if (i === 1) {
					paths.push({
						d: `M${left + 8} ${f(fy + field / 2)} H${left + 80}`,
						stroke: "accent",
						width: 1.6
					})
					paths.push({
						d: `M${left + 84} ${f(fy + field * 0.2)} V${f(fy + field * 0.8)}`,
						stroke: "accent",
						width: 1
					})
				}
				if (i === rows - 1) {
					boxes.push({ x: right - 70, y: fy, w: 70, h: field, fill: "accent", stroke: "accent" })
					const size = clamp(field * 0.55, 6, 9)
					labels.push({
						x: right - 35,
						y: fy + field / 2 + size * 0.36,
						text: "POST",
						size,
						tone: "strong",
						anchor: "middle"
					})
				}
			}
			break
		}
		case "block": {
			// Code, with one block marked out: the server code beside the page.
			const lines = Math.max(8, Math.floor(span / 11) + 1)
			const step = span / (lines - 1)
			const stroke = Math.min(2, step * 0.28)
			const numberSize = clamp(step * 0.7, 5, 7)
			const start = left + 24
			const boxTop = top + 3 * step - step / 2
			const boxBottom = top + 6 * step + step / 2
			const labelSize = clamp(step * 0.75, 6, 8)
			const label = "<server>"
			const labelRoom = textWidth(label, labelSize) + 12
			let indent = 0
			for (let i = 0; i < lines; i += 1) {
				const y = top + i * step
				const marked = i >= 3 && i <= 6
				const x = start + indent * 14
				// The line on the label's row stops short of it.
				const limit = (i === 3 ? right - labelRoom : right - 6) - x
				const length = Math.min(40 + rnd() * 140, limit)
				const keyword = Math.min(length * 0.35, 10 + rnd() * 12)
				paths.push({
					d: `M${f(x)} ${f(y)} H${f(x + keyword)}`,
					stroke: marked ? "secondary" : "link",
					width: stroke
				})
				paths.push({
					d: `M${f(x + keyword + 5)} ${f(y)} H${f(x + Math.max(keyword + 6, length))}`,
					stroke: marked ? "accent" : "faint",
					width: stroke
				})
				// Every line numbered, or every other one where they would touch.
				if (step >= numberSize * 1.5 || i % 2 === 0)
					labels.push({
						x: left + 12,
						y: y + numberSize * 0.36,
						text: String(i + 1),
						size: numberSize,
						tone: "faint",
						anchor: "end"
					})
				indent = clamp(indent + (rnd() < 0.4 ? 1 : rnd() < 0.5 ? -1 : 0), 0, 3)
			}
			boxes.push({
				x: start - 6,
				y: boxTop,
				w: right - start + 6,
				h: boxBottom - boxTop,
				stroke: "accent",
				fill: "accent"
			})
			labels.push({
				x: right - 5,
				y: top + 3 * step + labelSize * 0.36,
				text: label,
				size: labelSize,
				tone: "accent",
				anchor: "end"
			})
			break
		}
		case "cache": {
			// Queries stacked in a cache, the fresh one on top and its data inside it.
			const dx = 18
			const dy = Math.min(12, span * 0.12)
			const w = right - left - 120
			const ch = span - 3 * dy
			const tones: Tone[] = ["faint", "faint", "link", "accent"]
			for (let i = 0; i < 4; i += 1) {
				const x = left + 30 + i * dx
				const y = top + i * dy
				boxes.push({
					x,
					y,
					w,
					h: ch,
					stroke: tones[i] ?? "faint",
					fill: i === 3 ? "accent" : undefined
				})
				dots.push({
					x: x + w - 6,
					y: y + Math.min(6, dy / 2),
					r: Math.min(2, dy / 4),
					tone: tones[i] ?? "faint"
				})
			}
			const x = left + 30 + 3 * dx + 12
			const y = top + 3 * dy
			const first = y + Math.max(8, ch * 0.28)
			const last = y + ch - Math.max(5, ch * 0.14)
			const rows = Math.max(1, Math.min(4, Math.floor((last - first) / 8) + 1))
			for (let i = 0; i < rows; i += 1) {
				const ly = rows === 1 ? (first + last) / 2 : first + ((last - first) * i) / (rows - 1)
				paths.push({ d: `M${f(x)} ${f(ly)} H${f(x + 16)}`, stroke: "secondary", width: 1.6 })
				paths.push({
					d: `M${f(x + 22)} ${f(ly)} H${f(x + 22 + (w - 48) * (0.4 + rnd() * 0.6))}`,
					stroke: "accent",
					width: 1.6
				})
			}
			break
		}
		case "snapshot": {
			// Frames of one page, kept as the reader moves on and restored on the way back.
			const dy = Math.min(8, span * 0.08)
			const w = 150
			const fh = span - 2 * dy
			const tones: Tone[] = ["faint", "link", "accent"]
			for (let i = 0; i < 3; i += 1) {
				const x = left + i * 54
				const y = top + i * dy
				boxes.push({ x, y, w, h: fh, stroke: tones[i] ?? "faint" })
				if (i === 2) {
					const bar = Math.min(10, fh * 0.13)
					const first = y + fh * 0.2
					const gap = (fh * 0.75 - bar) / 2
					for (let j = 0; j < 3; j += 1)
						boxes.push({
							x: x + 12,
							y: first + j * gap,
							w: w - 24,
							h: bar,
							fill: j === 1 ? "accent" : "ink"
						})
				}
			}
			// The way back, from the newest frame to the first.
			const arc = top + dy * 2 + fh + Math.min(6, pad * 0.5)
			if (arc < h - 3)
				paths.push({
					d: `M${left + 108 + 75} ${f(arc - 3)} Q${left + 108} ${f(arc + 2)} ${left + 75} ${f(arc - 3)}`,
					stroke: "secondary",
					width: 1,
					dash: "2 2"
				})
			break
		}
		case "switch": {
			// One value in, the first branch that matches lit.
			const cx = left + 40
			const cy = h / 2
			const lit = Math.floor(rnd() * 3)
			const tones: Tone[] = ["link", "secondary", "faint"]
			for (let i = 0; i < 4; i += 1) {
				const y = top + (span * i) / 3
				const tone: Tone = i === lit ? "accent" : i === 3 ? "faint" : (tones[i] ?? "faint")
				paths.push({
					d: `M${cx} ${f(cy)} C${cx + 80} ${f(cy)} ${cx + 80} ${f(y)} ${cx + 160} ${f(y)} H${right}`,
					stroke: i === lit ? "accent" : "faint",
					width: i === lit ? 2 : 1,
					...(i === 3 ? { dash: "3 3" } : {})
				})
				dots.push({ x: right, y, r: 2.5, tone })
			}
			dots.push({ x: cx, y: cy, r: 4, tone: "accent" })
			break
		}
		case "pages": {
			// Pages stacked, the top one written.
			const dy = Math.min(6, span * 0.07)
			const ph = span - 2 * dy
			const tones: Tone[] = ["faint", "link", "accent"]
			for (let i = 0; i < 3; i += 1) {
				const x = left + 40 + i * 30
				const y = top + (2 - i) * dy
				boxes.push({
					x,
					y,
					w: 120,
					h: ph,
					stroke: tones[i] ?? "faint",
					fill: i === 2 ? "ink" : undefined
				})
				if (i === 2) {
					const leading = clamp(9 * s, 6, 11)
					const count = Math.max(2, Math.min(9, Math.floor((ph - 16) / leading) + 1))
					for (let j = 0; j < count; j += 1)
						paths.push({
							d: `M${x + 12} ${f(y + 10 + j * leading)} H${f(x + 12 + 50 + rnd() * 46)}`,
							stroke: j === 0 ? "accent" : j === 3 ? "secondary" : "faint",
							width: j === 0 ? Math.min(3, leading * 0.35) : 1.4
						})
				}
			}
			break
		}
		case "template": {
			// The scaffold of a project: boxes waiting for their contents.
			const names = ["module", "docs", "test", "ci", "release", "lint"]
			const tones: Tone[] = ["accent", "secondary", "link", "tertiary", "faint", "faint"]
			const columns = 3
			const gap = 10
			const width = (right - left - gap * (columns - 1)) / columns
			const height = (span - gap) / 2
			const size = clamp(height * 0.22, 6, 8)
			names.forEach((name, i) => {
				const x = left + (i % columns) * (width + gap)
				const y = top + Math.floor(i / columns) * (height + gap)
				const tone = tones[i] ?? "faint"
				boxes.push({
					x,
					y,
					w: width,
					h: height,
					stroke: i === 0 ? "accent" : "faint",
					fill: i === 0 ? "accent" : undefined
				})
				boxes.push({ x, y, w: 3, h: height, fill: tone, stroke: tone })
				labels.push({
					x: x + 10,
					y: y + Math.min(height - 3, size + 5),
					text: name,
					size,
					tone: i === 0 ? "strong" : tone
				})
				// The files it will hold.
				const rows = Math.floor((height - size - 12) / 6)
				for (let r = 0; r < Math.min(rows, 4); r += 1)
					paths.push({
						d: `M${f(x + 10)} ${f(y + size + 12 + r * 6)} H${f(x + 10 + (width - 24) * (0.4 + rnd() * 0.6))}`,
						stroke: "faint",
						width: 1
					})
			})
			break
		}
		case "palette": {
			// Ramps of a palette in OKLCH: lightness down each strip, hue across them.
			const hues = 7
			const steps = 6
			const width = (right - left) / hues
			const height = span / steps
			for (let i = 0; i < hues; i += 1)
				for (let j = 0; j < steps; j += 1)
					boxes.push({
						x: left + i * width + 1,
						y: top + j * height + 1,
						w: width - 2,
						h: height - 2,
						fill: `oklch(${0.92 - j * 0.12} ${0.05 + j * 0.025} ${(200 + i * 40) % 360})`
					})
			break
		}
		case "erase": {
			// A history of commits, one trailer rubbed out of it.
			const y = top + span * 0.5
			const k = clamp(span / 72, 0.4, 1.3)
			const r = clamp(5 * k, 2.5, 5)
			paths.push({ d: `M${left} ${f(y)} H${right}`, stroke: "ink", width: 1.4 })
			const commits = 9
			const erased = 2 + Math.floor(rnd() * 5)
			const xs = Array.from(
				{ length: commits },
				(_, i) => left + 10 + ((right - left - 20) * i) / (commits - 1)
			)
			paths.push({
				d: `M${left + 60} ${f(y)} C${left + 90} ${f(y)} ${left + 100} ${f(y + 30 * k)} ${left + 130} ${f(y + 30 * k)} H${right - 60} C${right - 30} ${f(y + 30 * k)} ${right - 30} ${f(y)} ${right - 10} ${f(y)}`,
				stroke: "link",
				width: 1
			})
			xs.forEach((x, i) => {
				dots.push({ x, y, r, tone: i === erased ? "accent" : "ink" })
				if (i !== erased) return
				// The trailer, and the stroke through it, kept inside the plate.
				const tx = Math.min(x - 22, right - 66)
				paths.push({
					d: `M${f(tx)} ${f(y - 30 * k)} H${f(tx + 62)} M${f(tx)} ${f(y - 22 * k)} H${f(tx + 48)}`,
					stroke: "faint",
					width: 2
				})
				paths.push({
					d: `M${f(tx - 4)} ${f(y - 36 * k)} L${f(tx + 66)} ${f(y - 16 * k)}`,
					stroke: "tertiary",
					width: 2.4
				})
			})
			break
		}
		case "sync": {
			// The file in the repository and the platform, kept in step.
			const bw = 80
			const size = clamp(9 * s, 6, 9)
			const sides: { x: number; text: string; tone: Tone }[] = [
				{ x: left + 10, text: ".jsonc", tone: "accent" },
				{ x: right - 90, text: "workers", tone: "secondary" }
			]
			for (const side of sides) {
				boxes.push({ x: side.x, y: top, w: bw, h: span, stroke: side.tone })
				labels.push({
					x: side.x + bw / 2,
					y: top + size + 5,
					text: side.text,
					size,
					tone: side.tone,
					anchor: "middle"
				})
				for (let y = top + size + 14; y < bottom - 5; y += 7)
					paths.push({
						d: `M${side.x + 10} ${f(y)} H${f(side.x + 10 + (bw - 24) * (0.4 + rnd() * 0.6))}`,
						stroke: "faint",
						width: 1
					})
			}
			const cy = h / 2
			const g = clamp(8 * s, 5, 9)
			paths.push({
				d: `M${left + 100} ${f(cy - g)} H${right - 104} M${right - 110} ${f(cy - g - 5)} L${right - 104} ${f(cy - g)} L${right - 110} ${f(cy - g + 5)}`,
				stroke: "accent",
				width: 1.4
			})
			paths.push({
				d: `M${right - 100} ${f(cy + g)} H${left + 104} M${left + 110} ${f(cy + g - 5)} L${left + 104} ${f(cy + g)} L${left + 110} ${f(cy + g + 5)}`,
				stroke: "secondary",
				width: 1,
				dash: "3 3"
			})
			break
		}
		case "plug": {
			// Plugins in a row of sockets on one rail, one lit.
			const count = 5
			const width = (right - left) / count
			const k = clamp(span / 100, 0.45, 1.2)
			const rail = bottom - 3
			paths.push({ d: `M${left} ${f(rail)} H${right}`, stroke: "ink", width: 1.4 })
			for (let i = 0; i < count; i += 1) {
				const x = left + i * width + width / 2
				const lit = i === 2
				const tone: Tone = lit ? "accent" : i === 4 ? "secondary" : "faint"
				const prong = top
				const body = prong + 16 * k
				const r = 18 * k
				const end = body + 24 * k + r
				paths.push({
					d: `M${f(x - r)} ${f(body)} h${f(r * 2)} v${f(24 * k)} a${f(r)} ${f(r)} 0 0 1 ${f(-r * 2)} 0 Z`,
					stroke: tone,
					fill: lit ? "accent" : undefined,
					width: lit ? 1.6 : 1
				})
				paths.push({
					d: `M${f(x - r / 2)} ${f(body)} V${f(prong)} M${f(x + r / 2)} ${f(body)} V${f(prong)}`,
					stroke: tone,
					width: lit ? 1.6 : 1
				})
				if (rail - end > 2)
					paths.push({ d: `M${f(x)} ${f(end)} V${f(rail)}`, stroke: tone, width: lit ? 1.6 : 1 })
				dots.push({ x, y: rail, r: lit ? 3 : 2, tone: lit ? "accent" : "ink" })
			}
			break
		}
		case "tree": {
			// A selection: a root and the fields under it, the ones asked for lit.
			const levels = [1, 3, 6]
			const k = clamp(span / 96, 0.55, 1.2)
			const positions: [number, number][][] = levels.map((count, level) =>
				Array.from(
					{ length: count },
					(_, i) =>
						[left + 30 + level * ((right - left - 60) / 2), top + (span * (i + 0.5)) / count] as [
							number,
							number
						]
				)
			)
			positions.forEach((row, level) => {
				row.forEach(([x, y], i) => {
					const lit = rnd() < 0.55 || level === 0
					const tone: Tone = !lit ? "ink" : level === 1 ? "secondary" : "accent"
					if (level > 0) {
						const above = positions[level - 1] ?? []
						const parent = above[Math.floor((i * above.length) / row.length)] ?? [x, y]
						paths.push({
							d: `M${f(parent[0])} ${f(parent[1])} C${f((parent[0] + x) / 2)} ${f(parent[1])} ${f((parent[0] + x) / 2)} ${f(y)} ${f(x)} ${f(y)}`,
							stroke: lit ? tone : "faint",
							width: lit ? 1.4 : 0.8
						})
					}
					dots.push({ x, y, r: (level === 0 ? 5 : 3.5) * k, tone })
				})
			})
			break
		}
		case "hook": {
			// An issue, labelled, and the bot's reply under it.
			const ih = span * 0.38
			const gap = Math.max(4, span * 0.1)
			boxes.push({ x: left, y: top, w: right - left - 40, h: ih, stroke: "faint" })
			paths.push({
				d: `M${left + 12} ${f(top + ih * 0.38)} H${left + 124} M${left + 12} ${f(top + ih * 0.68)} H${left + 100}`,
				stroke: "faint",
				width: Math.min(1.6, ih * 0.06)
			})
			const tag = Math.min(14, ih * 0.5)
			const size = clamp(tag * 0.58, 5.5, 8)
			boxes.push({
				x: right - 140,
				y: top + (ih - tag) / 2,
				w: 82,
				h: tag,
				stroke: "tertiary",
				fill: "tertiary"
			})
			labels.push({
				x: right - 99,
				y: top + ih / 2 + size * 0.36,
				text: "needs repro",
				size,
				tone: "strong",
				anchor: "middle"
			})
			const ry = top + ih + gap
			const rh = bottom - ry
			dots.push({
				x: left + 18,
				y: ry + Math.min(8, rh / 2),
				r: Math.min(6, rh * 0.25),
				tone: "secondary"
			})
			boxes.push({
				x: left + 40,
				y: ry,
				w: right - left - 40,
				h: rh,
				stroke: "accent",
				fill: "accent"
			})
			const rows = Math.max(1, Math.min(3, Math.floor((rh - 8) / 9)))
			for (let i = 0; i < rows; i += 1)
				paths.push({
					d: `M${left + 52} ${f(rows === 1 ? ry + rh / 2 : ry + 8 + ((rh - 16) * i) / (rows - 1))} H${f(left + 52 + 80 + rnd() * 120)}`,
					stroke: i === 0 ? "strong" : "accent",
					width: 1.4
				})
			break
		}
		case "list": {
			// Tasks, some done, one in progress.
			const step = clamp(18 * s, 13, 20)
			const rows = Math.max(2, Math.floor((span - 11) / step) + 1)
			const gap = rows > 1 ? (span - 11) / (rows - 1) : 0
			const doing = Math.floor(rnd() * rows)
			for (let i = 0; i < rows; i += 1) {
				const y = top + i * gap
				const done = i !== doing && rnd() < 0.5
				const tone: Tone = done ? "accent" : i === doing ? "secondary" : "faint"
				boxes.push({ x: left, y, w: 11, h: 11, stroke: tone, fill: done ? "accent" : undefined })
				if (done)
					paths.push({
						d: `M${left + 2.5} ${f(y + 6)} L${left + 5} ${f(y + 8.5)} L${left + 9} ${f(y + 3)}`,
						stroke: "accent",
						width: 1.4
					})
				if (i === doing)
					boxes.push({ x: left + 3, y: y + 3, w: 5, h: 5, fill: "secondary", stroke: "secondary" })
				paths.push({
					d: `M${left + 22} ${f(y + 6)} H${f(left + 22 + 60 + rnd() * 160)}`,
					stroke: done ? "faint" : i === doing ? "secondary" : "ink",
					width: 1.6
				})
			}
			break
		}
		case "merge": {
			// A branch for each pull request, leaving the trunk and merged back into it.
			const merges = Math.max(1, Math.min(props.count ?? 1, 5))
			const figure = String(props.count ?? 1)
			const size = clamp(span * 0.38, 16, 34)
			labels.push({
				x: left,
				y: top + size * 0.76,
				text: figure,
				size,
				tone: "strong",
				display: true
			})
			const small = clamp(size * 0.27, 7, 9)
			labels.push({
				x: left + 4 + figure.length * size * 0.56,
				y: top + size * 0.72,
				text: "merged",
				size: small,
				tone: "accent"
			})
			const year = (props.activity[0] ?? "").slice(0, 4)
			if (year)
				labels.push({
					x: right,
					y: top + size * 0.72,
					text: year,
					size: small,
					tone: "faint",
					anchor: "end"
				})
			const trunk = bottom - 2
			// The branches rise no higher than the figure's foot.
			const highest = Math.max(top + size * 0.9 + 6, trunk - span * 0.5)
			const lowest = Math.max(highest, trunk - span * 0.24)
			paths.push({ d: `M${left} ${f(trunk)} H${right}`, stroke: "ink", width: 1.6 })
			const room = (right - left - 24) / merges
			for (let i = 0; i < merges; i += 1) {
				const from = left + 10 + i * room + rnd() * room * 0.12
				const to = from + room * (0.62 + rnd() * 0.22)
				const up = highest + (lowest - highest) * rnd()
				const bend = Math.min(16, (to - from) / 4)
				paths.push({
					d: `M${f(from)} ${f(trunk)} C${f(from + bend)} ${f(trunk)} ${f(from)} ${f(up)} ${f(from + bend)} ${f(up)} H${f(to - bend)} C${f(to)} ${f(up)} ${f(to - bend)} ${f(trunk)} ${f(to)} ${f(trunk)}`,
					stroke: "accent",
					width: 1.8
				})
				const commits = 1 + Math.floor(rnd() * 3)
				for (let c = 0; c < commits; c += 1)
					dots.push({
						x: from + bend + ((to - from - bend * 2) * (c + 0.5)) / commits,
						y: up,
						r: 2.2,
						tone: "secondary"
					})
				dots.push({ x: from, y: trunk, r: 2.2, tone: "ink" })
				dots.push({ x: to, y: trunk, r: 3.4, tone: "accent" })
			}
			break
		}
		case "timeline": {
			// One bar per month with a merged pull request, from the first to the last.
			const months = [...props.activity]
			if (months.length === 0) break
			const index = (month: string) => {
				const [year, m] = month.split("-").map(Number)
				return (year ?? 0) * 12 + ((m ?? 1) - 1)
			}
			const first = index(months[0] as string)
			const last = Math.max(first + 5, index(months.at(-1) as string))
			const monthsSpan = last - first + 1
			const counts = new Map<number, number>()
			for (const month of months) counts.set(index(month), (counts.get(index(month)) ?? 0) + 1)
			const peak = Math.max(...counts.values())
			const yearSize = clamp(8 * s, 6, 8)
			const baseline = bottom - yearSize - 2
			const size = clamp(span * 0.38, 16, 34)
			const figure = props.count === null ? 0 : size * 0.9 + 4
			const height = Math.max(6, Math.min(span * 0.55, baseline - top - figure))
			const width = (right - left) / monthsSpan
			for (let i = 0; i < monthsSpan; i += 1) {
				const count = counts.get(first + i) ?? 0
				const x = left + i * width
				if (count === 0) {
					paths.push({
						d: `M${f(x + width / 2)} ${f(baseline - 2)} V${f(baseline)}`,
						stroke: "faint",
						width: 1
					})
					continue
				}
				const barHeight = Math.max(3, (count / peak) * height)
				boxes.push({
					x: x + Math.min(1, width * 0.15),
					y: baseline - barHeight,
					w: Math.max(1.5, width - Math.min(2, width * 0.3)),
					h: barHeight,
					fill: count === peak ? "accent" : "secondary",
					stroke: count === peak ? "accent" : "secondary"
				})
			}
			paths.push({ d: `M${left} ${f(baseline + 0.5)} H${right}`, stroke: "ink", width: 0.8 })
			const startYear = Math.floor(first / 12)
			const endYear = Math.floor(last / 12)
			labels.push({ x: left, y: bottom, text: String(startYear), size: yearSize, tone: "faint" })
			if (endYear !== startYear)
				labels.push({
					x: right,
					y: bottom,
					text: String(endYear),
					size: yearSize,
					tone: "faint",
					anchor: "end"
				})
			if (props.count !== null) {
				const text = String(props.count)
				labels.push({ x: left, y: top + size * 0.76, text, size, tone: "strong", display: true })
				labels.push({
					x: left + 4 + text.length * size * 0.56,
					y: top + size * 0.72,
					text: "merged",
					size: clamp(size * 0.27, 7, 9),
					tone: "accent"
				})
			}
			break
		}
		default: {
			const size = clamp(h * 0.45, 24, 56)
			labels.push({
				x: W / 2,
				y: h / 2 + size * 0.34,
				text: props.seed.slice(0, 1).toUpperCase(),
				size,
				tone: "accent",
				anchor: "middle",
				display: true
			})
		}
	}
	return { paths, boxes, labels, dots }
})

const COLORS: Record<string, string> = {
	ink: "var(--muted)",
	strong: "var(--ink)",
	faint: "var(--faint)",
	accent: "var(--accent)",
	secondary: "var(--secondary)",
	tertiary: "var(--tertiary)",
	link: "var(--link)"
}

const color = (tone: Tone | undefined): string =>
	tone === undefined ? "none" : (COLORS[tone] ?? tone)

/** A wash of a tone: a mix with the paper, so it reads in either theme. A swatch is its own colour. */
const wash = (tone: Tone | undefined): string =>
	tone === undefined
		? "none"
		: tone in COLORS
			? `color-mix(in oklab, ${color(tone)} ${tone === "ink" || tone === "faint" ? 30 : 26}%, transparent)`
			: tone

/** A stroked line with no dash pattern and no wash of its own is drawn in; the rest fade in. */
const drawn = (path: Path) => path.fill === undefined && path.dash === undefined
</script>

<template>
	<svg
		ref="root"
		class="Cover"
		:viewBox="`0 0 ${W} ${H}`"
		preserveAspectRatio="xMidYMid slice"
		aria-hidden="true"
		focusable="false">
		<defs>
			<!-- A halftone screen, the texture of a printed plate. -->
			<pattern
				:id="`${id}-screen`"
				width="5"
				height="5"
				patternUnits="userSpaceOnUse"
				patternTransform="rotate(45)">
				<circle cx="2.5" cy="2.5" r="0.7" class="Screen"></circle>
			</pattern>
		</defs>
		<rect :width="W" :height="H" class="Ground"></rect>
		<rect :width="W" :height="H" :fill="`url(#${id}-screen)`"></rect>
		<rect
			v-for="(box, index) of drawing.boxes"
			:key="`b${index}`"
			:x="box.x"
			:y="box.y"
			:width="Math.max(0, box.w)"
			:height="Math.max(0, box.h)"
			:fill="wash(box.fill)"
			:stroke="color(box.stroke)"
			:stroke-dasharray="box.dash"
			stroke-width="1"></rect>
		<path
			v-for="(path, index) of drawing.paths"
			:key="`p${index}`"
			:d="path.d"
			:fill="wash(path.fill)"
			:stroke="color(path.stroke)"
			:stroke-width="path.width ?? 1"
			:stroke-dasharray="path.dash"
			:pathLength="drawn(path) ? 1 : undefined"
			:class="drawn(path) ? 'Line' : 'Wash'"
			:style="{ '--order': index }"
			stroke-linecap="round"
			stroke-linejoin="round"></path>
		<circle
			v-for="(dot, index) of drawing.dots"
			:key="`d${index}`"
			:cx="dot.x"
			:cy="dot.y"
			:r="dot.r"
			class="Dot"
			:fill="color(dot.tone ?? 'ink')"></circle>
		<text
			v-for="(label, index) of drawing.labels"
			:key="`l${index}`"
			:x="label.x"
			:y="label.y"
			:font-size="label.size ?? 10"
			:text-anchor="label.anchor ?? 'start'"
			:class="{ Display: label.display }"
			:fill="color(label.tone ?? 'strong')">
			{{ label.text }}
		</text>
	</svg>
</template>

<style scoped>
.Cover {
	display: block;
	width: 100%;
	height: 100%;
	font-family: var(--font-monaspace);
	letter-spacing: 0.08em;
}

.Ground {
	fill: var(--sunk);
}

.Screen {
	fill: color-mix(in oklab, var(--ink) 9%, transparent);
}

/*
 * Each line has a length of 1 (`pathLength`), so a dash of 1 offset by 1 hides it
 * and the offset running to 0 draws it. The cursor landing on the card draws them.
 *
 * They used to be drawn in whenever a plate arrived on a page as well. A page of
 * the Library has six plates and is drawn on two leaves, so every page change set
 * some hundreds of strokes animating for over a second, restyled and repainted on
 * every frame of it: the cost of turning a page was mostly this.
 */
.Line {
	stroke-dasharray: 1;
	stroke-dashoffset: 0;
}

[data-cursor="true"] .Line {
	animation: cover-draw 900ms cubic-bezier(0.3, 0.6, 0.2, 1) both;
	animation-delay: calc(var(--order, 0) * 30ms);
}

[data-cursor="true"] .Dot {
	animation: cover-dot 900ms ease-out both;
}

@keyframes cover-draw {
	from {
		stroke-dashoffset: 1;
	}
}

@keyframes cover-dot {
	0%,
	60% {
		opacity: 0;
	}
}

@media (prefers-reduced-motion: reduce) {
	.Line,
	.Wash,
	.Dot {
		transition: none;
		animation: none !important;
	}
}

/* Nabla, in the ink palette the nameplate uses, as `.display` sets it. */
.Display {
	font-family: var(--font-nabla);
	font-palette: var(--nabla-ink);
	font-weight: 700;
	letter-spacing: 0;
}
</style>
