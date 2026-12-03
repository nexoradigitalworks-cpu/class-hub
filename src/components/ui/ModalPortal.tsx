import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';

interface ModalPortalProps {
  isOpen: boolean;
  onClose?: () => void;
  closeOnBackdrop?: boolean;
  closeOnEscape?: boolean;
  zIndexClass?: string;
  backdropClassName?: string;
  containerClassName?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}

/**
 * Renders modals directly inside document.body via React Portal so CSS transforms
 * (like Framer Motion drawers/page transitions) never clip or trap fixed overlays.
 */
export const ModalPortal: React.FC<ModalPortalProps> = ({
  isOpen,
  onClose,
  closeOnBackdrop = true,
  closeOnEscape = true,
  zIndexClass = 'z-[90]',
  backdropClassName = 'bg-slate-900/50 backdrop-blur-xs',
  containerClassName = 'flex items-center justify-center p-3 sm:p-4',
  maxWidthClass = '',
  children
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (closeOnEscape && e.key === 'Escape' && onClose) {
        e.stopPropagation();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, closeOnEscape, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className={`fixed inset-0 ${zIndexClass} ${containerClassName} overflow-y-auto`}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`fixed inset-0 ${backdropClassName} transition-opacity`}
        onClick={() => {
          if (closeOnBackdrop && onClose) onClose();
        }}
        aria-hidden="true"
      />
      <div
        className={`relative z-10 w-full ${maxWidthClass} flex items-center justify-center my-auto`.trim()}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>,
    document.body
  );
};
