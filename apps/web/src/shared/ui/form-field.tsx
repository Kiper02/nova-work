export interface FormFieldProps {
  readonly name: string;
  readonly label: string;
  readonly error?: string;
}

export interface FormFieldView {
  readonly tag: 'div';
  readonly name: string;
  readonly label: string;
  readonly error: string;
  readonly role: 'group';
}

export function FormField(props: FormFieldProps): FormFieldView {
  return {
    tag: 'div',
    name: props.name,
    label: props.label,
    error: props.error ?? '',
    role: 'group',
  };
}
