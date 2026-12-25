import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig, type Plugin } from 'vite';

/** Moves built stylesheet links ahead of module scripts so styles parse before JS preloads. */
function prioritizeStylesheetInHead(): Plugin {
  return {
    name: 'prioritize-stylesheet-in-head',
    enforce: 'post',
    transformIndexHtml(html) {
      const stylesheetRe = /<link\b[^>]*rel=["']stylesheet["'][^>]*>\s*/gi;
      const stylesheets = html.match(stylesheetRe);
      if (!stylesheets?.length) return html;
      const stripped = html.replace(stylesheetRe, '');
      const insertTarget =
        /(<(?:script\b[^>]*type=["']module["']|link\b[^>]*rel=["']modulepreload["']))/i;
      if (!insertTarget.test(stripped)) return html;
      return stripped.replace(insertTarget, `${stylesheets.join('')}$1`);
    },
  };
}

export default defineConfig({
  plugins: [svelte(), prioritizeStylesheetInHead()],
  server: {
    watch: {
      ignored: ['**/scratch/**', '**/test-results/**', '**/playwright-report/**'],
    },
  },
});
