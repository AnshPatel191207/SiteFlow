import { Alert, Platform, type AlertButton } from 'react-native';

export function showAlert(title: string, message?: string, buttons?: AlertButton[]) {
  if (Platform.OS !== 'web') return Alert.alert(title, message, buttons);
  const text = [title, message].filter(Boolean).join('\n\n');
  const action = buttons?.find(button => button.style !== 'cancel');
  if (!action) { window.alert(text); return; }
  if (window.confirm(text)) action.onPress?.();
}
