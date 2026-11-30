import { registerSchema } from '@shared/schemas/auth.js';
import type * as React from 'react';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, TextInput } from 'react-native';
import type { RegisterInput } from '../entities/user/api/auth-api.js';
import { useRegister } from '../features/auth/api/register.js';
import { zodFormOptions } from '../shared/forms/use-zod-form.js';
import { Card, Field, PrimaryButton, Screen, SecondaryButton } from '../shared/ui/primitives.js';

export interface RegisterScreenProps {
  readonly onRegistered: () => void;
  readonly onLogin: () => void;
}

export function RegisterScreen({ onRegistered, onLogin }: RegisterScreenProps): React.JSX.Element {
  const register = useRegister();
  const form = useForm<RegisterInput>({
    ...zodFormOptions(registerSchema),
    defaultValues: { email: '', password: '' },
  });

  return (
    <Screen>
      <Card title="Create account">
        <Controller
          control={form.control}
          name="email"
          render={({ field, fieldState }) => (
            <Field label="Email" error={fieldState.error?.message}>
              <TextInput
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                style={styles.input}
                value={field.value}
              />
            </Field>
          )}
        />
        <Controller
          control={form.control}
          name="password"
          render={({ field, fieldState }) => (
            <Field label="Password" error={fieldState.error?.message}>
              <TextInput
                autoComplete="password"
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                secureTextEntry
                style={styles.input}
                value={field.value}
              />
            </Field>
          )}
        />
        <PrimaryButton
          label={register.isPending ? 'Registering…' : 'Register'}
          disabled={register.isPending}
          onPress={() => {
            form.handleSubmit((values) => {
              register.mutate(values, { onSuccess: onRegistered });
            })();
          }}
        />
        <SecondaryButton label="Back to sign in" onPress={onLogin} />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingHorizontal: 12,
    backgroundColor: '#ffffff',
  },
});
