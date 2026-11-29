import { AccessGuard } from '../components/AccessGuard';
import { File as ExpoFile, Paths } from 'expo-file-system';
import { useFocusEffect } from 'expo-router';
import { showAlert } from '../utils/alerts';
import { useDesktopLayout, desktopDialog, desktopOverlay } from '../utils/layout';
import React, { useCallback, useState } from 'react';
import {
  FlatList,
  Modal,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import { Ionicons } from '@expo/vector-icons';
import { theme, createThemedStyles } from '../constants/theme';
import { api } from '../services/api';
import { useAuth, useSites } from '../context/store';
import { canManageDocs, canDeleteDocs } from '../utils/permissions';
import { DocMeta } from '../types';
import { fmtDate } from '../utils/format';
import { Button, Card, Empty, Field, ScreenGradient, Skeleton, TextInput } from '../components/ui';
import { NoActiveSite, ScreenHeader, SiteBar } from '../components/common';

const extensions: Record<string,string> = {
  'application/pdf':'pdf', 'image/png':'png', 'image/jpeg':'jpg', 'image/webp':'webp',
  'image/gif':'gif', 'text/plain':'txt', 'text/csv':'csv',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document':'docx',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':'xlsx',
  'application/vnd.ms-excel':'xls',
};

const c = theme.colors;
const MAX_BYTES = 8 * 1024 * 1024;
const CATEGORIES = ['approval', 'drawing', 'legal', 'finance', 'general'];

function fmtSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function iconFor(mime: string): keyof typeof Ionicons.glyphMap {
  if (mime.includes('pdf')) return 'document-text';
  if (mime.includes('image')) return 'image';
  if (mime.includes('sheet') || mime.includes('excel') || mime.includes('csv')) return 'grid';
  if (mime.includes('word') || mime.includes('doc')) return 'document';
  return 'document-attach';
}

async function blobToBase64(uri: string): Promise<string> {
  const res = await fetch(uri);
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result);
      resolve(result.includes(',') ? result.split(',')[1] : result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export default function DocsScreen(): React.ReactElement {
  return (
    <AccessGuard screen="Docs" screenLabel="Drawings & Files">
      <DocsScreenContent />
    </AccessGuard>
  );
}

function DocsScreenContent(): React.ReactElement {
  const desktop = useDesktopLayout();
  const { user } = useAuth();
  const canManage = canManageDocs(user?.role);
  const canDelete = canDeleteDocs(user?.role);
  const { activeSite, activeSiteId } = useSites();
  const [docs, setDocs] = useState<DocMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [uploading, setUploading] = useState(false);

  // pending upload metadata modal
  const [pending, setPending] = useState<{ base64: string; mimeType: string; size: number; name: string } | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('general');
  const [saveBusy, setSaveBusy] = useState(false);

  const load = useCallback(async () => {
    if (!activeSiteId) {
      setLoading(false);
      return;
    }
    try {
      const { documents } = await api.getDocuments(activeSiteId);
      setDocs(documents);
    } catch (error) {
      showAlert('Could not load records', error instanceof Error ? error.message : 'Please refresh and try again.');
    } finally {
      setLoading(false);
    }
  }, [activeSiteId]);

  useFocusEffect(useCallback(() => {
    setLoading(true);
    void load();
  }, [load]));

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const pick = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: Platform.OS !== 'android', type: '*/*' });
      if (res.canceled || !res.assets?.length) return;
      const asset = res.assets[0];
      const size = asset.size ?? 0;
      if (size > MAX_BYTES) {
        showAlert('Too large', 'Files must be 8 MB or smaller.');
        return;
      }
      setUploading(true);
      let base64: string;
      if (Platform.OS === 'web') {
        base64 = await blobToBase64(asset.uri);
      } else {
        base64 = await new ExpoFile(asset.uri).base64();
      }
      const realSize = size || Math.floor((base64.length * 3) / 4);
      if (realSize > MAX_BYTES) {
        showAlert('Too large', 'Files must be 8 MB or smaller.');
        return;
      }
      setPending({ base64, mimeType: asset.mimeType || 'application/octet-stream', size: realSize, name: asset.name });
      setTitle(asset.name);
      setCategory('general');
    } catch (e) {
      showAlert('Error', e instanceof Error ? e.message : 'Could not read file');
    } finally {
      setUploading(false);
    }
  };

  const saveUpload = async () => {
    if (!pending || !activeSiteId) return;
    if (!title.trim()) {
      showAlert('Missing title', 'Enter a document title.');
      return;
    }
    setSaveBusy(true);
    try {
      await api.uploadDocument(activeSiteId, {
        title: title.trim(),
        category,
        mimeType: pending.mimeType,
        size: pending.size,
        base64: pending.base64,
      });
      setPending(null);
      await load();
    } catch (e) {
      showAlert('Error', e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setSaveBusy(false);
    }
  };

  const openFile = async (doc: DocMeta, action: 'open' | 'share') => {
    try {
      const { base64, mimeType, title } = await api.downloadDocument(doc.id);
      const extension = extensions[mimeType];
      const name = title.replace(/[\\/:*?"<>|]/g, '_') + (extension && !/\.\w+$/.test(title) ? '.' + extension : '');
      const bytes = Uint8Array.from(atob(base64), ch => ch.charCodeAt(0));
      if (Platform.OS === 'web') {
        const file = new File([bytes], name, { type: mimeType });
        if (action === 'share') {
          if (!navigator.canShare?.({ files: [file] })) {
            showAlert('File sharing unavailable', 'This browser does not support sharing files. Open the document to save a copy.');
            return;
          }
          await navigator.share({ files: [file] });
          return;
        }
        const url = URL.createObjectURL(file);
        const link = document.createElement('a');
        link.href = url;
        link.download = name;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
        showAlert('Open with…', 'Open the downloaded file in your preferred application.');
        return;
      }
      const file = new ExpoFile(Paths.cache, doc.id.replace(/[^\w-]/g, '_') + '-' + name);
      file.write(bytes);
      if (action === 'open') {
        if (!await file.canPreview({ mimeType })) {
          showAlert('No compatible viewer available', name);
          return;
        }
        await file.preview({ mimeType, title });
      } else if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri, { mimeType, dialogTitle: 'Share file' });
      } else {
        showAlert('No compatible app available', name);
      }
    } catch (e) {
      if (!(e instanceof Error && e.name === 'AbortError')) showAlert(action === 'open' ? 'Could not open file' : 'Could not share file', e instanceof Error ? e.message : 'Please try again.');
    }
  };

  const remove = (doc: DocMeta) => {
    showAlert('Delete document', `Remove "${doc.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.deleteDocument(doc.id);
            await load();
          } catch (e) {
            showAlert('Error', e instanceof Error ? e.message : 'Could not delete');
          }
        },
      },
    ]);
  };

  return (
    <View style={{ flex: 1 }}>
      <ScreenGradient>
        <SafeAreaView style={{ flex: 1 }} edges={['top']}>
          <ScreenHeader
            title="Documents"
            subtitle={activeSite?.name || 'No site selected'}
            right={
              activeSiteId && canManage ? (
                <TouchableOpacity style={styles.addBtn} onPress={pick} activeOpacity={0.8} disabled={uploading}>
                  <Ionicons name={uploading ? 'hourglass-outline' : 'cloud-upload-outline'} size={22} color="#fff" />
                </TouchableOpacity>
              ) : undefined
            }
          />
          <SiteBar />

          {!activeSiteId ? (
            <NoActiveSite />
          ) : (
            <FlatList
              data={docs}
              keyExtractor={(d) => d.id}
              contentContainerStyle={{ padding: 20, paddingTop: 10, gap: 10, paddingBottom: 130 }}
              showsVerticalScrollIndicator={false}
              refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.accent} />}
              ListHeaderComponent={
                canManage ? (
                  <Card style={styles.uploadHint} onPress={pick}>
                    <Ionicons name="cloud-upload-outline" size={22} color={c.accent} />
                    <Text style={styles.uploadText}>Tap to upload a file (max 8 MB)</Text>
                  </Card>
                ) : undefined
              }
              renderItem={({ item }) => (
                <Card style={styles.row}>
                  <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Open ${item.title} with…`}
                    onPress={() => openFile(item, 'open')} style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <View style={styles.fileIcon}><Ionicons name={iconFor(item.mimeType)} size={22} color={c.accent} /></View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.docTitle} numberOfLines={1}>{item.title}</Text>
                    <View style={styles.metaRow}>
                      <Text numberOfLines={1} style={styles.fileCategory}>{item.category}</Text>
                      <Text style={styles.docMeta}>{fmtSize(item.size)}</Text>
                      <Text style={styles.docMeta}>{fmtDate(item.createdAt)}</Text>
                    </View>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Share ${item.title}`} style={styles.iconBtn} onPress={() => openFile(item, 'share')}>
                    <Ionicons name="share-social-outline" size={20} color={c.accent} />
                  </TouchableOpacity>
                  {canDelete && (
                    <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Delete ${item.title}`} style={styles.trash} onPress={() => remove(item)}>
                      <Ionicons name="trash-outline" size={18} color={c.danger} />
                    </TouchableOpacity>
                  )}
                </Card>
              )}
              ListEmptyComponent={
                loading ? (
                  <View style={{ gap: 10 }}>{[0, 1, 2].map((i) => <Skeleton key={i} height={72} />)}</View>
                ) : (
                  <View style={{ paddingTop: 20 }}>
                    <Empty icon="folder-open-outline" title="No documents" subtitle="Upload approvals, drawings and legal papers for this site." />
                  </View>
                )
              }
            />
          )}
        </SafeAreaView>
      </ScreenGradient>

      <Modal visible={pending !== null} transparent animationType="slide" onRequestClose={() => setPending(null)}>
        <View style={[styles.overlay, desktop && desktopOverlay]}>
          <View style={[styles.sheet, desktop && desktopDialog]}>
            <View style={styles.sheetHead}>
              <Text style={styles.sheetTitle}>Upload document</Text>
              <TouchableOpacity onPress={() => setPending(null)}><Ionicons name="close" size={24} color={c.subtext} /></TouchableOpacity>
            </View>
            <Text style={styles.sheetSub}>
              {pending?.name} • {pending ? fmtSize(pending.size) : ''}
            </Text>
            <View style={{ gap: 12, marginTop: 10 }}>
              <Field label="Title">
                <TextInput value={title} onChangeText={setTitle} placeholder="Document title" />
              </Field>
              <Field label="Category">
                <View style={styles.catRow}>
                  {CATEGORIES.map((cat) => (
                    <TouchableOpacity key={cat} style={[styles.catChip, category === cat && styles.catChipActive]} onPress={() => setCategory(cat)}>
                      <Text style={[styles.catText, category === cat && styles.catTextActive]}>{cat}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </Field>
              <Button title="Upload" onPress={saveUpload} loading={saveBusy} icon="cloud-upload-outline" />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = createThemedStyles((c, isDark) => ({
  addBtn: { width: 44, height: 44, borderRadius: 14, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center', ...theme.shadow.soft },
  uploadHint: { flexDirection: 'row', alignItems: 'center', gap: 10, borderStyle: 'dashed', borderColor: c.accent, marginBottom: 4 },
  uploadText: { fontSize: 14, fontWeight: '600', color: c.accent },
  row: { flexDirection: 'row', alignItems: 'center', padding: 10, gap: 6 },
  fileIcon: { width: 34, height: 34, borderRadius: 12, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center' },
  docTitle: { fontSize: 13, fontWeight: '700', color: c.text },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 5, rowGap: 2, marginTop: 3 },
  fileCategory: { maxWidth: '100%', fontSize: 10, color: c.accent, backgroundColor: c.accentSoft, paddingHorizontal: 5, borderRadius: 4, fontWeight: '600' },
  docMeta: { maxWidth: '100%', fontSize: 10, color: c.subtext, fontWeight: '600' },
  iconBtn: { width: 38, height: 38, borderRadius: theme.radius.sm, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center' },
  trash: { width: 38, height: 38, borderRadius: theme.radius.sm, backgroundColor: c.dangerSoft, alignItems: 'center', justifyContent: 'center' },
  overlay: {
    flex: 1,
    backgroundColor: isDark ? 'rgba(0, 0, 0, 0.65)' : 'rgba(15, 42, 89, 0.25)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: c.cardSolid,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 22,
    paddingBottom: 40,
  },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sheetTitle: { fontSize: 18, fontWeight: '800', color: c.text },
  sheetSub: { fontSize: 13, color: c.subtext, fontWeight: '600', marginTop: 4 },
  catRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: theme.radius.pill,
    backgroundColor: isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(15, 42, 89, 0.05)',
  },
  catChipActive: { backgroundColor: c.accent },
  catText: { fontSize: 12, fontWeight: '700', color: c.subtext, textTransform: 'capitalize' },
  catTextActive: { color: '#fff' },
}));
