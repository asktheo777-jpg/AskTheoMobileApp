
export const vibrate = (pattern: number | number[] = 10) => {
  // Check if navigator.vibrate is supported (mostly Android & mobile browsers)
  if (typeof navigator !== 'undefined' && navigator.vibrate) {
    try {
      navigator.vibrate(pattern);
    } catch (e) {
      // Ignore errors if vibration fails or is blocked
    }
  }
};

export const HapticPatterns = {
  Soft: 5,     // Very subtle (typing, toggles)
  Light: 10,    // Standard click (buttons, selection)
  Medium: 30,   // Navigation actions (tabs, next/prev)
  Heavy: 50,    // Major actions (send, delete)
  Success: [10, 30, 10] // Double tap for success
};
