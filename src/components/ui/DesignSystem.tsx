import React, { useId } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { AlertCircle, CheckCircle2, Info, Loader2 } from 'lucide-react';

/**
 * ClassHub 2.0 Design System
 * Apple-inspired minimal educational UI primitives:
 * - Clean hairline borders (1px)
 * - Subtle single-level elevation
 * - Generous whitespace & crisp typographic hierarchy
 * - Consistent hitboxes (>=40px desktop, >=44px mobile)
 */

interface PageShellProps {
  children: React.ReactNode;
  maxWidth?: 'md' | 'lg' | 'xl' | 'full';
  className?: string;
}

export const PageShell: React.FC<PageShellProps> = ({
  children,
  maxWidth = 'lg',
  className = ''
}) => {
  const widthMap = {
    md: 'max-w-3xl',
    lg: 'max-w-5xl',
    xl: 'max-w-6xl',
    full: 'max-w-full'
  };

  return (
    <div className={`flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 pb-28 lg:pb-12 ${className}`}>
      <div className={`mx-auto w-full ${widthMap[maxWidth]} space-y-5 sm:space-y-6`}>
        {children}
      </div>
    </div>
  );
};

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  meta?: string;
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  meta,
  actions
}) => {
  return (
    <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-1">
      <div className="space-y-1 min-w-0">
        {meta && (
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 tabular-nums">
            {meta}
          </p>
        )}
        <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900 leading-tight text-balance">
          {title}
        </h1>
        {subtitle && (
          <p className="text-xs sm:text-sm text-slate-500 leading-relaxed max-w-2xl">
            {subtitle}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {actions}
        </div>
      )}
    </header>
  );
};

interface SurfaceCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  subtle?: boolean;
}

