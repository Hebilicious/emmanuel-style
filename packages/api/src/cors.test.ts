import assert from "node:assert/strict"
import { test } from "node:test"
import { isAllowedOrigin } from "./cors.ts"

const CONFIGURED =
	"https://emmanuel.style,https://*-emmanuel-style.hebilicious.workers.dev,http://localhost:4399"

test("allows exact configured origins and preview wildcard origins", () => {
	assert.equal(isAllowedOrigin("https://emmanuel.style", CONFIGURED), true)
	assert.equal(isAllowedOrigin("http://localhost:4399", CONFIGURED), true)
	assert.equal(
		isAllowedOrigin("https://pr-26-emmanuel-style.hebilicious.workers.dev", CONFIGURED),
		true
	)
})

test("rejects stray, empty, and multi-label wildcard origins", () => {
	assert.equal(isAllowedOrigin("https://example.com", CONFIGURED), false)
	assert.equal(
		isAllowedOrigin("https://-emmanuel-style.hebilicious.workers.dev", CONFIGURED),
		false
	)
	assert.equal(
		isAllowedOrigin("https://evil.pr-26-emmanuel-style.hebilicious.workers.dev", CONFIGURED),
		false
	)
	assert.equal(
		isAllowedOrigin("https://evil.com/pr-26-emmanuel-style.hebilicious.workers.dev", CONFIGURED),
		false
	)
})
