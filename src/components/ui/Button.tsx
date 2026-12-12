import type { ButtonHTMLAttributes } from 'react';
import { cn } from '../../lib/utils';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'accent' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2 font-medium rounded-xl transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-700 dark:focus-visible:ring-gold-400 disabled:opacity-50 disabled:pointer-events-none active:scale-[0.98] cursor-pointer',
        size === 'sm' && 'min-h-[40px] px-3.5 py-1.5 text-xs',
        size === 'md' && 'min-h-[44px] px-5 py-2.5 text-sm',
        size === 'lg' && 'min-h-[48px] px-6 py-3 text-sm',
        variant === 'primary' &&
          'bg-navy-900 text-white hover:bg-navy-800 dark:bg-gold-500 dark:text-navy-950 dark:hover:bg-gold-400',
        variant === 'accent' &&
          'bg-gold-500 text-navy-950 font-semibold hover:bg-gold-400',
        variant === 'outline' &&
          'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800',
        variant === 'ghost' &&
          'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800',
        variant === 'danger' &&
          'bg-red-600 text-white hover:bg-red-700',
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
