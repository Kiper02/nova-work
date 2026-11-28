export interface SessionListItem {
  readonly id: string;
  readonly deviceType: 'WEB' | 'MOBILE';
  readonly ip: string;
  readonly userAgent: string;
  readonly createdAt: string;
  readonly lastActivityAt: string;
  readonly locale: 'EN' | 'RU';
}

export interface SessionListProps {
  readonly sessions: readonly SessionListItem[];
  readonly onRevoke: (sessionId: string) => void | Promise<void>;
  readonly currentSessionLabel?: string;
}

export interface SessionListViewItem {
  readonly key: string;
  readonly label: string;
  readonly canRevoke: boolean;
  readonly meta: string;
}

export function mapSessionsToView(props: SessionListProps): readonly SessionListViewItem[] {
  const currentLabel = props.currentSessionLabel ?? 'Current session';
  return props.sessions.map((session) => {
    const isCurrent = session.id === 'current';
    return {
      key: session.id,
      label: isCurrent ? currentLabel : `${session.deviceType} session`,
      canRevoke: !isCurrent,
      meta: `${session.ip} · ${session.userAgent} · ${session.lastActivityAt}`,
    };
  });
}

export function renderSessionList(props: SessionListProps): string {
  return mapSessionsToView(props)
    .map((item) => `${item.label} [${item.canRevoke ? 'revoke' : 'active'}] ${item.meta}`)
    .join('\n');
}

export function createSessionList(props: SessionListProps): {
  readonly items: readonly SessionListViewItem[];
  readonly revoke: (sessionId: string) => void | Promise<void>;
} {
  return {
    items: mapSessionsToView(props),
    revoke: props.onRevoke,
  };
}
