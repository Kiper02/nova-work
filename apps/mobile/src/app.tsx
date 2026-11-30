import type { ConversationTargetType } from '@shared/constants/index.js';
import type { TaskResponseDto } from '@shared/dto/task-response.js';
import { useEffect, useState } from 'react';
import type * as React from 'react';
import { ActivityIndicator, SafeAreaView, StyleSheet } from 'react-native';
import Toast from 'react-native-toast-message';
import { resolveInitialMobileRoute, type MobileRoute } from './shared/navigation/routes.js';
import {
  AgreementDetailScreen,
  MyAgreementsScreen,
} from './screens/agreements/my-agreements-screen.js';
import { AgreementProgressScreen } from './screens/agreements/agreement-progress-screen.js';
import { AgreementReviewScreen } from './screens/agreements/agreement-review-screen.js';
import { BeneficiariesScreen } from './screens/beneficiaries/beneficiaries-screen.js';
import { ConversationScreen } from './screens/conversations/conversation-screen.js';
import { DealsScreen } from './screens/deals/deals-screen.js';
import { LoginScreen } from './screens/login-screen.js';
import { ProfileScreen } from './screens/profile-screen.js';
import { RegisterScreen } from './screens/register-screen.js';
import { SessionsScreen } from './screens/sessions/sessions-screen.js';
import {
  MyResponsesScreen,
  ResponseDetailScreen,
} from './screens/task-responses/my-responses-screen.js';
import { OwnerResponsesScreen } from './screens/task-responses/owner-responses-screen.js';
import { ResponseFormScreen } from './screens/task-responses/response-form-screen.js';
import { TaskFormScreen } from './screens/tasks/task-form-screen.js';
import { MyTasksScreen, TaskDetailScreen } from './screens/tasks/my-tasks-screen.js';
import { TaskSearchScreen } from './screens/tasks/task-search-screen.js';
import { TasksScreen } from './screens/tasks/tasks-screen.js';
import { headerTransport } from './shared/api/client.js';
import { useSessionPresence } from './features/auth/model/use-auth.js';
import { QueryProvider } from './shared/query/query-provider.js';

interface ConversationTarget {
  readonly targetType: ConversationTargetType;
  readonly targetId: string;
}

