#!/usr/bin/env node
/**
 * Audit the Hebilicious GitHub profile against emmanuel.style's Library data.
 *
 * Compares:
 *   1. Public non-fork repositories on Hebilicious vs `packages/site/scripts/data/portfolio.ts`
 *   2. Metadata drift (`homepage`, `archived`, missing repos) on existing entries
 *   3. Merged public pull requests outside Hebilicious vs `packages/site/scripts/data/contributions.ts`
 *      and `repositories` arrays in `portfolio.ts`
 *
 * Usage:
 *   node .agents/skills/sync-library/scripts/audit.mjs [--json]
 */

import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { resolve } from "node:path"

const OWNER = "Hebilicious"
const asJson = process.argv.includes("--json")

const ghJson = (args) =>
	JSON.parse(
		execFileSync("gh", args, {
			encoding: "utf8",
			maxBuffer: 64 * 1024 * 1024
		})
	)

const root = process.cwd()
const portfolioPath = resolve(root, "packages/site/scripts/data/portfolio.ts")
const contributionsPath = resolve(root, "packages/site/scripts/data/contributions.ts")

const portfolioSrc = readFileSync(portfolioPath, "utf8")
const contributionsSrc = readFileSync(contributionsPath, "utf8")

/** Parse repo entries and upstream repository coverage from `portfolio.ts`. */
const parsePortfolio = (source) => {
	const ownEntries = new Map()
	const coveredExternalRepos = new Set()

	const entryBlocks = source.split(/\n\t\{(?=\n\t\tname:)/).slice(1)
	for (const rawBlock of entryBlocks) {
		const block = rawBlock.slice(0, rawBlock.indexOf("\n\t}"))
		const name = /\bname:\s*"([^"]+)"/.exec(block)?.[1]
		if (!name) continue

		const repo = /\brepo:\s*"([^"]+)"/.exec(block)?.[1]
		const homepage = /\bhomepage:\s*"([^"]+)"/.exec(block)?.[1] ?? ""
		const archived = /\barchived:\s*true\b/.test(block)
		const shelf = /\bshelf:\s*"([^"]+)"/.exec(block)?.[1] ?? ""

		if (repo) {
			ownEntries.set(repo, { name, repo, homepage, archived, shelf })
		}

		const reposMatch = /\brepositories:\s*\[([\s\S]*?)\]/.exec(block)
		if (reposMatch) {
			for (const match of reposMatch[1].matchAll(/"([^"]+)"/g)) {
				coveredExternalRepos.add(match[1])
			}
		}
	}

	return { ownEntries, coveredExternalRepos }
}

/** Parse committed pull requests from `contributions.ts`. */
const parseContributions = (source) => {
	const pulls = new Set()
	const repositories = new Set()
	for (const match of source.matchAll(/"repository":"([^"]+)","number":(\d+)/g)) {
		const repository = match[1]
		const number = Number(match[2])
		pulls.add(`${repository}#${number}`)
		repositories.add(repository)
	}
	return { pulls, repositories }
}

/** Heuristic to separate probable bug repros/demos/config repos from real projects. */
const SKIP_NAME_PATTERN =
	/(repro|reproduction|bug|issue|test|demo|examples?$|challenge|exercise|^\.github$|^hebilicious$|^renovate-config$|-eslint$|nation-talk$|skills-release-based-workflow$)/i
const SKIP_DESC_PATTERN =
	/^(repro|reproduction|minimal repro|created with stackblitz|my clone repository|example )/i

const isLikelyNonProject = (repo) =>
	SKIP_NAME_PATTERN.test(repo.name) ||
	SKIP_DESC_PATTERN.test(repo.description ?? "") ||
	(repo.homepageUrl ?? "").includes("stackblitz.com")

const { ownEntries, coveredExternalRepos } = parsePortfolio(portfolioSrc)
const committedContribs = parseContributions(contributionsSrc)

const publicRepos = ghJson([
	"repo",
	"list",
	OWNER,
	"--source",
	"--visibility",
	"public",
	"--limit",
	"500",
	"--json",
	"name,description,homepageUrl,isArchived,primaryLanguage,stargazerCount,createdAt,pushedAt,url"
])

const repoByName = new Map(publicRepos.map((repo) => [repo.name, repo]))

const missingRepos = publicRepos
	.filter((repo) => !ownEntries.has(repo.name))
	.sort((a, b) => b.createdAt.localeCompare(a.createdAt))

const candidateProjects = missingRepos.filter((repo) => !isLikelyNonProject(repo))
const likelyExcluded = missingRepos.filter((repo) => isLikelyNonProject(repo))

const missingFromGitHub = [...ownEntries.keys()].filter((repo) => !repoByName.has(repo))

