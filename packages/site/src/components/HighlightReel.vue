<script setup lang="ts">
/**
 * The Library landing's highlight wall: six projects drawn at random from the
 * shelves. Every few seconds one plate turns like a face of a cube, a slice of a
 * puzzle cube given a quarter turn, and shows another project.
 *
 * State lives in the parent (`pages/library.vue`) rather than here, because the
 * pager renders a spread on two leaves (`left` and `right`) and pairs their
 * `[data-row]` twins by order: both leaves must show the exact same six projects
 * in the exact same slots, turning the same way. Each slot keeps one persistent
 * `<a>` so the twins stay paired while the faces inside it turn.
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

/** Which way a slot's last quarter turn went: the face leaves toward that side. */
export type Turn = "up" | "down" | "left" | "right"

defineProps<{
	projects: readonly HighlightProject[]
	numbers: ReadonlyMap<string, number>
	/** The direction of each slot's last turn, by slot. */
	turns: readonly Turn[]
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
				<!-- The cube: the faces turn about its centre, half a plate behind the page. -->
				<span class="Cube" data-project-plate>
					<Transition :name="`cube-${turns[slot] ?? 'up'}`">
						<span :key="project.name" class="Face">
							<Cover
								:motif="project.cover"
								:seed="project.name"
								:activity="project.activity"
								:count="project.contributions"
								:ratio="16 / 9" />
						</span>
					</Transition>
				</span>
				<span class="Caption">
					<Transition name="caption">
						<span :key="project.name" class="CaptionFace">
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
	display: flex;
	flex-direction: column;
	gap: 0.25rem;
	min-width: 0;
	padding: 0.3rem;
	margin: -0.3rem;
	color: var(--ink);
	text-decoration: none;
}

/*
 * The stage. Both the leaving and the entering face share its one cell, so a turn
 * never moves the grid. Its width is the query container the depth is read from:
 * half the plate's height for a turn about the horizontal axis, half its width
 * for one about the vertical.
 */
.Cube {
	display: grid;
	grid-template: minmax(0, 1fr) / minmax(0, 1fr);
	aspect-ratio: 16 / 9;
	container-type: inline-size;
	perspective: 80rem;
	--depth-x: 28.125cqw;
	--depth-y: 50cqw;
}

.Face {
	position: relative;
	grid-area: 1 / 1;
	overflow: hidden;
	border: var(--spacing-size-hairline) solid var(--faint);
	background: var(--sunk);
	backface-visibility: hidden;
}

/* The shadow a face takes as it turns away from the light. */
.Face::after {
	position: absolute;
	inset: 0;
	background: #000;
	content: "";
	opacity: 0;
	pointer-events: none;
}

.Caption {
	display: grid;
	grid-template: auto / minmax(0, 1fr);
	overflow: hidden;
}

