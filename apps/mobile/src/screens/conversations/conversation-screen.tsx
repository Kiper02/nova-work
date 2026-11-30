import { PERSONAL_PAGE_SIZE, type ConversationTargetType } from '@shared/constants/index.js';
import { postMessageSchema } from '@shared/schemas/conversation.js';
import type * as React from 'react';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { z } from 'zod';
import {
  messageFormOptions,
  useConversation,
  useSendMessage,
} from '../../features/conversations/api/use-conversations.js';
import { showApiError } from '../../shared/api/show-api-error.js';
import { Card, Field, PrimaryButton, Screen, SecondaryButton } from '../../shared/ui/primitives.js';

type MessageFormValues = z.input<typeof postMessageSchema>;

export interface ConversationScreenProps {
  readonly targetType: ConversationTargetType;
  readonly targetId: string;
  readonly onBack: () => void;
}

export function ConversationScreen({
  targetType,
  targetId,
  onBack,
}: ConversationScreenProps): React.JSX.Element {
  const [page, setPage] = useState(1);
  const query = useConversation(targetType, targetId, {
    page,
    limit: PERSONAL_PAGE_SIZE,
  });
  const send = useSendMessage();
  const form = useForm<MessageFormValues>({
    ...messageFormOptions,
    defaultValues: { message: '' },
  });

  useEffect(() => {
    if (query.isError) {
      showApiError(query.error);
    }
  }, [query.isError, query.error]);

  const messages = query.data?.data ?? [];
  const meta = query.data?.meta;
  const title = targetType === 'TASK' ? 'Task conversation' : 'Agreement conversation';

  return (
    <Screen>
      <Card title={title}>
        {query.isPending ? (
          <ActivityIndicator />
        ) : query.isError || query.data === undefined ? (
          <Text>Unable to load messages.</Text>
        ) : messages.length === 0 ? (
          <Text>No messages yet.</Text>
        ) : (
          <ScrollView style={styles.list}>
            {messages.map((message) => (
              <View key={message.id} style={styles.message}>
                <Text style={styles.author}>{`${message.authorLabel} · ${message.createdAt}`}</Text>
                <Text>{message.message}</Text>
              </View>
            ))}
          </ScrollView>
        )}
        <View style={styles.pager}>
          <SecondaryButton
            label="Previous"
            onPress={() => setPage((current) => Math.max(1, current - 1))}
          />
          <Text>{meta === undefined ? '' : `Page ${meta.page} of ${meta.totalPages}`}</Text>
          <SecondaryButton
            label="Next"
            onPress={() => {
              if (meta?.hasNext === true) {
                setPage((current) => current + 1);
              }
            }}
          />
        </View>
        <Controller
          control={form.control}
          name="message"
          render={({ field, fieldState }) => (
            <Field label="Message" error={fieldState.error?.message}>
              <TextInput
                multiline
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                style={[styles.input, styles.multiline]}
                value={field.value}
              />
            </Field>
          )}
        />
        <PrimaryButton
          label={send.isPending ? 'Sending…' : 'Send message'}
          disabled={send.isPending || targetId.length === 0}
          onPress={() => {
            form.handleSubmit((values) => {
              send.mutate(
                { targetType, targetId, input: values },
                {
                  onSuccess: () => {
                    form.reset();
                    setPage(1);
                  },
                },
              );
            })();
          }}
        />
      </Card>
      <SecondaryButton label="Back" onPress={onBack} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { maxHeight: 320 },
  message: { gap: 4, paddingVertical: 10, borderBottomWidth: 1, borderColor: '#e2e8f0' },
  author: { fontSize: 12, color: '#475569' },
  pager: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  input: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingHorizontal: 12,
    backgroundColor: '#ffffff',
  },
  multiline: { minHeight: 96, textAlignVertical: 'top' },
});
