'use client';

import { registerSchema } from '@shared/schemas/auth';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type * as React from 'react';
import { useForm } from 'react-hook-form';
import type { RegisterInput } from '../../entities/user/api/auth-api';
import { useRegister } from '../../features/auth/api/register';
import { zodFormOptions } from '../../shared/forms/use-zod-form';
import { Button } from '../../shared/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../shared/ui/card';
import { FormField } from '../../shared/ui/form-field';
import { Input } from '../../shared/ui/input';

export default function RegisterPage(): React.JSX.Element {
  const router = useRouter();
  const register = useRegister();
  const form = useForm<RegisterInput>({
    ...zodFormOptions(registerSchema),
    defaultValues: { email: '', password: '' },
  });

  return (
    <main className="mx-auto flex min-h-screen max-w-md items-center p-6">
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Create account</CardTitle>
          <CardDescription>Register with email and password</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="space-y-4"
            onSubmit={form.handleSubmit((values) => {
              register.mutate(values, {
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
            <Button className="w-full" type="submit" disabled={register.isPending}>
              Register
            </Button>
          </form>
          <p className="mt-4 text-sm text-slate-500">
            Already registered? <Link href="/login">Sign in</Link>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
