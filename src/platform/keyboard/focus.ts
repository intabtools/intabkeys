/** Only plain Space on the unfocused page may redirect keyboard input. */
export function shouldRestoreFocusOnSpace(event: KeyboardEvent): boolean {
  return (
    event.key === ' ' &&
    !event.defaultPrevented &&
    !event.repeat &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.altKey &&
    !event.shiftKey &&
    !event.isComposing &&
    event.keyCode !== 229 &&
    event.target === document.body &&
    document.activeElement === document.body &&
    !document.body.isContentEditable &&
    !document.querySelector('dialog[open], [aria-modal="true"], [aria-expanded="true"]')
  );
}
