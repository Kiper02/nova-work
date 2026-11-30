'use client';

import { CircleCheck, CircleX, Info, TriangleAlert, X, type LucideIcon } from 'lucide-react';
import type * as React from 'react';
import { Toaster as SonnerToaster, toast as sonnerToast } from 'sonner';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastOptions {
  readonly description?: string;
  readonly duration?: number;
}

interface ToastCardProps {
  readonly toastId: string | number;
  readonly title: string;
  readonly variant: ToastVariant;
  readonly timestamp: string;
  readonly description?: string | undefined;
}

const VARIANTS: Record<ToastVariant, { icon: LucideIcon; iconClass: string }> = {
  success: { icon: CircleCheck, iconClass: 'text-emerald-600' },
  error: { icon: CircleX, iconClass: 'text-red-600' },
  warning: { icon: TriangleAlert, iconClass: 'text-amber-600' },
  info: { icon: Info, iconClass: 'text-blue-600' },
};

function formatTimestamp(): string {
  const now = new Date();
  const date = [now.getDate(), now.getMonth() + 1, now.getFullYear()]
    .map((value, index) => (index === 2 ? String(value) : String(value).padStart(2, '0')))
    .join('.');
  const time = [now.getHours(), now.getMinutes()]
    .map((value) => String(value).padStart(2, '0'))
    .join(':');
  return `${date} ${time}`;
}

function ToastCard({
  toastId,
  title,
  variant,
  timestamp,
  description,
}: ToastCardProps): React.JSX.Element {
  const { icon: Icon, iconClass } = VARIANTS[variant];

  return (
    <div className="w-full rounded-xl border border-slate-200 bg-white p-4 shadow-lg">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs font-normal text-slate-500">
          <Icon className={`h-4 w-4 ${iconClass}`} aria-hidden="true" />
          <span>{timestamp}</span>
        </div>
        <button
          type="button"
          onClick={() => sonnerToast.dismiss(toastId)}
          aria-label="Close notification"
          className="text-slate-400 transition-colors hover:text-slate-700"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <div className="mt-3 flex flex-col gap-1">
        <p className="text-sm font-semibold leading-none text-slate-900">{title}</p>
        {description === undefined ? null : (
          <p className="text-sm font-normal leading-5 text-slate-600">{description}</p>
        )}
      </div>
    </div>
  );
}

function show(variant: ToastVariant, title: string, options: ToastOptions = {}): string | number {
  const timestamp = formatTimestamp();
  return sonnerToast.custom(
    (toastId) => (
      <ToastCard
        toastId={toastId}
        title={title}
        variant={variant}
        timestamp={timestamp}
        description={options.description}
      />
    ),
    { duration: options.duration ?? 5000 },
  );
}

export const toast = {
  success: (title: string, options?: ToastOptions) => show('success', title, options),
  error: (title: string, options?: ToastOptions) => show('error', title, options),
  warning: (title: string, options?: ToastOptions) => show('warning', title, options),
  info: (title: string, options?: ToastOptions) => show('info', title, options),
  dismiss: sonnerToast.dismiss,
};

export function Toaster(): React.JSX.Element {
  return (
    <SonnerToaster
      position="top-right"
      visibleToasts={3}
      gap={14}
      offset={24}
      mobileOffset={16}
      toastOptions={{ unstyled: true, classNames: { toast: 'w-full' } }}
    />
  );
}
