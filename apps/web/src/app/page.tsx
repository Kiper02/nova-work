import { redirect } from 'next/navigation';
import { hasActiveSession } from '../shared/api/server-session';

export default async function HomePage(): Promise<never> {
  redirect((await hasActiveSession()) ? '/me' : '/login');
}
