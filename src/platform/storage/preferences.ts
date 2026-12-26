import {
  AUTO_PAUSE_THRESHOLDS_SECONDS,
  DEFAULT_AUTO_PAUSE_ENABLED,
  DEFAULT_AUTO_PAUSE_SECONDS,
  type AutoPauseThresholdSeconds,
  type BackspaceMode,
  type ErrorBehavior,
} from '../../core/index.ts';

export type TypingFontSize = 'compact' | 'default' | 'large';
export type CaretStyle = 'line' | 'block' | 'underline';
export type ReducedMotionPreference = 'system' | 'on' | 'off';

export interface AppPreferences {
  readonly autoIndent: boolean;
  readonly autoPauseEnabled: boolean;
  readonly autoPauseSeconds: AutoPauseThresholdSeconds;
  readonly errorBehavior: ErrorBehavior;
  readonly backspaceMode: BackspaceMode;
  readonly typingFontSize: TypingFontSize;
  readonly caretStyle: CaretStyle;
  readonly reducedMotion: ReducedMotionPreference;
  /** Disabled by default under InTab Tools privacy policy; requires explicit user opt-in. */
  readonly historyEnabled: boolean;
  readonly adaptiveHistory: boolean;
}

export const PREFERENCES_STORAGE_KEY = 'intabkeys.preferences';

export const DEFAULT_PREFERENCES: AppPreferences = {
  autoIndent: true,
  autoPauseEnabled: DEFAULT_AUTO_PAUSE_ENABLED,
  autoPauseSeconds: DEFAULT_AUTO_PAUSE_SECONDS,
  errorBehavior: 'continue',
  backspaceMode: 'allowed',
  typingFontSize: 'default',
  caretStyle: 'line',
  reducedMotion: 'system',
  historyEnabled: false,
  adaptiveHistory: false,
};

const VALID_ERROR_BEHAVIORS = new Set<ErrorBehavior>(['continue', 'stop']);
const VALID_BACKSPACE_MODES = new Set<BackspaceMode>(['allowed', 'current-word', 'disabled']);
const VALID_FONT_SIZES = new Set<TypingFontSize>(['compact', 'default', 'large']);
const VALID_CARET_STYLES = new Set<CaretStyle>(['line', 'block', 'underline']);
const VALID_REDUCED_MOTION = new Set<ReducedMotionPreference>(['system', 'on', 'off']);

export function validatePreferences(raw: unknown): AppPreferences {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_PREFERENCES };
  const obj = raw as Record<string, unknown>;

  const autoPauseSeconds =
    typeof obj.autoPauseSeconds === 'number' &&
    AUTO_PAUSE_THRESHOLDS_SECONDS.includes(obj.autoPauseSeconds as AutoPauseThresholdSeconds)
      ? (obj.autoPauseSeconds as AutoPauseThresholdSeconds)
      : DEFAULT_PREFERENCES.autoPauseSeconds;

  const errorBehavior =
    typeof obj.errorBehavior === 'string' &&
    VALID_ERROR_BEHAVIORS.has(obj.errorBehavior as ErrorBehavior)
      ? (obj.errorBehavior as ErrorBehavior)
      : DEFAULT_PREFERENCES.errorBehavior;

  const backspaceMode =
    typeof obj.backspaceMode === 'string' &&
    VALID_BACKSPACE_MODES.has(obj.backspaceMode as BackspaceMode)
      ? (obj.backspaceMode as BackspaceMode)
      : DEFAULT_PREFERENCES.backspaceMode;

  const typingFontSize =
    typeof obj.typingFontSize === 'string' &&
    VALID_FONT_SIZES.has(obj.typingFontSize as TypingFontSize)
      ? (obj.typingFontSize as TypingFontSize)
      : DEFAULT_PREFERENCES.typingFontSize;

  const caretStyle =
    typeof obj.caretStyle === 'string' && VALID_CARET_STYLES.has(obj.caretStyle as CaretStyle)
      ? (obj.caretStyle as CaretStyle)
      : DEFAULT_PREFERENCES.caretStyle;

  const reducedMotion =
    typeof obj.reducedMotion === 'string' &&
    VALID_REDUCED_MOTION.has(obj.reducedMotion as ReducedMotionPreference)
      ? (obj.reducedMotion as ReducedMotionPreference)
      : DEFAULT_PREFERENCES.reducedMotion;

  return {
    autoIndent:
      typeof obj.autoIndent === 'boolean' ? obj.autoIndent : DEFAULT_PREFERENCES.autoIndent,
    autoPauseEnabled:
      typeof obj.autoPauseEnabled === 'boolean'
        ? obj.autoPauseEnabled
        : DEFAULT_PREFERENCES.autoPauseEnabled,
    autoPauseSeconds,
    errorBehavior,
    backspaceMode,
    typingFontSize,
    caretStyle,
    reducedMotion,
    adaptiveHistory: obj.historyEnabled === true && obj.adaptiveHistory === true,
    historyEnabled:
      typeof obj.historyEnabled === 'boolean'
        ? obj.historyEnabled
        : DEFAULT_PREFERENCES.historyEnabled,
  };
}

export function readPreferences(): AppPreferences {
  if (typeof window === 'undefined') return { ...DEFAULT_PREFERENCES };
  try {
    const raw = window.localStorage.getItem(PREFERENCES_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PREFERENCES };
    return validatePreferences(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function writePreferences(prefs: AppPreferences): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(
      PREFERENCES_STORAGE_KEY,
      JSON.stringify(validatePreferences(prefs))
    );
    return true;
  } catch {
    return false;
  }
}

export function resetPreferences(): AppPreferences {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(PREFERENCES_STORAGE_KEY);
    } catch {
      // Ignore unavailable storage.
    }
  }
  return { ...DEFAULT_PREFERENCES };
}

export function watchPreferences(onChange: (prefs: AppPreferences) => void) {
  function update(event: StorageEvent) {
    if (event.key === null || event.key === PREFERENCES_STORAGE_KEY) onChange(readPreferences());
  }
  window.addEventListener('storage', update);
  return () => window.removeEventListener('storage', update);
}
