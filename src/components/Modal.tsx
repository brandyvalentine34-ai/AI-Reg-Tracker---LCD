import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import { cx } from './ui';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not(:disabled)',
  'input:not(:disabled)',
  'select:not(:disabled)',
  'textarea:not(:disabled)',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) => !el.hasAttribute('disabled') && el.getAttribute('aria-hidden') !== 'true' && el.offsetParent !== null,
  );
}

/**
 * Accessible modal/drawer shell implementing WAI-ARIA Dialog (Modal) pattern:
 * - Moves initial focus inside the dialog on open
 * - Traps Tab and Shift+Tab focus strictly inside the dialog surface
 * - Closes on Escape or backdrop click
 * - Locks document scroll while open and restores focus on close
 */
export function ModalShell({
  open,
  onClose,
  labelledBy,
  describedBy,
  initialFocusRef,
  align = 'center',
  panelClassName,
  children,
}: {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  describedBy?: string;
  initialFocusRef?: RefObject<HTMLElement | null>;
  align?: 'center' | 'right' | 'bottom' | 'top';
  panelClassName?: string;
  children: ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const prevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTarget =
      initialFocusRef?.current ??
      (panelRef.current ? getFocusableElements(panelRef.current)[0] ?? panelRef.current : null);
    focusTarget?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab' || !panelRef.current) return;

      const focusables = getFocusableElements(panelRef.current);
      if (focusables.length === 0) {
        e.preventDefault();
        panelRef.current.focus();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;
      const inside = active ? panelRef.current.contains(active) : false;

      if (e.shiftKey) {
        if (!inside || active === first) {
          e.preventDefault();
          last.focus();
        }
      } else if (!inside || active === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      if (prevFocus && document.body.contains(prevFocus)) {
        prevFocus.focus();
      }
    };
  }, [open, initialFocusRef]);

  if (!open) return null;

  return (
    <div
      className={cx(
        'fixed inset-0 z-50 flex',
        align === 'right' && 'justify-end',
        align === 'center' && 'items-end justify-center sm:items-center sm:p-4',
        align === 'bottom' && 'items-end justify-center sm:items-center sm:p-4',
        align === 'top' && 'items-start justify-center p-3 pt-10 sm:p-4 sm:pt-[11vh]',
      )}
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/45 backdrop-blur-[2px] transition-opacity"
      />
      <div
        ref={panelRef}
        tabIndex={-1}
        className={cx(
          'relative z-10 bg-white shadow-2xl focus:outline-none',
          align === 'right' && 'flex h-full w-full max-w-2xl flex-col animate-drawer-in',
          align === 'center' && 'w-full max-w-lg rounded-t-2xl sm:rounded-2xl animate-sheet-in',
          align === 'bottom' && 'flex max-h-[88vh] w-full max-w-lg flex-col rounded-t-2xl sm:rounded-2xl animate-sheet-in',
          align === 'top' && 'flex max-h-[80vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl animate-sheet-in',
          panelClassName,
        )}
      >
        {children}
      </div>
    </div>
  );
}
