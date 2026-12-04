import { defineWranglerConfig } from "wrangler/experimental-config"

/** Where the site's files are, for `cf build`: what `@emmanuel/site` builds. */
export default defineWranglerConfig({
	assetsDirectory: "../site/dist"
})
