import PropTypes from 'prop-types';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { STATUS_BADGE_CLASSES } from '../constants';

export function Button({ variant = 'primary', className = '', children, ...props }) {
  const variants = {
    primary: 'bg-accent text-white hover:bg-accent-mid dark:text-bg-primary',
    secondary: 'bg-bg-alt text-txt-primary border border-bdr hover:border-accent',
    ghost: 'text-txt-secondary hover:bg-bg-alt hover:text-txt-primary',
    danger: 'bg-[#991B1B] text-white hover:bg-[#7F1D1D]',
  };
  return (
    <button
      className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-4 py-2 text-[14px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
Button.propTypes = {
  variant: PropTypes.oneOf(['primary', 'secondary', 'ghost', 'danger']),
  className: PropTypes.string,
  children: PropTypes.node,
};

export function Badge({ status, children }) {
  return (
    <motion.span
      layout
      className={`label-text inline-flex items-center rounded-full px-2.5 py-1 ${STATUS_BADGE_CLASSES[status] || STATUS_BADGE_CLASSES.draft}`}
      key={status}
      initial={{ opacity: 0.4 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
    >
      {children || status}
    </motion.span>
  );
}
Badge.propTypes = { status: PropTypes.string.isRequired, children: PropTypes.node };

export function Card({ className = '', children, ...props }) {
  return (
    <div className={`card p-4 ${className}`} {...props}>
      {children}
    </div>
  );
}
Card.propTypes = { className: PropTypes.string, children: PropTypes.node };

export function Input({ label, id, className = '', ...props }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="label-text mb-1.5 block">
          {label}
        </label>
      )}
      <input id={id} className="input-base" {...props} />
    </div>
  );
}
Input.propTypes = { label: PropTypes.string, id: PropTypes.string, className: PropTypes.string };

export function Select({ label, id, options, className = '', ...props }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="label-text mb-1.5 block">
          {label}
        </label>
      )}
      <select id={id} className="input-base" {...props}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}
Select.propTypes = {
  label: PropTypes.string,
  id: PropTypes.string,
  options: PropTypes.arrayOf(
    PropTypes.shape({ value: PropTypes.any, label: PropTypes.string })
  ).isRequired,
  className: PropTypes.string,
};

export function Textarea({ label, id, className = '', ...props }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="label-text mb-1.5 block">
          {label}
        </label>
      )}
      <textarea id={id} className="input-base min-h-[88px]" {...props} />
    </div>
  );
}
Textarea.propTypes = { label: PropTypes.string, id: PropTypes.string, className: PropTypes.string };

/**
 * Modal — centered dialog on desktop, bottom sheet on mobile.
 * Traps focus while open; focus returns to the trigger on close.
 */
export function Modal({ open, onClose, title, children, wide = false }) {
  const ref = useRef(null);
  const prevFocus = useRef(null);

  useEffect(() => {
    if (open) {
      prevFocus.current = document.activeElement;
      const t = setTimeout(() => {
        ref.current?.querySelector('input, select, textarea, button')?.focus();
      }, 50);
      return () => clearTimeout(t);
    }
    prevFocus.current?.focus?.();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab' && ref.current) {
        const focusables = ref.current.querySelectorAll(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
        >
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={`card max-h-[92vh] w-full overflow-y-auto rounded-b-none p-5 sm:rounded-xl ${wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'}`}
            initial={{ scale: 0.96, opacity: 0, y: 24 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.96, opacity: 0, y: 24 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-[16px] font-semibold">{title}</h2>
              <button
                onClick={onClose}
                aria-label="Close dialog"
                className="rounded-lg p-2 text-txt-muted hover:bg-bg-alt hover:text-txt-primary"
              >
                <X size={18} strokeWidth={1.5} />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
Modal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  title: PropTypes.string,
  children: PropTypes.node,
  wide: PropTypes.bool,
};

export function EmptyState({ headline, sub, actionLabel, onAction, icon = '🐾' }) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-12 text-center">
      <svg width="96" height="72" viewBox="0 0 96 72" aria-hidden="true">
        <ellipse cx="48" cy="60" rx="36" ry="8" className="fill-bg-alt" />
        <circle cx="48" cy="30" r="22" className="fill-accent-light" />
        <text x="48" y="40" textAnchor="middle" fontSize="26">
          {icon}
        </text>
      </svg>
      <h3 className="text-[16px] font-semibold">{headline}</h3>
      {sub && <p className="max-w-sm text-[13px] text-txt-secondary">{sub}</p>}
      {actionLabel && (
        <Button onClick={onAction} className="mt-1">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
EmptyState.propTypes = {
  headline: PropTypes.string.isRequired,
  sub: PropTypes.string,
  actionLabel: PropTypes.string,
  onAction: PropTypes.func,
  icon: PropTypes.string,
};

export function Skeleton({ className = '' }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />;
}
Skeleton.propTypes = { className: PropTypes.string };

export function PageHeader({ title, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-[32px] font-bold leading-tight">{title}</h1>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}
PageHeader.propTypes = { title: PropTypes.string.isRequired, children: PropTypes.node };
