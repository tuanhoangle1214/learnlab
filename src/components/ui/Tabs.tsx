'use client';

import { createContext, useContext, useState, ReactNode, HTMLAttributes, forwardRef } from 'react';
import { cn } from '@/lib/utils';

interface TabsContextType {
  activeTab: string;
  onTabChange: (tab: string) => void;
  variant: 'line' | 'enclosed' | 'soft' | 'pills';
}

const TabsContext = createContext<TabsContextType | null>(null);

function useTabsContext() {
  const context = useContext(TabsContext);
  if (!context) {
    throw new Error('Tabs components must be used within Tabs.Root');
  }
  return context;
}

interface TabsRootProps {
  defaultValue: string;
  value?: string;
  onChange?: (value: string) => void;
  variant?: 'line' | 'enclosed' | 'soft' | 'pills';
  children: ReactNode;
  className?: string;
}

export const TabsRoot = forwardRef<HTMLDivElement, TabsRootProps>(
  ({ defaultValue, value, onChange, variant = 'line', children, className, ...props }, ref) => {
    const [activeTab, setActiveTab] = useState(value || defaultValue);

    const handleTabChange = (tab: string) => {
      if (value === undefined) {
        setActiveTab(tab);
      }
      onChange?.(tab);
    };

    return (
      <TabsContext.Provider value={{ activeTab, onTabChange: handleTabChange, variant }}>
        <div ref={ref} className={cn('w-full', className)} {...props}>
          {children}
        </div>
      </TabsContext.Provider>
    );
  }
);

TabsRoot.displayName = 'TabsRoot';

interface TabsListProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  ariaLabel?: string;
}

export const TabsList = forwardRef<HTMLDivElement, TabsListProps>(
  ({ children, ariaLabel, className, ...props }, ref) => {
    const { variant } = useTabsContext();

    const variantStyles = {
      line: 'border-b border-gray-200 dark:border-gray-700',
      enclosed: 'bg-gray-100 dark:bg-gray-800 p-1 rounded-xl',
      soft: 'bg-transparent',
      pills: 'bg-transparent',
    };

    return (
      <div
        ref={ref}
        role="tablist"
        aria-label={ariaLabel}
        className={cn('flex gap-1', variantStyles[variant], className)}
        {...props}
      >
        {children}
      </div>
    );
  }
);

TabsList.displayName = 'TabsList';

interface TabsTriggerProps extends HTMLAttributes<HTMLButtonElement> {
  value: string;
  disabled?: boolean;
  icon?: ReactNode;
}

export const TabsTrigger = forwardRef<HTMLButtonElement, TabsTriggerProps>(
  ({ value, disabled, icon, children, className, ...props }, ref) => {
    const { activeTab, onTabChange, variant } = useTabsContext();
    const isActive = activeTab === value;

    const variantStyles = {
      line: isActive
        ? 'border-b-2 border-primary-600 text-primary-600 dark:text-primary-400'
        : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200',
      enclosed: isActive
        ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
        : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200',
      soft: isActive
        ? 'bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300'
        : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800',
      pills: isActive
        ? 'bg-primary-600 text-white shadow-sm'
        : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800',
    };

    const baseStyles =
      'relative inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed';

    return (
      <button
        ref={ref}
        role="tab"
        aria-selected={isActive}
        aria-controls={`${value}-panel`}
        id={`${value}-trigger`}
        tabIndex={isActive ? 0 : -1}
        disabled={disabled}
        onClick={() => !disabled && onTabChange(value)}
        className={cn(baseStyles, variantStyles[variant], className)}
        {...props}
      >
        {icon}
        {children}
      </button>
    );
  }
);

TabsTrigger.displayName = 'TabsTrigger';

interface TabsContentProps extends HTMLAttributes<HTMLDivElement> {
  value: string;
  forceMount?: boolean;
}

export const TabsContent = forwardRef<HTMLDivElement, TabsContentProps>(
  ({ value, forceMount = false, children, className, ...props }, ref) => {
    const { activeTab, variant } = useTabsContext();
    const isActive = activeTab === value;

    if (!forceMount && !isActive) return null;

    const variantStyles = {
      line: 'pt-4',
      enclosed: 'pt-4',
      soft: 'pt-4',
      pills: 'pt-4',
    };

    return (
      <div
        ref={ref}
        role="tabpanel"
        id={`${value}-panel`}
        aria-labelledby={`${value}-trigger`}
        hidden={!isActive}
        className={cn('animate-fade-in', variantStyles[variant], className)}
        {...props}
      >
        {children}
      </div>
    );
  }
);

TabsContent.displayName = 'TabsContent';

export const Tabs = Object.assign(TabsRoot, {
  List: TabsList,
  Trigger: TabsTrigger,
  Content: TabsContent,
});