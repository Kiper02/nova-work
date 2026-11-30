'use client';

import type { ReactNode } from 'react';
import { Label } from './label';

export interface FormFieldProps {
  readonly name: string;
  readonly label: string;
  readonly error?: string | undefined;
  readonly children: ReactNode;
}

export function FormField({ name, label, error, children }: FormFieldProps): React.JSX.Element {
  return (
    <div className="space-y-2">
      <Label htmlFor={name}>{label}</Label>
      {children}
      {error === undefined ? null : (
        <p className="text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
