<script setup lang="ts">
/**
 * The Library landing's highlight wall: six projects drawn at random from the
 * shelves, quietly cycling one plate at a time while the reader is not hovering
 * or moving the cursor over them.
 *
 * State lives in the parent (`pages/library.vue`) rather than here, because the
 * pager renders a spread on two leaves (`left` and `right`) and pairs their
 * `[data-row]` twins by order: both leaves must show the exact same six projects
 * in the exact same slots. Each slot keeps one persistent `<a>` so the twins stay
 * locked while the inner plate glides and inks in.
 */
import { useRouter } from "vue-router"
import { openProject, projectHref } from "../shell/project.js"
import Cover from "./Cover.vue"

export interface HighlightProject {
	readonly name: string
	readonly title: string
	readonly cover: string
	readonly activity: readonly string[]
	readonly contributions: number | null
}

defineProps<{
	projects: readonly HighlightProject[]
	numbers: ReadonlyMap<string, number>
}>()

const emit = defineEmits<{
	(event: "pause", value: boolean): void
}>()

const router = useRouter()
const open = (name: string) => void openProject(router, name)

const onFocusOut = (event: FocusEvent) => {
	const host = event.currentTarget as HTMLElement | null
	const next = event.relatedTarget as Node | null
	if (host !== null && next !== null && host.contains(next)) return
	emit("pause", false)
}
</script>

<template>
	<section
		class="Highlights"
		aria-label="Highlights from the shelves"
		@pointerenter="emit('pause', true)"
		@pointerleave="emit('pause', false)"
		@focusin="emit('pause', true)"
		@focusout="onFocusOut">
		<p class="Flag"><span class="Mark" aria-hidden="true">§</span> From the shelves</p>
		<div class="Thumbs">
			<a
				v-for="(project, slot) of projects"
				:key="slot"
				class="Thumb"
				:href="projectHref(router, project.name)"
				data-row
				:data-label="project.title"
				:data-project="project.name"
				@click.exact.prevent="open(project.name)">
				<span class="ThumbFrame">
					<Transition name="reel">
						<span :key="project.name" class="ThumbFace">
							<span class="ThumbPlate" data-project-plate>
								<Cover
									:motif="project.cover"
									:seed="project.name"
									:activity="project.activity"
									:count="project.contributions"
									:ratio="16 / 9" />
							</span>
							<span class="ThumbNumber"
								>No.&nbsp;{{ String(numbers.get(project.name) ?? 0).padStart(2, "0") }}</span
							>
							<span class="ThumbTitle">{{ project.title }}</span>
						</span>
					</Transition>
				</span>
			</a>
		</div>
	</section>
</template>

<style scoped>
.Highlights {
	display: flex;
	flex-direction: column;
	gap: var(--spacing_fluid-tight-space-tight-s);
}

.Flag {
	display: flex;
	align-items: baseline;
	gap: 0.9em;
	color: var(--muted);
	font-size: var(--typography_fluid-micro-font-size-micro-m);
	letter-spacing: 0.14em;
	text-transform: uppercase;
}

.Mark {
	color: var(--accent);
}

.Thumbs {
	display: grid;
	grid-template-columns: repeat(3, minmax(0, 1fr));
	gap: var(--spacing_fluid-tight-space-tight-m);
}

.Thumb {
	display: block;
	min-width: 0;
	padding: 0.3rem;
	margin: -0.3rem;
	color: var(--ink);
	text-decoration: none;
}

/*
 * Both the leaving and entering plates share one grid cell, so a swap never
 * shifts the grid or changes the slot's height.
 */
.ThumbFrame {
	display: grid;
	grid-template: 1fr / minmax(0, 1fr);
	overflow: hidden;
}

.ThumbFace {
	grid-area: 1 / 1;
	display: flex;
	flex-direction: column;
	gap: 0.25rem;
	min-width: 0;
}

.ThumbPlate {
	display: block;
	aspect-ratio: 16 / 9;
	overflow: hidden;
	border: var(--spacing-size-hairline) solid var(--rule);
	background: var(--sunk);
}

.ThumbNumber {
	color: var(--accent);
	font-size: var(--typography_fluid-micro-font-size-micro-s);
	letter-spacing: 0.12em;
	font-variant-numeric: tabular-nums;
}

.ThumbTitle {
	overflow: hidden;
	font-size: var(--typography_fluid-micro-font-size-micro-l);
	font-weight: var(--typography-weight-body-bold);
	text-overflow: ellipsis;
	white-space: nowrap;
}

.Thumb[data-cursor="true"] .ThumbPlate {
	border-color: var(--accent);
}

.Thumb[data-cursor="true"] .ThumbTitle {
	color: var(--accent);
}

/* Slow, tactile sheet-slip: the old plate lifts away while the next rises and inks in. */
.reel-enter-active,
.reel-leave-active {
	transition:
		transform 800ms cubic-bezier(0.22, 1, 0.36, 1),
		opacity 680ms cubic-bezier(0.22, 1, 0.36, 1);
	will-change: transform, opacity;
}

.reel-enter-from {
	opacity: 0;
	transform: translateY(18%) scale(0.985);
}

.reel-leave-to {
	opacity: 0;
	transform: translateY(-18%) scale(0.985);
}

.reel-enter-active :deep(.Line) {
	animation: reel-ink 950ms cubic-bezier(0.3, 0.6, 0.2, 1) both;
	animation-delay: calc(120ms + var(--order, 0) * 24ms);
}

@keyframes reel-ink {
	from {
		stroke-dashoffset: 1;
	}
}

@media (prefers-reduced-motion: reduce) {
	.reel-enter-active,
	.reel-leave-active {
		transition: none;
	}

	.reel-enter-active :deep(.Line) {
		animation: none;
	}
}
</style>
