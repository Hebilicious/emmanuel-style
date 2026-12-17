<script setup lang="ts">
/**
 * The dock: the status row and the button that opens the prompt.
 *
 * The status row is a terminal's mode line. It says where the reader is (the
 * page of the screen, the row the cursor is on), what the keys do, and whether
 * the network is there; it never changes height, so nothing above it moves when
 * the cursor or the page does.
 *
 * The page counter is also a control. Its arrows are buttons, so a reader with a
 * mouse or a phone can turn the page the keyboard turns with `n` and `p`.
 */
import { computed } from "vue"
import { useShell } from "../shell/shell.js"

const shell = useShell()
const year = new Date().getFullYear()

const pages = computed(() => shell.position)
const many = computed(() => (pages.value?.total ?? 1) > 1)
</script>

<template>
	<div class="Dock">
		<div class="Status">
			<span class="Cell Brand">
				<span>emmanuel.style</span>
				<span class="Dot" aria-hidden="true">·</span>
				<span>{{ year }}</span>
			</span>

			<!-- The sections' keys are not repeated here: the bar marks them beside each name. -->
			<span class="Cell Hint" aria-hidden="true">
				<span class="Key">←</span><span class="Key">↓</span><span class="Key">↑</span
				><span class="Key">→</span><span class="Word"> move</span>
				<span class="Dot">·</span>
				<span class="Key">n</span><span class="Key">p</span
				><span class="Word"> {{ shell.turnLabel }}</span>
				<span class="Dot">·</span>
				<span class="Key">↵</span><span class="Word"> open</span>
			</span>

			<button
				type="button"
				class="Search"
				data-prompt-trigger
				aria-label="Search and commands"
				aria-haspopup="dialog"
				aria-keyshortcuts="/"
				@click="shell.dialog = { kind: 'prompt' }">
				<svg
					viewBox="0 0 16 16"
					width="14"
					height="14"
					fill="none"
					stroke="currentColor"
					stroke-width="1.5"
					aria-hidden="true">
					<circle cx="6.5" cy="6.5" r="4.75" />
					<path d="M10 10L15 15" />
				</svg>
				Search
				<span class="Key" aria-hidden="true">/</span>
			</button>

			<span class="Cell End">
				<span class="Focus" aria-live="polite" :title="shell.focus">{{ shell.focus }}</span>

				<span v-if="many" class="Pages" role="group" aria-label="Pages">
					<button
						type="button"
						class="Turn"
						:disabled="pages!.current <= 1"
						aria-label="Previous page"
						aria-keyshortcuts="p"
						@click="shell.turner?.turn(-1)">
						‹
					</button>
					<span class="Count">
						<span class="Faint Word">page</span>
						{{ pages!.current }}<span class="Faint">/</span
						><span class="Total">{{ pages!.counted ? pages!.total : "…" }}</span>
					</span>
					<button
						type="button"
						class="Turn"
						:disabled="pages!.counted && pages!.current >= pages!.total"
						aria-label="Next page"
						aria-keyshortcuts="n"
						@click="shell.turner?.turn(1)">
						›
					</button>
				</span>

				<span class="Net" :class="{ Offline: !shell.online }">
					<span class="Lamp" aria-hidden="true"></span>
					<span class="NetWord">{{ shell.online ? "online" : "offline" }}</span>
				</span>
			</span>
		</div>
	</div>
</template>

<style scoped>
.Dock {
	display: flex;
	flex: none;
	flex-direction: column;
	gap: var(--spacing_fluid-tight-space-tight-xs);
	margin-inline: calc(var(--shell-gutter) * -1);
	padding: var(--spacing_fluid-tight-space-tight-xs) var(--shell-gutter)
		max(var(--spacing_fluid-tight-space-tight-xs), env(safe-area-inset-bottom));
	border-top: var(--spacing-size-rule) double var(--rule-strong);
	background: var(--surface);
}

.Status {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: var(--spacing_fluid-tight-space-tight-l);
	min-height: 1.75rem;
	color: var(--muted);
	font-size: var(--typography_fluid-micro-font-size-micro-s);
	letter-spacing: 0.12em;
	text-transform: uppercase;
	white-space: nowrap;
}

