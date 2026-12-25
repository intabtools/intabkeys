<script lang="ts">
  import { ArrowLeft } from '@lucide/svelte';
  import { APP_REPO_URL } from '../../shared/constants/app.ts';
  import type { AppView } from '../../shared/types/app.ts';

  interface Props {
    view: Exclude<AppView, 'workspace'>;
    onBack: () => void;
  }

  let { view, onBack }: Props = $props();
</script>

<article class="info-page">
  <button type="button" class="text-link-btn back-btn" onclick={onBack}>
    <ArrowLeft size={16} aria-hidden="true" />
    <span>Back to workspace</span>
  </button>

  {#if view === 'about'}
    <h1>About InTab Keys</h1>
    <p>
      InTab Keys is a free, open-source typing and programming practice utility built under InTab
      Tools. It is designed to be lightweight, focused, and completely local to your device.
    </p>
    <p>
      Practice is organized into two primary modes: <strong>Text</strong> for prose, punctuation,
      numbers, and custom passages, and <strong>Code</strong> for 18 programming languages and formats
      with preserved indentation and local syntax highlighting.
    </p>
    <p>
      This repository is currently at the <strong>Phase 1 foundation</strong> milestone. Source code
      and roadmap details are available on
      <a href={APP_REPO_URL} target="_blank" rel="noopener noreferrer">GitHub</a> under the MIT License.
    </p>
  {:else if view === 'privacy'}
    <h1>Privacy</h1>
    <p>
      InTab Keys runs typing practice, scoring, and content generation directly in your browser.
      There are no accounts, ads, subscriptions, analytics, telemetry, fingerprinting, tracking
      pixels, Cloudflare Web Analytics, or remote error reporters.
    </p>
    <h2>What stays on your device</h2>
    <ul>
      <li>
        Persistent practice history is <strong>disabled by default</strong> and only turns on if you explicitly
        opt in. When enabled, records are stored exclusively in your browser using IndexedDB.
      </li>
      <li>
        When persistent history is disabled, adaptive practice and weak-key suggestions use
        temporary in-memory session data only and clear when you close the tab.
      </li>
      <li>
        Raw keystroke logs, custom text, and custom code are never persisted or uploaded to any
        server.
      </li>
      <li>
        Backup export and import operate strictly through local files on your device. Controls to
        disable history and permanently delete stored records keep you in full control.
      </li>
      <li>
        A manual light or dark theme choice is kept temporarily in <code>sessionStorage</code> under
        <code>intabkeys.theme</code> for the current tab session. New sessions follow your device color
        scheme.
      </li>
      <li>All assets are served from the same origin with no external font or CDN requests.</li>
    </ul>
    <h2>Standard website hosting</h2>
    <p>
      When you first load the site in your browser, ordinary HTTP requests for static files (HTML,
      CSS, JavaScript, and icons) are handled by the static web host. InTab Keys does not collect,
      log, or transmit typing activity on top of those standard static hosting requests.
    </p>
  {:else}
    <h1>Help</h1>
    <p>
      Use the <strong>Text</strong> and <strong>Code</strong> mode switcher in the header to move between
      the two primary practice modes. You can navigate the switcher with Left/Right arrow keys, Home,
      or End.
    </p>
    <p>
      In a new browser session, the theme follows your device color scheme automatically. Use the
      sun or moon button in the header to switch directly between <strong>Light</strong> and
      <strong>Dark</strong> modes for the current tab session.
    </p>
    <p>
      Typing tests, scoring formulas, keyboard shortcuts, custom content editors, local history, and
      offline service-worker caching will be documented here as Phases 2 through 6 are completed.
    </p>
  {/if}
</article>

<style>
  .info-page {
    flex: 1;
    width: 100%;
    max-width: 44rem;
    margin: 0 auto;
    padding: var(--space-8) var(--space-4) var(--space-12);
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-4);
    animation: page-enter var(--duration-base) var(--ease-out);
  }

  .back-btn {
    margin-left: calc(var(--space-2) * -1);
    margin-bottom: var(--space-1);
  }

  .info-page h1 {
    font-size: var(--text-2xl);
  }

  .info-page h2 {
    margin-top: var(--space-2);
    font-size: var(--text-lg);
  }

  .info-page p,
  .info-page li {
    color: var(--text-muted);
    line-height: 1.65;
  }

  .info-page ul {
    margin: 0;
    padding-left: 1.25rem;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .info-page code {
    padding: 0.125rem 0.375rem;
    border-radius: var(--radius-xs);
    background-color: var(--surface-2);
    color: var(--text);
    font-size: 0.875em;
  }

  @keyframes page-enter {
    from {
      opacity: 0;
      transform: translateY(4px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @media (max-width: 719.98px) {
    .info-page {
      padding: var(--space-6) var(--space-3) var(--space-10);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .info-page {
      animation: none;
    }
  }
</style>
