'use client';

import { useEffect, useRef, useState } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Copy } from 'lucide-react';

interface FormulaRendererProps {
  latex: string;
  displayMode?: boolean;
  showCopy?: boolean;
  className?: string;
  onError?: (error: Error) => void;
}

export function FormulaRenderer({
  latex,
  displayMode = true,
  showCopy = true,
  className,
  onError,
}: FormulaRendererProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hasError, setHasError] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!containerRef.current) return;

    try {
      katex.render(latex, containerRef.current, {
        displayMode,
        throwOnError: false,
        errorColor: '#ef4444',
        strict: 'warn',
        macros: {
          '\\RR': '\\mathbb{R}',
          '\\CC': '\\mathbb{C}',
          '\\NN': '\\mathbb{N}',
          '\\ZZ': '\\mathbb{Z}',
          '\\QQ': '\\mathbb{Q}',
          '\\eps': '\\varepsilon',
          '\\pdv': '\\frac{\\partial #1}{\\partial #2}',
          '\\dv': '\\frac{d #1}{d #2}',
        },
      });
      setHasError(false);
    } catch (error) {
      setHasError(true);
      onError?.(error as Error);
    }
  }, [latex, displayMode, onError]);

  const handleCopy = () => {
    navigator.clipboard.writeText(latex);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (hasError) {
    return (
      <div className={cn('p-4 rounded-lg bg-danger-50 dark:bg-danger-900/20 border border-danger-200 dark:border-danger-800', className)}>
        <div className="flex items-center gap-2 text-danger-700 dark:text-danger-300 mb-2">
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          <span className="font-medium">Lỗi hiển thị công thức</span>
        </div>
        <pre className="bg-danger-100 dark:bg-danger-900/30 p-2 rounded text-sm font-mono text-danger-800 dark:text-danger-200 overflow-x-auto">
          {latex}
        </pre>
        {showCopy && (
          <Button variant="ghost" size="sm" onClick={handleCopy} className="mt-2">
            <Copy className="w-4 h-4 mr-1" />
            Sao chép LaTeX
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className={cn(
      'overflow-x-auto',
      displayMode ? 'my-4' : 'inline',
      className
    )}>
      <div
        ref={containerRef}
        className={cn(
          'katex-container',
          displayMode ? 'text-center' : 'inline-block'
        )}
      />
      {showCopy && (
        <div className="flex justify-end mt-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleCopy}
            className="opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <Copy className={cn('w-4 h-4 mr-1', copied ? 'text-success-500' : '')} />
            {copied ? 'Đã sao chép' : 'Sao chép LaTeX'}
          </Button>
        </div>
      )}
    </div>
  );
}

interface InlineFormulaProps {
  latex: string;
  className?: string;
}

export function InlineFormula({ latex, className }: InlineFormulaProps) {
  return <FormulaRenderer latex={latex} displayMode={false} showCopy={false} className={className} />;
}

interface FormulaBlockProps {
  latex: string;
  label?: string;
  className?: string;
}

export function FormulaBlock({ latex, label, className }: FormulaBlockProps) {
  return (
    <div className={cn('my-6 p-4 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700', className)}>
      <FormulaRenderer latex={latex} displayMode={true} />
      {label && (
        <p className="mt-2 text-sm text-gray-500 dark:text-gray-400 text-center font-mono">
          ({label})
        </p>
      )}
    </div>
  );
}

// Predefined formulas for quick insertion
export const COMMON_FORMULAS = {
  limit: '\\lim_{n\\to\\infty} a_n = L',
  epsilon: '\\forall\\varepsilon>0,\\exists N:\\forall n>N,|a_n-L|<\\varepsilon',
  derivative: '\\frac{d}{dx}f(x) = \\lim_{h\\to 0}\\frac{f(x+h)-f(x)}{h}',
  integral: '\\int_a^b f(x)\\,dx = \\lim_{n\\to\\infty}\\sum_{i=1}^n f(x_i^*)\\Delta x',
  euler: 'e^{ix} = \\cos x + i\\sin x',
  cauchy: '|z_1+z_2| \\le |z_1|+|z_2|',
  taylor: 'f(x) = \\sum_{n=0}^{\\infty}\\frac{f^{(n)}(a)}{n!}(x-a)^n',
  fourier: 'f(x) = \\frac{a_0}{2} + \\sum_{n=1}^{\\infty}\\left(a_n\\cos\\frac{n\\pi x}{L} + b_n\\sin\\frac{n\\pi x}{L}\\right)',
};