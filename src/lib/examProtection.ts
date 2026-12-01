import { useEffect, useRef, useState } from 'react';

// Client-side exam integrity guard: blocks text selection, copy/cut/paste, right-click,
// print/save/screenshot shortcuts, and obscures questions on PrintScreen or window blur.
export function useExamProtection(
  enabled: boolean,
  onShieldTriggered?: () => void,
): { isShielded: boolean; dismissShield: () => void } {
  const [isShielded, setIsShielded] = useState(false);
  const shieldedRef = useRef(false);
  const callbackRef = useRef(onShieldTriggered);
  callbackRef.current = onShieldTriggered;

  useEffect(() => {
    if (!enabled) {
      shieldedRef.current = false;
      setIsShielded(false);
      return;
    }

    const triggerShield = () => {
      if (!shieldedRef.current) {
        shieldedRef.current = true;
        setIsShielded(true);
        callbackRef.current?.();
      }
    };

    const blockEvent = (event: Event) => {
      event.preventDefault();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      const mod = event.ctrlKey || event.metaKey;

      if (event.key === 'PrintScreen') {
        event.preventDefault();
        triggerShield();
        void navigator.clipboard?.writeText('').catch(() => {});
        return;
      }

      const blockedShortcut =
        (mod && ['c', 'x', 'v', 'a', 'p', 's', 'u'].includes(key)) ||
        (mod && event.shiftKey && ['i', 'j', 'c', 's', '3', '4', '5'].includes(key)) ||
        event.key === 'F12';

      if (blockedShortcut) {
        event.preventDefault();
        if (key === 'p' || (mod && event.shiftKey && ['s', '3', '4', '5'].includes(key))) {
          triggerShield();
        }
      }
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.key === 'PrintScreen') {
        triggerShield();
        void navigator.clipboard?.writeText('').catch(() => {});
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        triggerShield();
      }
    };

    const handleWindowBlur = () => {
      triggerShield();
    };

    document.addEventListener('copy', blockEvent);
    document.addEventListener('cut', blockEvent);
    document.addEventListener('paste', blockEvent);
    document.addEventListener('contextmenu', blockEvent);
    document.addEventListener('selectstart', blockEvent);
    document.addEventListener('dragstart', blockEvent);
    window.addEventListener('keydown', handleKeyDown, { capture: true });
    window.addEventListener('keyup', handleKeyUp, { capture: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);

    return () => {
      document.removeEventListener('copy', blockEvent);
      document.removeEventListener('cut', blockEvent);
      document.removeEventListener('paste', blockEvent);
      document.removeEventListener('contextmenu', blockEvent);
      document.removeEventListener('selectstart', blockEvent);
      document.removeEventListener('dragstart', blockEvent);
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
      window.removeEventListener('keyup', handleKeyUp, { capture: true });
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [enabled]);

  return {
    isShielded: enabled && isShielded,
    dismissShield: () => {
      shieldedRef.current = false;
      setIsShielded(false);
    },
  };
}
