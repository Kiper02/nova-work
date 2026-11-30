export type MobileRoute =
  | 'login'
  | 'register'
  | 'profile'
  | 'sessions'
  | 'beneficiaries'
  | 'deals'
  | 'tasks'
  | 'task-form'
  | 'task-search'
  | 'response-form'
  | 'owner-responses'
  | 'agreement-review'
  | 'agreement-progress'
  | 'my-tasks'
  | 'my-responses'
  | 'my-agreements'
  | 'task-detail'
  | 'response-detail'
  | 'agreement-detail'
  | 'conversation';

export function resolveInitialMobileRoute(sessionId: string | null): MobileRoute {
  return sessionId === null ? 'login' : 'profile';
}
