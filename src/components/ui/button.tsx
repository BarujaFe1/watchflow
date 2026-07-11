import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';
export const Button = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'outline'; size?: 'sm' | 'md' }>(({ className, variant = 'primary', size = 'md', ...props }, ref) => (
  <button ref={ref} className={cn('inline-flex items-center justify-center gap-2 rounded-xl font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper disabled:pointer-events-none disabled:opacity-45', size === 'sm' ? 'h-9 px-3 text-sm' : 'h-11 px-4', variant === 'primary' && 'bg-copper text-ink hover:bg-copper-light', variant === 'ghost' && 'text-cream hover:bg-surface-2', variant === 'outline' && 'border border-line text-cream hover:border-copper', className)} {...props} />
));
Button.displayName = 'Button';
