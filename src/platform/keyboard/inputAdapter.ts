import type { MonotonicClock, TypingSessionEngine } from '../../core/index.ts';

export const browserClock: MonotonicClock = {
  now: () => (typeof performance !== 'undefined' ? performance.now() : Date.now()),
};

export interface InputAdapterCallbacks {
  readonly onUpdate: () => void;
  readonly onRestart: () => void;
  readonly onPasteBlocked: () => void;
  readonly onFocusChange?: (focused: boolean) => void;
}

export interface InputAdapterOptions {
  /** Consume unmodified Tab presses for code indentation. Shift+Tab stays free for focus exit. */
  readonly consumeTab?: boolean;
}

export interface BrowserInputAdapter {
  attach(element: HTMLTextAreaElement): () => void;
  setSessionId(sessionId: number): void;
  clearBuffer(): void;
  readonly isComposing: boolean;
}

/**
 * Translates desktop keyboard, mobile virtual-keyboard, beforeinput, and IME composition
 * events into deterministic TypingSessionEngine calls without duplicate delivery.
 */
export function createBrowserInputAdapter(
  getEngine: () => TypingSessionEngine,
  callbacks: InputAdapterCallbacks,
  options: InputAdapterOptions = {}
): BrowserInputAdapter {
  const consumeTab = Boolean(options.consumeTab);
  let element: HTMLTextAreaElement | null = null;
  let composing = false;
  let compositionSessionId: number | null = null;
  let expectedSessionId = getEngine().currentSessionId;
  let suppressNextInput = false;

  function isCurrentSession(): boolean {
    return getEngine().currentSessionId === expectedSessionId;
  }

  function clearBuffer(): void {
    if (element && element.value.length > 0) {
      element.value = '';
    }
  }

  function markInputHandled(): void {
    suppressNextInput = true;
    queueMicrotask(() => {
      suppressNextInput = false;
    });
  }

  function dispatchText(text: string): void {
    if (!text || !isCurrentSession()) return;
    getEngine().processText(text);
    callbacks.onUpdate();
  }

  function dispatchBackspace(): void {
    if (!isCurrentSession()) return;
    getEngine().processBackspace();
    callbacks.onUpdate();
  }

  function dispatchTab(): void {
    if (!isCurrentSession()) return;
    getEngine().processTab();
    callbacks.onUpdate();
  }

  function handleKeyDown(event: KeyboardEvent): void {
    if (composing || event.isComposing || event.keyCode === 229) {
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }

    switch (event.key) {
      case 'Escape':
        event.preventDefault();
        clearBuffer();
        callbacks.onRestart();
        return;
      case 'Backspace':
        event.preventDefault();
        markInputHandled();
        dispatchBackspace();
        return;
      case 'Enter':
        event.preventDefault();
        markInputHandled();
        dispatchText('\n');
        return;
      case 'Tab':
        if (consumeTab && !event.shiftKey) {
          event.preventDefault();
          markInputHandled();
          dispatchTab();
        }
        return;
      default:
        // Leave printable keys to beforeinput/input/IME handlers.
        return;
    }
  }

  function handleBeforeInput(event: InputEvent): void {
    if (composing || event.isComposing) {
      return;
    }

    if (
      event.inputType === 'insertFromPaste' ||
      event.inputType === 'insertFromDrop' ||
      event.inputType === 'insertFromYank' ||
      event.inputType === 'insertReplacementText' ||
      event.inputType === 'deleteByCut'
    ) {
      if (event.cancelable) event.preventDefault();
      if (event.inputType === 'insertFromPaste' || event.inputType === 'insertFromDrop') {
        callbacks.onPasteBlocked();
      }
      return;
    }

    if (event.inputType === 'insertLineBreak' || event.inputType === 'insertParagraph') {
      if (event.cancelable) event.preventDefault();
      markInputHandled();
      dispatchText('\n');
      return;
    }

    if (event.inputType === 'deleteContentBackward' || event.inputType === 'deleteWordBackward') {
      if (event.cancelable) event.preventDefault();
      markInputHandled();
      dispatchBackspace();
      return;
    }

    if (event.inputType === 'insertText' && event.data !== null) {
      if (event.cancelable) {
        event.preventDefault();
        markInputHandled();
        dispatchText(event.data);
        clearBuffer();
      }
    }
  }

  function handleCompositionStart(): void {
    composing = true;
    compositionSessionId = expectedSessionId;
  }

  function handleCompositionEnd(event: CompositionEvent): void {
    const startedInSession = compositionSessionId;
    composing = false;
    compositionSessionId = null;
    clearBuffer();
    // Ignore stale composition completion events that started before a restart/config switch.
    if (startedInSession !== null && startedInSession !== expectedSessionId) {
      markInputHandled();
      return;
    }
    const committed = event.data || (element?.value ?? '');
    markInputHandled();
    dispatchText(committed);
  }

  function handleInput(): void {
    if (composing) {
      return;
    }
    if (suppressNextInput) {
      suppressNextInput = false;
      clearBuffer();
      return;
    }
    const val = element?.value ?? '';
    clearBuffer();
    if (val.length > 0) {
      dispatchText(val);
    }
  }

  function handlePaste(event: ClipboardEvent): void {
    event.preventDefault();
    callbacks.onPasteBlocked();
  }

  function handleDrop(event: DragEvent): void {
    event.preventDefault();
    callbacks.onPasteBlocked();
  }

  function handleFocus(): void {
    callbacks.onFocusChange?.(true);
  }

  function handleBlur(): void {
    callbacks.onFocusChange?.(false);
  }

  return {
    get isComposing() {
      return composing;
    },
    setSessionId(sessionId: number) {
      expectedSessionId = sessionId;
      // Preserve compositionSessionId while a composition is active so its delayed
      // compositionend can be identified as stale and discarded cleanly.
      if (!composing) {
        compositionSessionId = null;
      }
      suppressNextInput = false;
      clearBuffer();
    },
    clearBuffer,
    attach(el: HTMLTextAreaElement) {
      element = el;
      clearBuffer();
      el.addEventListener('keydown', handleKeyDown);
      el.addEventListener('beforeinput', handleBeforeInput);
      el.addEventListener('compositionstart', handleCompositionStart);
      el.addEventListener('compositionend', handleCompositionEnd);
      el.addEventListener('input', handleInput);
      el.addEventListener('paste', handlePaste);
      el.addEventListener('drop', handleDrop);
      el.addEventListener('focus', handleFocus);
      el.addEventListener('blur', handleBlur);

      return () => {
        el.removeEventListener('keydown', handleKeyDown);
        el.removeEventListener('beforeinput', handleBeforeInput);
        el.removeEventListener('compositionstart', handleCompositionStart);
        el.removeEventListener('compositionend', handleCompositionEnd);
        el.removeEventListener('input', handleInput);
        el.removeEventListener('paste', handlePaste);
        el.removeEventListener('drop', handleDrop);
        el.removeEventListener('focus', handleFocus);
        el.removeEventListener('blur', handleBlur);
        if (element === el) {
          element = null;
        }
      };
    },
  };
}
