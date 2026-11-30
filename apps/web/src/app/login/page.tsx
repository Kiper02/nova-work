'use client';

import { loginSchema } from '@shared/schemas/auth';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type * as React from 'react';
import { useForm } from 'react-hook-form';
import { useLogin } from '../../features/auth/api/login';
import type { LoginInput } from '../../entities/user/api/auth-api';
import { zodFormOptions } from '../../shared/forms/use-zod-form';
import { Button } from '../../shared/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../shared/ui/card';
import { FormField } from '../../shared/ui/form-field';
import { Input } from '../../shared/ui/input';

export default function LoginPage(): React.JSX.Element {
  const router = useRouter();
  const login = useLogin();
  const form = useForm<LoginInput>({
    ...zodFormOptions(loginSchema),
    defaultValues: { email: '', password: '', clientType: 'WEB' },
  });

  return (
    <main className="mx-auto flex min-h-screen max-w-md items-center p-6">
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Sign in</CardTitle>
          <CardDescription>Use your email and password</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="space-y-4"
            onSubmit={form.handleSubmit((values) => {
              login.mutate(values, {
                onSuccess: () => {
                  router.replace('/me');
                },
              });
            })}
          >
            <FormField name="email" label="Email" error={form.formState.errors.email?.message}>
              <Input id="email" type="email" {...form.register('email')} />
            </FormField>
            <FormField
              name="password"
              label="Password"
              error={form.formState.errors.password?.message}
            >
              <Input id="password" type="password" {...form.register('password')} />
            </FormField>
            <Button className="w-full" type="submit" disabled={login.isPending}>
              Sign in
            </Button>
          </form>
          <p className="mt-4 text-sm text-slate-500">
            No account? <Link href="/register">Register</Link>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
