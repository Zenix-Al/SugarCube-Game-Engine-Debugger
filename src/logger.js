/**
 * Centralized debug logger for runtime-noise control.
 */

let debugLoggingEnabled = false;

function safeCall(method, args) {
  try {
    method.apply(console, args);
  } catch {
    // Ignore console errors in constrained environments.
  }
}

export function setDebugLoggingEnabled(enabled) {
  debugLoggingEnabled = Boolean(enabled);
}

export function isDebugLoggingEnabled() {
  return debugLoggingEnabled;
}

export function debugLog(...args) {
  if (!debugLoggingEnabled) return;
  safeCall(console.log, args);
}

export function debugInfo(...args) {
  if (!debugLoggingEnabled) return;
  safeCall(console.info || console.log, args);
}

export function debugWarn(...args) {
  if (!debugLoggingEnabled) return;
  safeCall(console.warn || console.log, args);
}

export function debugError(...args) {
  if (!debugLoggingEnabled) return;
  safeCall(console.error || console.log, args);
}