function Navigator(): React.JSX.Element {
  const { sessionId, ready, setSessionId } = useSessionPresence();
  const [route, setRoute] = useState<MobileRoute>('login');
  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [selectedAgreementId, setSelectedAgreementId] = useState('');
  const [selectedResponse, setSelectedResponse] = useState<TaskResponseDto | null>(null);
  const [conversationTarget, setConversationTarget] = useState<ConversationTarget>({
    targetType: 'TASK',
    targetId: '',
  });

  useEffect(() => {
    if (ready) {
      setRoute(resolveInitialMobileRoute(sessionId));
    }
  }, [ready, sessionId]);

  if (!ready) {
    return <ActivityIndicator style={styles.loading} />;
  }

  const navigate = (next: MobileRoute): void => {
    setRoute(next);
  };

  const navigateToTask = (next: MobileRoute, taskId: string): void => {
    setSelectedTaskId(taskId);
    setConversationTarget({ targetType: 'TASK', targetId: taskId });
    setRoute(next);
  };

  const navigateToAgreement = (next: MobileRoute, agreementId: string): void => {
    setSelectedAgreementId(agreementId);
    setConversationTarget({ targetType: 'AGREEMENT', targetId: agreementId });
    setRoute(next);
  };

  const navigateToResponse = (response: TaskResponseDto): void => {
    setSelectedResponse(response);
    navigate('response-detail');
  };

  switch (route) {
    case 'login':
      return (
        <LoginScreen
          onAuthenticated={() => {
            setSessionId(headerTransport.headerValue());
            navigate('profile');
          }}
          onRegister={() => navigate('register')}
        />
      );
    case 'register':
      return (
        <RegisterScreen onRegistered={() => navigate('login')} onLogin={() => navigate('login')} />
      );
    case 'profile':
      return (
        <ProfileScreen
          onNavigate={navigate}
          onUnauthenticated={() => {
            setSessionId(null);
            navigate('login');
          }}
        />
      );
    case 'sessions':
      return <SessionsScreen onBack={() => navigate('profile')} />;
    case 'beneficiaries':
      return <BeneficiariesScreen onBack={() => navigate('profile')} />;
    case 'deals':
      return <DealsScreen onBack={() => navigate('profile')} />;
    case 'tasks':
      return (
        <TasksScreen
          onBack={() => navigate('profile')}
          onOpenForm={() => navigate('task-form')}
          onOpenSearch={() => navigate('task-search')}
          onOpenResponses={(taskId) => navigateToTask('owner-responses', taskId)}
        />
      );
    case 'task-form':
      return <TaskFormScreen onBack={() => navigate('tasks')} onSaved={() => navigate('tasks')} />;
    case 'task-search':
      return (
        <TaskSearchScreen
          onBack={() => navigate('tasks')}
          onOpenResponse={(taskId) => navigateToTask('response-form', taskId)}
        />
      );
    case 'response-form':
      return (
        <ResponseFormScreen
          taskId={selectedTaskId}
          onBack={() => navigate('task-search')}
          onSaved={() => navigate('tasks')}
        />
      );
    case 'owner-responses':
      return (
        <OwnerResponsesScreen
          taskId={selectedTaskId}
          onBack={() => navigate('tasks')}
          onAccepted={(agreementId) => navigateToAgreement('agreement-review', agreementId)}
        />
      );
    case 'agreement-review':
      return (
        <AgreementReviewScreen
          agreementId={selectedAgreementId}
          onBack={() => navigate('owner-responses')}
          onOpenProgress={() => navigate('agreement-progress')}
        />
      );
    case 'agreement-progress':
      return (
        <AgreementProgressScreen
          agreementId={selectedAgreementId}
          onBack={() => navigate('agreement-review')}
          onOpenReview={() => navigate('agreement-review')}
        />
      );
    case 'my-tasks':
      return (
        <MyTasksScreen
          onBack={() => navigate('profile')}
          onOpenTask={(taskId) => navigateToTask('task-detail', taskId)}
          onOpenResponses={(taskId) => navigateToTask('owner-responses', taskId)}
        />
      );
    case 'my-responses':
      return (
        <MyResponsesScreen
          onBack={() => navigate('profile')}
          onOpenResponse={navigateToResponse}
          onOpenTask={(taskId) => navigateToTask('task-detail', taskId)}
        />
      );
    case 'my-agreements':
      return (
        <MyAgreementsScreen
          onBack={() => navigate('profile')}
          onOpenAgreement={(agreementId) => navigateToAgreement('agreement-detail', agreementId)}
        />
      );
    case 'task-detail':
      return (
        <TaskDetailScreen
          taskId={selectedTaskId}
          onBack={() => navigate('my-tasks')}
          onOpenResponses={(taskId) => navigateToTask('owner-responses', taskId)}
        />
      );
    case 'response-detail':
      return selectedResponse === null ? (
        <ActivityIndicator style={styles.loading} />
      ) : (
        <ResponseDetailScreen
          response={selectedResponse}
          onBack={() => navigate('my-responses')}
          onOpenTask={(taskId) => navigateToTask('task-detail', taskId)}
        />
      );
    case 'agreement-detail':
      return (
        <AgreementDetailScreen
          agreementId={selectedAgreementId}
          onBack={() => navigate('my-agreements')}
          onOpenProgress={() => navigateToAgreement('agreement-progress', selectedAgreementId)}
        />
      );
    case 'conversation':
      return (
        <ConversationScreen
          targetType={conversationTarget.targetType}
          targetId={conversationTarget.targetId}
          onBack={() =>
            navigate(conversationTarget.targetType === 'TASK' ? 'tasks' : 'agreement-progress')
          }
        />
      );
  }
}

export function MobileApp(): React.JSX.Element {
  return (
    <QueryProvider>
      <SafeAreaView style={styles.safeArea}>
        <Navigator />
      </SafeAreaView>
      <Toast />
    </QueryProvider>
  );
}

export default MobileApp;

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  loading: { flex: 1, marginTop: 24 },
});
