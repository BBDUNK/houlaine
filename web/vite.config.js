import { defineConfig } from 'vite';
import { buildHomeMap } from './home-map-build.mjs';
import { currentDemoVersion } from './src/demoVersion.js';

// Build identity is an ordinary static asset, not a runtime/secret endpoint.
const commit = [
  process.env.WORKERS_CI_COMMIT_SHA,
  process.env.DEMO_BUILD_COMMIT,
  process.env.GITHUB_SHA,
].find(value => /^[0-9a-f]{40}$/i.test(value??'')) ?? null;
export default defineConfig({
  base: './',
  define: { __ZHITU_HOME_MAP__: JSON.stringify(buildHomeMap()) },
  server: { proxy: { '/api': 'http://127.0.0.1:8787' } },
  plugins: [{
    name: 'demo-release-metadata',
    apply: 'build',
    generateBundle() {
      this.emitFile({type:'asset',fileName:'demo-version.json',source:JSON.stringify({version:currentDemoVersion,commit})+'\n'});
    },
  }],
});