.CaptionFace {
	grid-area: 1 / 1;
	display: flex;
	flex-direction: column;
	gap: 0.25rem;
	min-width: 0;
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

.Thumb[data-cursor="true"] .Face {
	border-color: var(--accent);
}

.Thumb[data-cursor="true"] .ThumbTitle {
	color: var(--accent);
}

/*
 * A quarter turn. Each face is pushed back to the cube's centre, rotated, and
 * brought forward again, so the two faces meet at an edge as a real cube's do; the
 * cube sinks a little mid-turn, as a slice does when it is pushed round, and
 * settles with a small overshoot.
 */
.cube-up-enter-active,
.cube-up-leave-active,
.cube-down-enter-active,
.cube-down-leave-active,
.cube-left-enter-active,
.cube-left-leave-active,
.cube-right-enter-active,
.cube-right-leave-active {
	animation-duration: 900ms;
	animation-timing-function: cubic-bezier(0.45, 0.05, 0.2, 1);
	animation-fill-mode: both;
	will-change: transform;
}

.cube-up-enter-active,
.cube-up-leave-active,
.cube-down-enter-active,
.cube-down-leave-active {
	transform-origin: 50% 50% calc(var(--depth-x) * -1);
}

.cube-left-enter-active,
.cube-left-leave-active,
.cube-right-enter-active,
.cube-right-leave-active {
	transform-origin: 50% 50% calc(var(--depth-y) * -1);
}

.cube-up-leave-active {
	animation-name: cube-up-out;
}
.cube-up-enter-active {
	animation-name: cube-up-in;
}
.cube-down-leave-active {
	animation-name: cube-down-out;
}
.cube-down-enter-active {
	animation-name: cube-down-in;
}
.cube-left-leave-active {
	animation-name: cube-left-out;
}
.cube-left-enter-active {
	animation-name: cube-left-in;
}
.cube-right-leave-active {
	animation-name: cube-right-out;
}
.cube-right-enter-active {
	animation-name: cube-right-in;
}

.cube-up-leave-active::after,
.cube-down-leave-active::after,
.cube-left-leave-active::after,
.cube-right-leave-active::after {
	animation: cube-shade-out 900ms cubic-bezier(0.45, 0.05, 0.2, 1) both;
}

.cube-up-enter-active::after,
.cube-down-enter-active::after,
.cube-left-enter-active::after,
.cube-right-enter-active::after {
	animation: cube-shade-in 900ms cubic-bezier(0.45, 0.05, 0.2, 1) both;
}

/* The entering plate inks in once it faces the reader. */
.cube-up-enter-active :deep(.Line),
.cube-down-enter-active :deep(.Line),
.cube-left-enter-active :deep(.Line),
.cube-right-enter-active :deep(.Line) {
	animation: cube-ink 900ms cubic-bezier(0.3, 0.6, 0.2, 1) both;
	animation-delay: calc(420ms + var(--order, 0) * 18ms);
}

@keyframes cube-up-out {
	from {
		transform: scale(1) rotateX(0deg);
	}
	50% {
		transform: scale(0.94) rotateX(45deg);
	}
	to {
		transform: scale(1) rotateX(90deg);
	}
}
@keyframes cube-up-in {
	from {
		transform: scale(1) rotateX(-90deg);
	}
	50% {
		transform: scale(0.94) rotateX(-45deg);
	}
	88% {
		transform: scale(1) rotateX(2deg);
	}
	to {
		transform: scale(1) rotateX(0deg);
	}
}
@keyframes cube-down-out {
	from {
		transform: scale(1) rotateX(0deg);
	}
	50% {
		transform: scale(0.94) rotateX(-45deg);
	}
	to {
		transform: scale(1) rotateX(-90deg);
	}
}
@keyframes cube-down-in {
	from {
		transform: scale(1) rotateX(90deg);
	}
	50% {
		transform: scale(0.94) rotateX(45deg);
	}
	88% {
		transform: scale(1) rotateX(-2deg);
	}
	to {
		transform: scale(1) rotateX(0deg);
	}
}
@keyframes cube-left-out {
	from {
		transform: scale(1) rotateY(0deg);
	}
	50% {
		transform: scale(0.94) rotateY(-45deg);
	}
	to {
		transform: scale(1) rotateY(-90deg);
	}
}
@keyframes cube-left-in {
	from {
		transform: scale(1) rotateY(90deg);
	}
	50% {
		transform: scale(0.94) rotateY(45deg);
	}
	88% {
		transform: scale(1) rotateY(-2deg);
	}
	to {
		transform: scale(1) rotateY(0deg);
	}
}
@keyframes cube-right-out {
	from {
		transform: scale(1) rotateY(0deg);
	}
	50% {
		transform: scale(0.94) rotateY(45deg);
	}
	to {
		transform: scale(1) rotateY(90deg);
	}
}
@keyframes cube-right-in {
	from {
		transform: scale(1) rotateY(-90deg);
	}
	50% {
		transform: scale(0.94) rotateY(-45deg);
	}
	88% {
		transform: scale(1) rotateY(2deg);
	}
	to {
		transform: scale(1) rotateY(0deg);
	}
}
@keyframes cube-shade-out {
	to {
		opacity: 0.55;
	}
}
@keyframes cube-shade-in {
	from {
		opacity: 0.55;
	}
	to {
		opacity: 0;
	}
}
@keyframes cube-ink {
	from {
		stroke-dashoffset: 1;
	}
}

/* The caption is reprinted under it: the old line slips away as the new one sets. */
.caption-enter-active,
.caption-leave-active {
	transition:
		transform 600ms cubic-bezier(0.22, 1, 0.36, 1),
		opacity 500ms linear;
}

.caption-enter-active {
	transition-delay: 300ms;
}

.caption-enter-from {
	opacity: 0;
	transform: translateY(40%);
}

.caption-leave-to {
	opacity: 0;
	transform: translateY(-40%);
}

@media (prefers-reduced-motion: reduce) {
	.Face,
	.Face::after,
	.Face :deep(.Line),
	.caption-enter-active,
	.caption-leave-active {
		animation: none !important;
		transition: none !important;
	}
}
</style>
