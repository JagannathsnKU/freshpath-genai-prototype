import { useState, useEffect } from 'react';

/**
 * Typewriter effect: reveals `text` character by character.
 * @param text Full string to reveal
 * @param speedMs Delay between characters
 * @param startDelayMs Delay before starting
 * @param enabled When false, shows full text immediately
 */
export function useTypewriter(
  text: string,
  speedMs = 24,
  startDelayMs = 400,
  enabled = true
): string {
  const [display, setDisplay] = useState(enabled ? '' : text);

  useEffect(() => {
    if (!enabled) {
      setDisplay(text);
      return;
    }
    setDisplay('');
    const start = setTimeout(() => {
      let i = 0;
      const id = setInterval(() => {
        i += 1;
        setDisplay(text.slice(0, i));
        if (i >= text.length) clearInterval(id);
      }, speedMs);
      return () => clearInterval(id);
    }, startDelayMs);
    return () => clearTimeout(start);
  }, [text, speedMs, startDelayMs, enabled]);

  return display;
}
