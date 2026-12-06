'use client';

import { Fragment, ReactNode, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './Button';

export interface DropdownItem {
  label?: string;
  value?: string;
  icon?: ReactNode;
  disabled?: boolean;
  danger?: boolean;
  divider?: boolean;
  shortcut?: string;
}

interface DropdownProps {
  trigger: ReactNode;
  items: DropdownItem[];
  onSelect: (value: string) => void;
  align?: 'left' | 'right';
  width?: number | 'trigger';
  maxHeight?: number;
  closeOnSelect?: boolean;
}

export function Dropdown({
  trigger,
  items,
  onSelect,
  align = 'left',
  width = 'trigger',
  maxHeight = 280,
  closeOnSelect = true,
}: DropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isOpen) return;

      if (event.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const handleItemClick = (value: string) => {
    onSelect(value);
    if (closeOnSelect) setIsOpen(false);
  };

  const dropdownContent = (
    <Fragment>
      <div
        ref={triggerRef}
        onClick={() => setIsOpen(!isOpen)}
        className="inline-block"
      >
        {trigger}
      </div>

      {isOpen && (
        <div
          ref={dropdownRef}
          className={cn(
            'fixed z-50 mt-1.5 min-w-[160px] bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700',
            'animate-scale-in',
            'overflow-hidden',
            align === 'right' ? 'right-0' : 'left-0',
            width === 'trigger' ? 'w-[200px]' : typeof width === 'number' ? `w-[${width}px]` : ''
          )}
          style={{ maxHeight }}
          role="menu"
        >
          {items.map((item, index) => (
            <Fragment key={index}>
              {item.divider && index > 0 && (
                <div className="h-px bg-gray-200 dark:bg-gray-700 my-1" role="separator" />
              )}
              {!item.divider && item.value && (
                <button
                  role="menuitem"
                  tabIndex={-1}
                  onClick={() => !item.disabled && handleItemClick(item.value!)}
                  disabled={item.disabled}
                  className={cn(
                    'w-full px-4 py-2.5 text-left text-sm flex items-center gap-3 transition-colors',
                    'focus:outline-none focus:bg-gray-100 dark:focus:bg-gray-700',
                    item.disabled
                      ? 'opacity-50 cursor-not-allowed text-gray-400 dark:text-gray-500'
                      : item.danger
                      ? 'text-danger-600 dark:text-danger-400 hover:bg-danger-50'
                      : 'text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700'
                  )}
                >
                  {item.icon && <span className="w-5 h-5 flex-shrink-0">{item.icon}</span>}
                  <span className="flex-1">{item.label ?? ''}</span>
                  {item.shortcut && (
                    <kbd className="px-2 py-0.5 text-xs bg-gray-100 dark:bg-gray-700 rounded text-gray-500 dark:text-gray-400 font-mono">
                      {item.shortcut}
                    </kbd>
                  )}
                </button>
              )}
            </Fragment>
          ))}
        </div>
      )}
    </Fragment>
  );

  if (typeof window === 'undefined') return <>{trigger}</>;

  return createPortal(dropdownContent, document.body);
}

interface SelectProps {
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string; icon?: ReactNode; disabled?: boolean }[];
  placeholder?: string;
  label?: string;
  error?: string;
  hint?: string;
  disabled?: boolean;
  className?: string;
  id?: string;
}

export function Select({
  value,
  onChange,
  options,
  placeholder,
  label,
  error,
  hint,
  disabled,
  className,
  id,
}: SelectProps) {
  const selectId = id || label?.toLowerCase().replace(/\s+/g, '-');
  const selectedOption = options.find((opt) => opt.value === value);

  return (
    <div className={cn('w-full', className)}>
      {label && (
        <label htmlFor={selectId} className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
          {label}
        </label>
      )}
      <Dropdown
        trigger={
          <Button
            variant="outline"
            fullWidth
            disabled={disabled}
            aria-haspopup="listbox"
            aria-expanded={false}
            className={cn(
              'justify-between',
              error ? 'border-danger-500' : ''
            )}
          >
            <span className={cn('truncate', placeholder && !value && 'text-gray-400')}>
              {selectedOption?.label || placeholder || 'Chọn...'}
            </span>
            <ChevronDown className={cn('w-4 h-4 flex-shrink-0 text-gray-400', !disabled && 'transition-transform')} />
          </Button>
        }
        items={options.map((opt) => ({
          label: opt.label,
          value: opt.value,
          icon: opt.icon,
          disabled: opt.disabled,
        }))}
        onSelect={onChange}
        width="trigger"
      />
      {error && (
        <p className="mt-1.5 text-sm text-danger-600 dark:text-danger-400" role="alert">
          {error}
        </p>
      )}
      {hint && !error && (
        <p className="mt-1.5 text-sm text-gray-500 dark:text-gray-400">
          {hint}
        </p>
      )}
    </div>
  );
}

interface MultiSelectProps {
  values: string[];
  onChange: (values: string[]) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
  label?: string;
  error?: string;
  hint?: string;
  disabled?: boolean;
  className?: string;
  maxDisplay?: number;
}

export function MultiSelect({
  values,
  onChange,
  options,
  placeholder,
  label,
  error,
  hint,
  disabled,
  className,
  maxDisplay = 2,
}: MultiSelectProps) {
  const selectedOptions = options.filter((opt) => values.includes(opt.value));

  const handleToggle = (value: string) => {
    const newValues = values.includes(value)
      ? values.filter((v) => v !== value)
      : [...values, value];
    onChange(newValues);
  };

  return (
    <div className={cn('w-full', className)}>
      {label && (
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
          {label}
        </label>
      )}
      <Dropdown
        trigger={
          <Button
            variant="outline"
            fullWidth
            disabled={disabled}
            className={cn('justify-between', error ? 'border-danger-500' : '')}
          >
            <div className="flex flex-wrap gap-1.5">
              {selectedOptions.slice(0, maxDisplay).map((opt) => (
                <span
                  key={opt.value}
                  className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 text-sm rounded-full"
                >
                  {opt.label}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggle(opt.value);
                    }}
                    className="hover:text-primary-900 dark:hover:text-primary-100"
                    aria-label={`Remove ${opt.label}`}
                  >
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </span>
              ))}
              {selectedOptions.length > maxDisplay && (
                <span className="px-2 py-0.5 text-sm text-gray-500 dark:text-gray-400">
                  +{selectedOptions.length - maxDisplay} more
                </span>
              )}
              {values.length === 0 && (
                <span className="text-gray-400">{placeholder || 'Chọn...'}</span>
              )}
            </div>
            <ChevronDown className="w-4 h-4 flex-shrink-0 text-gray-400" />
          </Button>
        }
        items={options.map((opt) => ({
          label: opt.label,
          value: opt.value,
          icon: values.includes(opt.value) ? (
            <Check className="w-4 h-4 text-primary-600" />
          ) : undefined,
        }))}
        onSelect={handleToggle}
        closeOnSelect={false}
        width="trigger"
      />
      {error && (
        <p className="mt-1.5 text-sm text-danger-600 dark:text-danger-400" role="alert">
          {error}
        </p>
      )}
      {hint && !error && (
        <p className="mt-1.5 text-sm text-gray-500 dark:text-gray-400">
          {hint}
        </p>
      )}
    </div>
  );
}