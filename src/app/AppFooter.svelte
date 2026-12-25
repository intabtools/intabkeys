<script lang="ts">
  import { APP_REPO_URL } from '../shared/constants/app.ts';
  import type { AppView } from '../shared/types/app.ts';

  interface Props {
    view: AppView;
    onNavigate: (view: AppView) => void;
  }

  let { view, onNavigate }: Props = $props();

  function handleLinkClick(event: MouseEvent, target: AppView): void {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return;
    }
    event.preventDefault();
    onNavigate(target);
  }
</script>

<footer class="app-footer">
  <div class="footer-inner">
    <p class="footer-meta">InTab Keys · MIT License</p>

    <nav class="footer-nav" aria-label="Footer navigation">
      <a
        href="/about"
        class={['footer-link', view === 'about' && 'active']}
        onclick={(event) => handleLinkClick(event, 'about')}
      >
        About
      </a>
      <a
        href="/privacy"
        class={['footer-link', view === 'privacy' && 'active']}
        onclick={(event) => handleLinkClick(event, 'privacy')}
      >
        Privacy
      </a>
      <a
        href="/help"
        class={['footer-link', view === 'help' && 'active']}
        onclick={(event) => handleLinkClick(event, 'help')}
      >
        Help
      </a>
      <a href={APP_REPO_URL} class="footer-link" target="_blank" rel="noopener noreferrer">
        Source code
      </a>
    </nav>
  </div>
</footer>

<style>
  .app-footer {
    border-top: 1px solid var(--border);
    background-color: var(--footer);
  }

  .footer-inner {
    max-width: var(--container-max);
    margin: 0 auto;
    padding: var(--space-4) var(--space-6);
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
  }

  .footer-meta {
    font-size: 0.84375rem;
    color: var(--text-subtle);
  }

  .footer-nav {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-5);
  }

  .footer-link {
    font-size: 0.84375rem;
    color: var(--text-muted);
    transition: color var(--duration-fast) var(--ease-standard);
  }

  .footer-link:hover,
  .footer-link.active {
    color: var(--text);
  }

  .footer-link.active {
    font-weight: 600;
  }

  @media (max-width: 520px) {
    .footer-inner {
      flex-direction: column;
      align-items: flex-start;
      padding: var(--space-4) var(--space-3);
    }
  }
</style>
