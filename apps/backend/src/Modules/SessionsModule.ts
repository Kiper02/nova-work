import type { AppContext, BackendModule } from './AppContext.js';
import { registerSessionsController } from '../Presentation/Http/Controllers/SessionsController.js';

export function registerSessionsModule(context: AppContext): void {
  registerSessionsController(context);
}

export const sessionsModule: BackendModule = {
  register: registerSessionsModule,
};