.Cell {
	display: flex;
	align-items: center;
	gap: var(--spacing_fluid-tight-space-tight-xs);
}

.Hint {
	flex: 1 1 auto;
	justify-content: center;
	min-width: 0;
	overflow: hidden;
	color: var(--faint);
}

.Search {
	display: inline-flex;
	align-items: center;
	gap: 0.6em;
	height: 1.75rem;
	padding-inline: 0.65em;
	border: var(--spacing-size-hairline) solid var(--faint);
	color: var(--accent);
}

.Search:hover,
.Search:focus-visible {
	border-color: var(--accent);
	background: var(--sunk);
}

.Search .Key {
	border: 0;
	border-left: var(--spacing-size-hairline) solid var(--faint);
	padding: 0 0 0 0.5em;
	min-width: 0;
	line-height: 1;
}

.Key {
	display: inline-block;
	min-width: 1.5em;
	padding: 0 0.3em;
	border: var(--spacing-size-hairline) solid var(--faint);
	border-bottom-width: 2px;
	color: var(--muted);
	text-align: center;
	line-height: 1.5;
}

.Key + .Key {
	margin-left: -1px;
}

.Dot,
.Faint {
	color: var(--faint);
}

.End {
	gap: var(--spacing_fluid-tight-space-tight-m);
}

/* What Enter would follow. A fixed width keeps the row from shifting as it changes. */
.Focus {
	display: inline-block;
	width: 34ch;
	overflow: hidden;
	color: var(--ink);
	text-overflow: ellipsis;
	text-align: right;
}

.Pages {
	display: inline-flex;
	align-items: center;
	gap: 0.2rem;
	color: var(--accent);
	font-variant-numeric: tabular-nums;
}

.Count {
	min-width: 9ch;
	text-align: center;
}

/* The total takes the room of two figures while it is still "…", so the count does not shift when it arrives. */
.Total {
	display: inline-block;
	min-width: 2ch;
	text-align: start;
}

.Turn {
	display: grid;
	place-items: center;
	width: 1.6rem;
	height: 1.4rem;
	border: var(--spacing-size-hairline) solid var(--faint);
	color: var(--accent);
	font-size: 1rem;
	line-height: 1;
}

.Turn:disabled {
	color: var(--faint);
	border-style: dashed;
	cursor: default;
}

.mouse-enabled .Turn:not(:disabled):hover {
	border-color: var(--accent);
}

.Net {
	display: inline-flex;
	align-items: center;
	gap: 0.45em;
	color: var(--accent);
}

.Lamp {
	width: 0.45rem;
	height: 0.45rem;
	border-radius: 50%;
	background: currentColor;
	box-shadow: 0 0 0.5rem currentColor;
}

.Net.Offline {
	color: var(--tertiary);
}

/*
 * The legend shortens as the row narrows rather than being cut: first the words go,
 * leaving the keys. Below that it is for a keyboard, and a phone has none.
 */
@media (max-width: 89rem) {
	.Count {
		min-width: 6ch;
	}

	.Word {
		display: none;
	}
}

@media (max-width: 74rem) {
	.Hint {
		display: none;
	}
}

@media (max-width: 60rem) {
	.Focus {
		display: none;
	}

	.Search {
		height: 1.9rem;
	}

	.Search .Key {
		display: none;
	}

	.Turn {
		width: 2.25rem;
		height: 1.9rem;
		font-size: 1.15rem;
	}

	/*
   * As tall as the page buttons, whether they show or not. If the row grew when
   * they came, the pane would shrink by as much, and a section that only just
   * needs a second screen would then fit on one: the buttons would go, the pane
   * would grow back, and the two would take turns for as long as the page was open.
   */
	.Status {
		min-height: 1.9rem;
	}
}

@media (max-width: 36rem) {
	.Brand {
		display: none;
	}
}

@media (max-width: 24rem) {
	.NetWord {
		display: none;
	}
}
</style>