export const SurfaceCard: React.FC<SurfaceCardProps> = ({
  children,
  padding = 'md',
  subtle = false,
  className = '',
  ...rest
}) => {
  const padClasses = {
    none: '',
    sm: 'p-4',
    md: 'p-5 sm:p-6',
    lg: 'p-6 sm:p-7'
  };

  return (
    <div
      className={`rounded-2xl border border-slate-200/80 ${
        subtle ? 'bg-slate-50/70' : 'bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]'
      } ${padClasses[padding]} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
};

export const SectionLabel: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = ''
}) => (
  <h2 className={`text-[11px] font-semibold uppercase tracking-wider text-slate-400 ${className}`}>
    {children}
  </h2>
);

type ButtonVariant = 'primary' | 'secondary' | 'subtle' | 'danger' | 'ghost';
type ButtonSize = 'sm' | 'md';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  children,
  className = '',
  disabled,
  ...rest
}) => {
  const variantClasses: Record<ButtonVariant, string> = {
    primary:
      'bg-[#2563EB] hover:bg-[#1D4ED8] text-white border border-transparent shadow-[0_1px_2px_rgba(37,99,235,0.18)]',
    secondary:
      'bg-white hover:bg-slate-50 text-slate-800 border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.03)]',
    subtle:
      'bg-slate-100/90 hover:bg-slate-200/70 text-slate-700 border border-transparent',
    danger:
      'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/80',
    ghost:
      'bg-transparent hover:bg-slate-100/80 text-slate-600 hover:text-slate-900 border border-transparent'
  };

  const sizeClasses: Record<ButtonSize, string> = {
    sm: 'min-h-[36px] px-3 py-1.5 text-xs rounded-xl gap-1.5',
    md: 'min-h-[42px] px-4 py-2 text-xs sm:text-[13px] rounded-xl gap-2'
  };

  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...rest}
    >
      {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" /> : icon}
      {children}
    </button>
  );
};

interface InputFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
  error?: string | null;
}

export const InputField: React.FC<InputFieldProps> = ({
  label,
  hint,
  error,
  className = '',
  id,
  ...rest
}) => {
  const inputId = id || `field-${label.toLowerCase().replace(/\s+/g, '-')}`;
  return (
    <div className="space-y-1.5 w-full min-w-0">
      <label htmlFor={inputId} className="block text-xs font-semibold text-slate-700">
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={Boolean(error)}
        className={`block w-full min-w-0 max-w-full box-border appearance-none h-[44px] sm:h-[42px] min-h-[44px] sm:min-h-[42px] px-3 sm:px-3.5 py-2 rounded-xl border bg-white text-base sm:text-sm leading-normal text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors duration-150 [&::-webkit-date-and-time-value]:text-left ${
          error
            ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
            : 'border-slate-200/90 focus:border-blue-500 focus:ring-blue-500/15'
        } ${className}`}
        {...rest}
      />
      {error ? (
        <p className="text-[11px] font-medium text-rose-600 flex items-center gap-1">
          <AlertCircle className="w-3 h-3 shrink-0" />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p className="text-[11px] text-slate-400">{hint}</p>
      ) : null}
    </div>
  );
};

interface TextareaFieldProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  hint?: string;
  error?: string | null;
}

export const TextareaField: React.FC<TextareaFieldProps> = ({
  label,
  hint,
  error,
  className = '',
  id,
  ...rest
}) => {
  const inputId = id || `textarea-${label.toLowerCase().replace(/\s+/g, '-')}`;
  return (
    <div className="space-y-1.5 w-full min-w-0">
      <label htmlFor={inputId} className="block text-xs font-semibold text-slate-700">
        {label}
      </label>
      <textarea
        id={inputId}
        aria-invalid={Boolean(error)}
        className={`block w-full min-w-0 max-w-full box-border px-3 sm:px-3.5 py-2.5 rounded-xl border bg-white text-base sm:text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors duration-150 resize-y ${
          error
            ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
            : 'border-slate-200/90 focus:border-blue-500 focus:ring-blue-500/15'
        } ${className}`}
        {...rest}
      />
      {error ? (
        <p className="text-[11px] font-medium text-rose-600 flex items-center gap-1">
          <AlertCircle className="w-3 h-3 shrink-0" />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p className="text-[11px] text-slate-400">{hint}</p>
      ) : null}
    </div>
  );
};

interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
}

interface SegmentedControlProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  className = ''
}: SegmentedControlProps<T>) {
  const controlId = useId();
  return (
    <div
      className={`inline-flex items-center p-1 rounded-xl bg-slate-100/90 border border-slate-200/60 ${className}`}
      role="tablist"
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={`relative min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.97] ${
              active ? 'text-slate-900' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            {active && (
              <motion.span
                layoutId={`seg-thumb-${controlId}`}
                transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                className="absolute inset-0 bg-white rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.08)]"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {opt.icon}
              <span>{opt.label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action
}) => (
  <div className="rounded-2xl border border-dashed border-slate-200 bg-white/60 px-6 py-10 text-center space-y-3">
    <div className="w-11 h-11 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
      {icon}
    </div>
    <div className="space-y-1 max-w-sm mx-auto">
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      <p className="text-xs text-slate-500 leading-relaxed">{description}</p>
    </div>
    {action && <div className="pt-1 flex justify-center">{action}</div>}
  </div>
);

export const LoadingState: React.FC<{ label?: string }> = ({ label = 'Caricamento...' }) => (
  <div className="flex flex-col items-center justify-center py-14 gap-2.5 text-slate-500">
    <Loader2 className="w-5 h-5 animate-spin text-[#2563EB]" />
    <span className="text-xs font-medium">{label}</span>
  </div>
);

interface InlineAlertProps {
  tone?: 'info' | 'success' | 'warning' | 'danger';
  title?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export const InlineAlert: React.FC<InlineAlertProps> = ({
  tone = 'info',
  title,
  children,
  action,
  className = ''
}) => {
  const styles = {
    info: 'bg-blue-50/70 border-blue-200/80 text-blue-900',
    success: 'bg-emerald-50/70 border-emerald-200/80 text-emerald-900',
    warning: 'bg-amber-50/70 border-amber-200/80 text-amber-900',
    danger: 'bg-rose-50/70 border-rose-200/80 text-rose-900'
  };

  const icons = {
    info: <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />,
    success: <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />,
    warning: <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />,
    danger: <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
  };

  return (
    <div className={`rounded-xl border px-3.5 py-3 flex items-start justify-between gap-3 text-xs ${styles[tone]} ${className}`}>
      <div className="flex items-start gap-2.5 min-w-0">
        {icons[tone]}
        <div className="space-y-0.5 leading-relaxed">
          {title && <p className="font-semibold">{title}</p>}
          <div className="opacity-90">{children}</div>
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
};

export const ToastBanner: React.FC<{ message: string | null; icon?: React.ReactNode }> = ({
  message,
  icon
}) => (
  <AnimatePresence>
    {message && (
      <motion.div
        initial={{ opacity: 0, y: -14, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -14, scale: 0.96 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="fixed top-4 right-4 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-lg text-xs sm:text-sm flex items-center gap-2 border border-slate-800 font-medium"
      >
        {icon || <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
        <span>{message}</span>
      </motion.div>
    )}
  </AnimatePresence>
);
