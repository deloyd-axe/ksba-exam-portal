import { useCallback, useEffect, useRef, useState } from 'react';

const BLACKOUT_CLASS = 'exam-blackout-active';

function setDomBlackout(active: boolean) {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle(BLACKOUT_CLASS, active);
}

// Multi-layer client-side exam integrity guard:
// 1. Zero-latency synchronous DOM blackout (hides questions in <1ms before React renders).
// 2. Intercepts Android 3-finger screenshot gestures (touches.length >= 3) before capture completes.
// 3. Re-arms reliably across repeated captures via visibility, blur, pagehide, freeze, beforeprint,
//    and a lightweight focus heartbeat so protection never "gives up" after the first trigger.
// 4. Blocks text selection, copy/cut/paste, right-click, print, save, and DevTools shortcuts.
export function useExamProtection(
  enabled: boolean,
  onShieldTriggered?: () => void,
): { isShielded: boolean; dismissShield: () => void } {
  const [isShielded, setIsShielded] = useState(false);
  const shieldedRef = useRef(false);
  const lastDismissedAtRef = useRef(0);
  const callbackRef = useRef(onShieldTriggered);
  callbackRef.current = onShieldTriggered;

  const dismissShield = useCallback(() => {
    lastDismissedAtRef.current = Date.now();
    shieldedRef.current = false;
    setDomBlackout(false);
    setIsShielded(false);
    try {
      window.focus();
    } catch {
      // Ignore if browser restricts programmatic focus.
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      shieldedRef.current = false;
      setDomBlackout(false);
      setIsShielded(false);
      return;
    }

    const triggerShield = (force = false) => {
      // Synchronous DOM blackout first — hides exam sheet before the next compositor paint.
      setDomBlackout(true);

      if (!shieldedRef.current) {
        if (!force && Date.now() - lastDismissedAtRef.current < 250) {
          setDomBlackout(false);
          return;
        }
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

      if (event.key === 'PrintScreen' || event.code === 'PrintScreen') {
        event.preventDefault();
        triggerShield(true);
        void navigator.clipboard?.writeText('').catch(() => {});
        return;
      }

      // Windows Snipping Tool (Win+Shift+S), macOS screenshots (Cmd+Shift+3/4/5/6), Print, Save
      const isCaptureShortcut =
        (mod && event.shiftKey && ['s', '3', '4', '5', '6'].includes(key)) ||
        (mod && key === 'p');

      if (isCaptureShortcut) {
        event.preventDefault();
        triggerShield(true);
        return;
      }

      const blockedShortcut =
        (mod && ['c', 'x', 'v', 'a', 's', 'u'].includes(key)) ||
        (mod && event.shiftKey && ['i', 'j', 'c'].includes(key)) ||
        event.key === 'F12';

      if (blockedShortcut) {
        event.preventDefault();
      }
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.key === 'PrintScreen' || event.code === 'PrintScreen') {
        triggerShield(true);
        void navigator.clipboard?.writeText('').catch(() => {});
      }
    };

    // Android 3-finger screenshot gesture interception (fires on touchstart BEFORE OS captures screen)
    const handleMultiTouch = (event: TouchEvent) => {
      if (event.touches.length >= 3) {
        triggerShield(true);
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden || document.visibilityState !== 'visible') {
        triggerShield(true);
      }
    };

    const handleWindowBlur = () => {
      triggerShield(false);
    };

    const handlePageHide = () => {
      triggerShield(true);
    };

    const handleBeforePrint = () => {
      triggerShield(true);
    };

    // Heartbeat catches silent focus loss on mobile (Quick Settings shade, split-screen,
    // picture-in-picture, or repeated OS captures where window.blur does not re-fire).
    const focusPoll = window.setInterval(() => {
      if (shieldedRef.current) return;
      if (Date.now() - lastDismissedAtRef.current < 500) return;
      if (document.hidden || document.visibilityState !== 'visible' || !document.hasFocus()) {
        triggerShield(true);
      }
    }, 350);

    document.addEventListener('copy', blockEvent);
    document.addEventListener('cut', blockEvent);
    document.addEventListener('paste', blockEvent);
    document.addEventListener('contextmenu', blockEvent);
    document.addEventListener('selectstart', blockEvent);
    document.addEventListener('dragstart', blockEvent);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('freeze', handlePageHide);
    window.addEventListener('keydown', handleKeyDown, { capture: true });
    window.addEventListener('keyup', handleKeyUp, { capture: true });
    window.addEventListener('touchstart', handleMultiTouch, { capture: true, passive: true });
    window.addEventListener('touchmove', handleMultiTouch, { capture: true, passive: true });
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('beforeprint', handleBeforePrint);

    return () => {
      window.clearInterval(focusPoll);
      setDomBlackout(false);
      document.removeEventListener('copy', blockEvent);
      document.removeEventListener('cut', blockEvent);
      document.removeEventListener('paste', blockEvent);
      document.removeEventListener('contextmenu', blockEvent);
      document.removeEventListener('selectstart', blockEvent);
      document.removeEventListener('dragstart', blockEvent);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('freeze', handlePageHide);
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
      window.removeEventListener('keyup', handleKeyUp, { capture: true });
      window.removeEventListener('touchstart', handleMultiTouch, { capture: true });
      window.removeEventListener('touchmove', handleMultiTouch, { capture: true });
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('beforeprint', handleBeforePrint);
    };
  }, [enabled]);

  return {
    isShielded: enabled && isShielded,
    dismissShield,
  };
}
