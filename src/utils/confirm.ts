import { Alert, Platform } from 'react-native';

export interface ConfirmActionOptions {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** 危险操作（删除/丢弃等），原生端会使用红色 destructive 样式。 */
  destructive?: boolean;
}

/**
 * 跨平台确认框。
 *
 * `Alert.alert` 在 react-native-web 上是空实现，带按钮的确认框点了不会有任何反应，
 * 所以 web 端改用 `window.confirm`；原生端保持系统 Alert。
 * 返回用户是否点了「确认」。
 */
export function confirmAction({
  title,
  message,
  confirmLabel = '确定',
  cancelLabel = '取消',
  destructive = false,
}: ConfirmActionOptions): Promise<boolean> {
  if (Platform.OS === 'web') {
    const text = message ? `${title}\n\n${message}` : title;
    return Promise.resolve(window.confirm(text));
  }

  return new Promise<boolean>((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: cancelLabel, style: 'cancel', onPress: () => resolve(false) },
        {
          text: confirmLabel,
          style: destructive ? 'destructive' : 'default',
          onPress: () => resolve(true),
        },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}
