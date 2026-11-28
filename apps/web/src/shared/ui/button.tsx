export interface ButtonProps {
  readonly label: string;
  readonly variant?: 'primary' | 'secondary';
  readonly type?: 'button' | 'submit';
  readonly disabled?: boolean;
}

export interface ButtonView {
  readonly tag: 'button';
  readonly label: string;
  readonly variant: 'primary' | 'secondary';
  readonly type: 'button' | 'submit';
  readonly disabled: boolean;
  readonly className: string;
}

export function Button(props: ButtonProps): ButtonView {
  return {
    tag: 'button',
    label: props.label,
    variant: props.variant ?? 'primary',
    type: props.type ?? 'button',
    disabled: props.disabled ?? false,
    className: 'rounded-md px-4 py-2 text-sm font-medium',
  };
}