const metadataDrift = []
for (const [repoName, entry] of ownEntries) {
	const ghRepo = repoByName.get(repoName)
	if (!ghRepo) continue
	const ghHomepage = ghRepo.homepageUrl ?? ""
	const homepageDiffers =
		ghHomepage !== "" && ghHomepage !== ghRepo.url && ghHomepage !== entry.homepage
	const archivedDiffers = Boolean(ghRepo.isArchived) !== entry.archived
	if (homepageDiffers || archivedDiffers) {
		metadataDrift.push({
			repo: repoName,
			entryName: entry.name,
			homepage: homepageDiffers ? { portfolio: entry.homepage, github: ghHomepage } : null,
			archived: archivedDiffers
				? { portfolio: entry.archived, github: Boolean(ghRepo.isArchived) }
				: null
		})
	}
}

const livePrs = ghJson([
	"search",
	"prs",
	"--author",
	OWNER,
	"--merged",
	"--visibility",
	"public",
	"--limit",
	"1000",
	"--json",
	"repository,number,title,closedAt",
	"--",
	`-user:${OWNER}`
])

const newExternalPrs = livePrs
	.map((pull) => ({
		repository: pull.repository.nameWithOwner,
		number: pull.number,
		title: pull.title.replace(/\s+/g, " ").trim(),
		date: pull.closedAt.slice(0, 10)
	}))
	.filter((pull) => !committedContribs.pulls.has(`${pull.repository}#${pull.number}`))
	.sort((a, b) => a.date.localeCompare(b.date) || a.repository.localeCompare(b.repository))

const uncoveredExternalRepos = [...new Set(livePrs.map((pull) => pull.repository.nameWithOwner))]
	.filter((repo) => !coveredExternalRepos.has(repo))
	.sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()))

const report = {
	owner: OWNER,
	counts: {
		publicSourceRepos: publicRepos.length,
		trackedOwnProjects: ownEntries.size,
		candidateProjects: candidateProjects.length,
		likelyExcluded: likelyExcluded.length,
		missingFromGitHub: missingFromGitHub.length,
		metadataDrift: metadataDrift.length,
		committedExternalPrs: committedContribs.pulls.size,
		liveExternalPrs: livePrs.length,
		newExternalPrs: newExternalPrs.length,
		uncoveredExternalRepos: uncoveredExternalRepos.length
	},
	candidateProjects: candidateProjects.map((repo) => ({
		name: repo.name,
		created: repo.createdAt.slice(0, 10),
		pushed: repo.pushedAt.slice(0, 10),
		archived: Boolean(repo.isArchived),
		stars: repo.stargazerCount,
		language: repo.primaryLanguage?.name ?? null,
		homepage: repo.homepageUrl || null,
		description: repo.description || ""
	})),
	likelyExcluded: likelyExcluded.map((repo) => ({
		name: repo.name,
		created: repo.createdAt.slice(0, 10),
		description: repo.description || ""
	})),
	missingFromGitHub,
	metadataDrift,
	newExternalPrs,
	uncoveredExternalRepos
}

if (asJson) {
	console.log(JSON.stringify(report, null, 2))
	process.exit(0)
}

console.log(`Library audit for ${OWNER}`)
console.log(
	`  Public source repos: ${report.counts.publicSourceRepos} (${report.counts.trackedOwnProjects} in portfolio.ts)`
)
console.log(
	`  Merged external PRs: ${report.counts.liveExternalPrs} live (${report.counts.committedExternalPrs} in contributions.ts)`
)

console.log(`\nCandidate missing projects (${report.candidateProjects.length}):`)
for (const repo of report.candidateProjects) {
	const flag = repo.archived ? " [archived]" : ""
	const lang = repo.language ?? "-"
	console.log(
		`  ${repo.created}  ${repo.name.padEnd(28)}  ${lang.padEnd(11)}  ★${String(repo.stars).padEnd(3)}${flag}  ${repo.description}`
	)
}

if (report.missingFromGitHub.length > 0) {
	console.log(`\nEntries in portfolio.ts not found among public source repos:`)
	for (const name of report.missingFromGitHub) console.log(`  ${name}`)
}

if (report.metadataDrift.length > 0) {
	console.log(`\nMetadata drift on tracked entries (${report.metadataDrift.length}):`)
	for (const item of report.metadataDrift) {
		const parts = []
		if (item.homepage) {
			parts.push(`homepage: "${item.homepage.portfolio}" -> "${item.homepage.github}"`)
		}
		if (item.archived) {
			parts.push(`archived: ${item.archived.portfolio} -> ${item.archived.github}`)
		}
		console.log(`  ${item.repo}: ${parts.join("; ")}`)
	}
}

if (report.newExternalPrs.length > 0) {
	console.log(
		`\nNew merged external PRs not in contributions.ts (${report.newExternalPrs.length}):`
	)
	for (const pull of report.newExternalPrs) {
		console.log(`  ${pull.date}  ${pull.repository}#${pull.number}  ${pull.title}`)
	}
}

if (report.uncoveredExternalRepos.length > 0) {
	console.log(
		`\nExternal repos with merged PRs missing from portfolio.ts (${report.uncoveredExternalRepos.length}):`
	)
	for (const repo of report.uncoveredExternalRepos) console.log(`  ${repo}`)
}

console.log(
	`\nLikely excluded (repros, demos, config, examples): ${report.likelyExcluded.length} (run with --json to list all)`
)
