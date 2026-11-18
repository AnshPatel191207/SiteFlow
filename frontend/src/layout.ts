import { Platform, useWindowDimensions } from 'react-native';

export function useDesktopLayout() {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' && width >= 1024;
}

export const desktopOverlay = { justifyContent: 'center', alignItems: 'center', padding: 24 } as const;
export const desktopDialog = { width: '100%', maxWidth: 700, borderRadius: 20 } as const;
