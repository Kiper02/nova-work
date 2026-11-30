'use client';

import { PERSONAL_PAGE_SIZE, type ConversationTargetType } from '@shared/constants/index';
import { postMessageSchema } from '@shared/schemas/conversation';
import type * as React from 'react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useAgreement } from '../../../features/agreements/api/use-agreements';
import {
  useAgreementMessages,
  usePostAgreementMessage,
  usePostTaskMessage,
  useTaskMessages,
  type PostMessageInput,
} from '../../../features/conversations/api/use-conversations';
import { apiErrorMessage } from '../../../shared/api/api-error';
import { showApiErrorToast } from '../../../shared/api/use-api-error-toast';
import { zodFormOptions } from '../../../shared/forms/use-zod-form';
import { Button } from '../../../shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../../../shared/ui/card';
import { FormField } from '../../../shared/ui/form-field';

const textareaClassName =
  'flex min-h-24 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400';

export interface ConversationThreadProps {
  readonly targetType: ConversationTargetType;
  readonly targetId: string;
  readonly readOnly?: boolean | undefined;
}

export function ConversationThread({
  targetType,
  targetId,
  readOnly,
}: ConversationThreadProps): React.JSX.Element {
  const [page, setPage] = useState(1);
  const filters = { page, limit: PERSONAL_PAGE_SIZE };
  const isTask = targetType === 'TASK';
  const taskMessages = useTaskMessages(isTask ? targetId : '', filters, isTask);
  const agreementMessages = useAgreementMessages(isTask ? '' : targetId, filters, !isTask);
  const agreement = useAgreement(isTask ? '' : targetId);
  const postTaskMessage = usePostTaskMessage();
  const postAgreementMessage = usePostAgreementMessage();
  const form = useForm<PostMessageInput>({
    ...zodFormOptions(postMessageSchema),
    defaultValues: { message: '' },
  });

  const query = isTask ? taskMessages : agreementMessages;
  const queryError = query.error;
  useEffect(() => {
    if (query.isError) {
      showApiErrorToast(queryError);
    }
  }, [query.isError, queryError]);

  const terminalAgreement =
    agreement.data?.status === 'COMPLETED' || agreement.data?.status === 'CANCELLED';
  const conversationReadOnly = readOnly === true || (!isTask && terminalAgreement);
  const postPending = isTask ? postTaskMessage.isPending : postAgreementMessage.isPending;

  function submitMessage(values: PostMessageInput): void {
    if (isTask) {
      postTaskMessage.mutate(
        { taskId: targetId, input: values },
        { onSuccess: () => form.reset() },
      );
    } else {
      postAgreementMessage.mutate(
        { agreementId: targetId, input: values },
        { onSuccess: () => form.reset() },
      );
    }
  }

  const messages = query.data?.data ?? [];
  const meta = query.data?.meta;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Conversation</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {query.isError ? (
          <p className="text-sm text-red-600">{apiErrorMessage(queryError)}</p>
        ) : null}
        {messages.length === 0 ? (
          <p className="text-sm text-slate-500">No messages yet.</p>
        ) : (
          <ol className="divide-y divide-slate-200">
            {messages.map((message) => (
              <li className="space-y-1 py-3" key={message.id}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium text-slate-900">{message.authorLabel}</p>
                  <time className="text-xs text-slate-500" dateTime={message.createdAt}>
                    {new Date(message.createdAt).toLocaleString()}
                  </time>
                </div>
                <p className="whitespace-pre-wrap text-sm text-slate-700">{message.body}</p>
              </li>
            ))}
          </ol>
        )}
        <div className="flex items-center gap-3">
          <Button
            size="sm"
            variant="outline"
            disabled={page <= 1 || query.isFetching}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            Previous
          </Button>
          <span className="text-sm text-slate-500">
            Page {meta?.page ?? page} of {meta?.totalPages ?? 1}
          </span>
          <Button
            size="sm"
            variant="outline"
            disabled={meta?.hasNext !== true || query.isFetching}
            onClick={() => setPage((current) => current + 1)}
          >
            Next
          </Button>
        </div>
        {conversationReadOnly ? (
          <p className="text-sm text-slate-500">This conversation is read-only.</p>
        ) : (
          <form className="space-y-3" onSubmit={form.handleSubmit(submitMessage)}>
            <FormField
              name="message"
              label="Message"
              error={form.formState.errors.message?.message}
            >
              <textarea
                id="message"
                className={textareaClassName}
                rows={3}
                {...form.register('message')}
              />
            </FormField>
            <Button type="submit" disabled={postPending}>
              Send message
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
