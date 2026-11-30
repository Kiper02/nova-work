import { mobileLoginSchema } from '@shared/schemas/auth.js';
import type * as React from 'react';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import type { LoginInput } from '../entities/user/api/auth-api.js';
import { useLogin } from '../features/auth/api/login.js';
import { zodFormOptions } from '../shared/forms/use-zod-form.js';
import { Card, Field, PrimaryButton, Screen, SecondaryButton } from '../shared/ui/primitives.js';

export interface LoginScreenProps {
  readonly onAuthenticated: () => void;
  readonly onRegister: () => void;
}

export function LoginScreen({ onAuthenticated, onRegister }: LoginScreenProps): React.JSX.Element {
  const login = useLogin();
  const form = useForm<LoginInput>({
    ...zodFormOptions(mobileLoginSchema),
    defaultValues: { email: '', password: '', clientType: 'MOBILE' },
  });

  return (
    <Screen>
      <Card title="Sign in">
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
          label={login.isPending ? 'Signing in…' : 'Sign in'}
          disabled={login.isPending}
          onPress={() => {
            form.handleSubmit((values) => {
              login.mutate(values, { onSuccess: onAuthenticated });
            })();
          }}
        />
        <SecondaryButton label="Create account" onPress={onRegister} />
        <View style={styles.spacer} />
        <Text style={styles.hint}>Session ID is stored securely and sent in a request header.</Text>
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
  spacer: { height: 4 },
  hint: { fontSize: 12, color: '#64748b' },
});
