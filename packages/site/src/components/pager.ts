/**
 * The shapes the pager is handed.
 *
 * Kept out of `Pager.vue` so a page can name them without importing a component,
 * and so the generic parameter of the component has a constraint to extend.
 */

/** One block of a paged list: an article block, a library entry, a role. */
export interface PagerItem {
	readonly id: string
	/** Starts a page: a shelf of the Library, a section of the ledger. */
	readonly opens?: boolean
	/** Takes a page of its own, shown across the whole spread: the chart, a role. */
	readonly screen?: boolean
	/** Is never left at the foot of a page on its own: a heading. */
	readonly keep?: boolean
	/**
	 * Moves to the next page whole rather than being split, unless it is taller than
	 * a page, which only a split can show without cropping.
	 */
	readonly atomic?: boolean
	/**
	 * Stretches to fill what is left of its column once the page is laid out. It is
	 * measured at its own height, so it never takes room another block was given.
	 */
	readonly grow?: boolean
	/**
	 * The most a growing block stretches past the height it was measured at, as a
	 * share of its column's width, so a block never grows out of its proportions.
	 */
	readonly growLimit?: number
	/**
	 * The same, on the page its section ends on, where the column stops short
	 * because nothing is left to set: the last row of a shelf, alone in its column,
	 * stops well short of the foot. `growLimit` where it is not given.
	 */
	readonly endGrowLimit?: number
	/**
	 * Is shown whole on one page, always. When it is taller than the page it is set
	 * smaller until it fits (`zoom`, never below `MIN_FIT`), rather than being cut:
	 * a role of the ledger, the Library's front page. Implies `atomic`.
	 */
	readonly fit?: boolean
	/**
	 * A name shared by `fit` blocks that are read together: they are all set at the
	 * smallest scale any of them needs, so facing pages are set in one size.
	 */
	readonly fitWith?: string
}

/** The smallest a `fit` block is set before it is allowed to split after all. */
export const MIN_FIT = 0.62

/** One footnote, as the foot of a page sets it. */
export interface PagerNote {
	readonly id: string
	readonly number: number
	readonly html: string
}

/** What a page can call on its pager through a template ref. */
export interface PagerHandle {
	turn(delta: number): void
	go(screen: number): void
	/** The screen a block starts on, counted from zero, or -1 before the layout. */
	screenOf(id: string): number
}
