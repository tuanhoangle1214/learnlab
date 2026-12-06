'use client';

import { HTMLAttributes, forwardRef } from 'react';
import { cn } from '@/lib/utils';

export interface ProgressProps extends HTMLAttributes<HTMLDivElement> {
  value: number;
  max?: number;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'danger';
  showLabel?: boolean;
  label?: string;
  striped?: boolean;
  animated?: boolean;
  rounded?: boolean;
}

const Progress = forwardRef<HTMLDivElement, ProgressProps>(
  (
    {
      value,
      max = 100,
      size = 'md',
      variant = 'default',
      showLabel = false,
      label,
      striped = false,
      animated = false,
      rounded = true,
      className,
      ...props
    },
    ref
  ) => {
    const percentage = Math.min(Math.max((value / max) * 100, 0), 100);

    const sizeClasses = {
      sm: 'h-1.5',
      md: 'h-2.5',
      lg: 'h-4',
    };

    const variantClasses = {
      default: 'bg-primary-600',
      primary: 'bg-primary-600',
      success: 'bg-success-500',
      warning: 'bg-warning-500',
      danger: 'bg-danger-500',
    };

    return (
      <div ref={ref} className={cn('w-full', className)} {...props}>
        {(showLabel || label) && (
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              {label || `${Math.round(percentage)}%`}
            </span>
            {showLabel && (
              <span className="text-sm text-gray-500 dark:text-gray-400 font-mono">
                {Math.round(percentage)}%
              </span>
            )}
          </div>
        )}
        <div
          className={cn(
            'relative overflow-hidden bg-gray-200 dark:bg-gray-700',
            rounded ? 'rounded-full' : 'rounded-md',
            sizeClasses[size]
          )}
          role="progressbar"
          aria-valuenow={percentage}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={label}
        >
          <div
            className={cn(
              'h-full transition-all duration-500 ease-out',
              variantClasses[variant],
              rounded ? 'rounded-full' : 'rounded-md',
              striped && 'bg-gradient-to-r bg-[length:1rem_1rem]',
              animated && 'animate-pulse'
            )}
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>
    );
  }
);

Progress.displayName = 'Progress';

export interface CircularProgressProps extends HTMLAttributes<HTMLDivElement> {
  value: number;
  max?: number;
  size?: number;
  strokeWidth?: number;
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'danger';
  showLabel?: boolean;
  label?: string;
  className?: string;
}

const variantStrokeClasses = {
  default: 'text-primary-600',
  primary: 'text-primary-600',
  success: 'text-success-500',
  warning: 'text-warning-500',
  danger: 'text-danger-500',
};

export const CircularProgress = forwardRef<HTMLDivElement, CircularProgressProps>(
  (
    {
      value,
      max = 100,
      size = 48,
      strokeWidth = 4,
      variant = 'default',
      showLabel = true,
      label,
      className,
      ...props
    },
    ref
  ) => {
    const percentage = Math.min(Math.max((value / max) * 100, 0), 100);
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (percentage / 100) * circumference;

    return (
      <div
        ref={ref}
        className={cn('relative inline-flex items-center justify-center', className)}
        style={{ width: size, height: size }}
        {...props}
      >
        <svg className="transform -rotate-90" width={size} height={size}>
          <circle
            className="text-gray-200 dark:text-gray-700"
            strokeWidth={strokeWidth}
            stroke="currentColor"
            fill="transparent"
            r={radius}
            cx={size / 2}
            cy={size / 2}
          />
          <circle
            className={cn(
              'transition-all duration-500 ease-out',
              variantStrokeClasses[variant]
            )}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            stroke="currentColor"
            fill="transparent"
            r={radius}
            cx={size / 2}
            cy={size / 2}
          />
        </svg>
        {(showLabel || label) && (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-sm font-semibold text-gray-900 dark:text-white">
              {label || `${Math.round(percentage)}%`}
            </span>
          </div>
        )}
      </div>
    );
  }
);

CircularProgress.displayName = 'CircularProgress';

export interface StepProgressProps {
  steps: { label: string; description?: string; completed?: boolean; current?: boolean }[];
  variant?: 'horizontal' | 'vertical';
  className?: string;
}

export function StepProgress({ steps, variant = 'horizontal', className }: StepProgressProps) {
  return (
    <div className={cn('relative', className)}>
      {variant === 'horizontal' ? (
        <div className="flex items-start">
          {steps.map((step, index) => (
            <div key={index} className="flex flex-1 items-start">
              <div className="flex flex-col items-center">
                <div
                  className={cn(
                    'relative z-10 w-8 h-8 rounded-full border-2 flex items-center justify-center transition-all duration-300',
                    step.completed
                      ? 'bg-success-500 border-success-500 text-white'
                      : step.current
                      ? 'bg-primary-500 border-primary-500 text-white'
                      : 'bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-400'
                  )}
                >
                  {step.completed && (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                  {!step.completed && !step.current && (
                    <span className="text-xs font-bold">{index + 1}</span>
                  )}
                </div>
                <div className="mt-2 text-center w-full px-2">
                  <p className={cn('text-sm font-medium', step.current ? 'text-primary-600 dark:text-primary-400' : 'text-gray-700 dark:text-gray-300')}>
                    {step.label}
                  </p>
                  {step.description && (
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{step.description}</p>
                  )}
                </div>
              </div>
              {index < steps.length - 1 && (
                <div
                  className={cn(
                    'flex-1 h-0.5 mt-4',
                    step.completed ? 'bg-success-500' : 'bg-gray-200 dark:bg-gray-700'
                  )}
                />
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {steps.map((step, index) => (
            <div key={index} className="flex gap-4">
              <div className="relative flex flex-col items-center">
                <div
                  className={cn(
                    'relative z-10 w-8 h-8 rounded-full border-2 flex items-center justify-center transition-all duration-300',
                    step.completed
                      ? 'bg-success-500 border-success-500 text-white'
                      : step.current
                      ? 'bg-primary-500 border-primary-500 text-white'
                      : 'bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-400'
                  )}
                >
                  {step.completed && (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                  {!step.completed && !step.current && (
                    <span className="text-xs font-bold">{index + 1}</span>
                  )}
                </div>
                {index < steps.length - 1 && (
                  <div
                    className={cn(
                      'w-0.5 flex-1 mt-2',
                      step.completed ? 'bg-success-500' : 'bg-gray-200 dark:bg-gray-700'
                    )}
                  />
                )}
              </div>
              <div className="flex-1 pt-1">
                <p className={cn('text-sm font-medium', step.current ? 'text-primary-600 dark:text-primary-400' : 'text-gray-700 dark:text-gray-300')}>
                  {step.label}
                </p>
                {step.description && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{step.description}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export { Progress };