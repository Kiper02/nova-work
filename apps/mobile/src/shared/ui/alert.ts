export interface AlertPresenter {
  alert(title: string, message: string): void;
}

export interface PendingAlert {
  readonly title: string;
  readonly message: string;
}

let presenter: AlertPresenter | undefined;
const pendingAlerts: PendingAlert[] = [];

function queueAlert(title: string, message: string): void {
  pendingAlerts.push({ title, message });
}

function globalAlertPresenter(): AlertPresenter {
  const candidate = Reflect.get(globalThis, 'alert');
  if (typeof candidate === 'function') {
    return {
      alert: (_title: string, message: string) => {
        Reflect.apply(candidate, globalThis, [message]);
      },
    };
  }
  return { alert: queueAlert };
}

export function setAlertPresenter(next: AlertPresenter): () => void {
  presenter = next;
  return () => {
    if (presenter === next) {
      presenter = undefined;
    }
  };
}

export function resetAlertPresenter(): void {
  presenter = undefined;
}

export function showAlert(title: string, message: string): void {
  (presenter ?? globalAlertPresenter()).alert(title, message);
}

export function takePendingAlerts(): readonly PendingAlert[] {
  return pendingAlerts.splice(0, pendingAlerts.length);
}

export function clearPendingAlerts(): void {
  pendingAlerts.length = 0;
}
