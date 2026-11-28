export interface InputProps {
  readonly name: string;
  readonly label: string;
  readonly type?: 'text' | 'email' | 'password';
  readonly value?: string;
  readonly error?: string;
}

export interface InputView {
  readonly tag: 'input';
  readonly name: string;
  readonly type: 'text' | 'email' | 'password';
  readonly value: string;
  readonly describedBy: string;
}

export function Input(props: InputProps): InputView {
  return {
    tag: 'input',
    name: props.name,
    type: props.type ?? 'text',
    value: props.value ?? '',
    describedBy: props.error === undefined ? '' : `${props.name}-error`,
  };
}
