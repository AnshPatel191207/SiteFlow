import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { BackHandler, Modal, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';
import { getPreview, showDocumentPreview, subscribePreview } from '../services/documentPreview';
import { useAppTheme } from '../context/themeContext';
import { Button } from './ui';

export function DocumentPreview() {
  const doc = useSyncExternalStore(subscribePreview, getPreview, getPreview);
  const { colors } = useAppTheme();
  const { width } = useWindowDimensions();
  const frame = useRef<HTMLIFrameElement>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!doc || Platform.OS === 'web') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      showDocumentPreview(null);
      return true;
    });
    return () => subscription.remove();
  }, [doc]);
  if (!doc) return null;
  const close = () => { setError(''); showDocumentPreview(null); };
  const web = Platform.OS === 'web';
  const scale = Math.min(1, width / 836);
  const html = doc.html.replace(/<head>/i, `<head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; font-src data:; form-action 'none'; base-uri 'none'">
    <meta name="viewport" content="width=836">`).replace(/<\/head>/i, `<style>@media screen{html{background:#e8eaec}body{width:8.5in;margin:10px auto!important;background:white;${web ? 'zoom:'+scale : ''}}}.doc-page{background:white}@media screen{.doc-page + .doc-page{margin-top:12px}}</style></head>`);
  const exportFile = async () => {
    setBusy(true);
    setError('');
    try {
      if (web) frame.current?.contentWindow?.print();
      else await doc.share();
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not export document.'); }
    finally { setBusy(false); }
  };
  const content = (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.cardSolid }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingHorizontal: 12, paddingVertical: 8 }}>
        <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', minHeight: 44, gap: 8 }}>
          <Text style={{ flexGrow: 1, fontSize: 18, fontWeight: '700', color: colors.text }}>Document preview</Text>
          <Button title={web ? 'Print / Save PDF' : 'Share PDF'} onPress={exportFile} loading={busy} />
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Close document preview" onPress={close}
          style={({ pressed }) => ({ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.65 : 1 })}>
          <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="close" size={20} color={colors.text} />
          </View>
        </Pressable>
      </View>
      {!!error && <Text style={{ color: colors.danger }}>{error}</Text>}
      {web ? <iframe ref={frame} title={doc.title} sandbox="allow-same-origin allow-modals" srcDoc={html}
        style={{ width: '100%', flex: 1, border: 0 }} />
        : <WebView source={{ html }} originWhitelist={['*']} javaScriptEnabled={false}
          onShouldStartLoadWithRequest={request => request.url === 'about:blank' || request.url.startsWith('data:text/html')} />}
    </SafeAreaView>
  );
  if (web) return <Modal visible animationType="fade" onRequestClose={close}>{content}</Modal>;
  return <View accessibilityViewIsModal style={[StyleSheet.absoluteFill, { zIndex: 10 }]}>{content}</View>;
}
