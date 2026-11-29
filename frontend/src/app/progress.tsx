import { AccessGuard } from '../components/AccessGuard';
import { useFocusEffect } from 'expo-router';
import { showAlert } from '../utils/alerts';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Linking,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import * as FileSystem from 'expo-file-system';
import { theme, createThemedStyles } from '../constants/theme';
import { useAppTheme } from '../context/themeContext';
import { api } from '../services/api';
import { useAuth, useSites } from '../context/store';
import { canManageProgress, canDeleteProgress } from '../utils/permissions';
import { ProgressEntry, ProgressLocation } from '../types';
import { fmtDate, todayStr } from '../utils/format';
import { Badge, Button, Card, Empty, Field, ProgressBar, ScreenGradient, Skeleton, TextInput } from '../components/ui';
import { NoActiveSite, ScreenHeader, SiteBar } from '../components/common';

const c = theme.colors;

async function uriToBase64(uri: string): Promise<string> {
  if (uri.startsWith('data:')) {
    return uri.split(',')[1] || '';
  }
  if (Platform.OS === 'web') {
    const res = await fetch(uri);
    const blob = await res.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const str = String(reader.result || '');
        resolve(str.includes(',') ? str.split(',')[1] : str);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } else {
    return await FileSystem.readAsStringAsync(uri, {
      encoding: 'base64',
    });
  }
}

export default function ProgressScreen(): React.ReactElement {
  return (
    <AccessGuard screen="Progress" screenLabel="Daily Progress">
      <ProgressScreenContent />
    </AccessGuard>
  );
}

function ProgressScreenContent(): React.ReactElement {
  const { activeSiteId } = useSites();
  return <SiteProgress key={activeSiteId} />;
}

function SiteProgress() {
  const list = React.useRef<FlatList<ProgressEntry>>(null);
  const [editing, setEditing] = useState<ProgressEntry | null>(null);
  const { user } = useAuth();
  const { isDark, colors: c } = useAppTheme();
  const canManage = canManageProgress(user?.role);
  const canDelete = canDeleteProgress(user?.role);
  const { activeSite, activeSiteId } = useSites();
  const [entries, setEntries] = useState<ProgressEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showForm, setShowForm] = useState(false);

  // Form states
  const [stage, setStage] = useState('');
  const [pct, setPct] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  // GPS & Media states
  const [location, setLocation] = useState<ProgressLocation | null>(null);
  const [locating, setLocating] = useState(false);
  const [media, setMedia] = useState<{
    uri: string;
    type: 'image' | 'video';
    base64?: string;
  } | null>(null);
  const [mediaBusy, setMediaBusy] = useState(false);

  // Full-screen media preview modal
  const [previewMedia, setPreviewMedia] = useState<{
    uri: string;
    type: 'image' | 'video';
    stage: string;
    date: string;
    location?: ProgressLocation | null;
  } | null>(null);

  const load = useCallback(async () => {
    if (!activeSiteId) {
      setLoading(false);
      return;
    }
    try {
      const { entries: e } = await api.getProgress(activeSiteId);
      setEntries(e);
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

  // Acquire GPS Location
  const acquireGPS = async () => {
    setLocating(true);
    try {
      let lat: number | null = null;
      let lng: number | null = null;
      let acc: number | null = null;

      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.geolocation) {
        try {
          const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, {
              enableHighAccuracy: true,
              timeout: 10000,
              maximumAge: 5000,
            });
          });
          lat = pos.coords.latitude;
          lng = pos.coords.longitude;
          acc = pos.coords.accuracy ? Math.round(pos.coords.accuracy) : null;
        } catch {
          // fallback to expo-location on web
          const { status } = await Location.requestForegroundPermissionsAsync();
          if (status === 'granted') {
            const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
            lat = pos.coords.latitude;
            lng = pos.coords.longitude;
            acc = pos.coords.accuracy ? Math.round(pos.coords.accuracy) : null;
          }
        }
      } else {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          showAlert('Permission Denied', 'Location permission is required to tag GPS coordinates with site updates.');
          setLocating(false);
          return;
        }
        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        lat = pos.coords.latitude;
        lng = pos.coords.longitude;
        acc = pos.coords.accuracy ? Math.round(pos.coords.accuracy) : null;
      }

      if (lat == null || lng == null) {
        throw new Error('Could not acquire GPS position. Please check your device location services.');
      }

      let addressStr = '';
      try {
        const geo = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
        if (geo && geo.length > 0) {
          const g = geo[0];
          const parts = [
            g.name || g.street,
            g.district || g.subregion,
            g.city,
            g.region,
            g.postalCode,
          ].filter(Boolean);
          addressStr = parts.join(', ');
        }
      } catch {
        // reverse geocoding is optional best-effort
      }

      setLocation({
        latitude: lat,
        longitude: lng,
        accuracy: acc,
        address: addressStr || `${lat.toFixed(5)}°, ${lng.toFixed(5)}°`,
      });
    } catch (err: any) {
      showAlert('GPS Warning', err.message || 'Could not acquire GPS position. Ensure location services are turned on.');
    } finally {
      setLocating(false);
    }
  };

  // Pick Media (Camera Photo, Camera Video, or Gallery)
  const pickMedia = async (source: 'camera-photo' | 'camera-video' | 'library') => {
    setMediaBusy(true);
    try {
      let result: ImagePicker.ImagePickerResult;

      if (source === 'camera-photo') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          showAlert('Camera Permission Required', 'Please enable camera permissions to take progress photos.');
          setMediaBusy(false);
          return;
        }
        result = await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          quality: 0.7,
          allowsEditing: false,
          base64: true,
        });
      } else if (source === 'camera-video') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          showAlert('Camera Permission Required', 'Please enable camera permissions to record progress videos.');
          setMediaBusy(false);
          return;
        }
        result = await ImagePicker.launchCameraAsync({
          mediaTypes: ['videos'],
          quality: 0.7,
          allowsEditing: false,
        });
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          showAlert('Storage Permission Required', 'Please enable media library access to attach site updates.');
          setMediaBusy(false);
          return;
        }
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images', 'videos'],
          quality: 0.7,
          allowsEditing: false,
          base64: true,
        });
      }

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const isVideo = asset.type === 'video';

        let base64 = asset.base64;
        if (!base64 && asset.uri) {
          try {
            base64 = await uriToBase64(asset.uri);
          } catch (e) {
            console.warn('Could not read media base64', e);
          }
        }

        setMedia({
          uri: asset.uri,
          type: isVideo ? 'video' : 'image',
          base64: base64 || undefined,
        });

        // Automatically tag GPS if not already tagged
        if (!location) {
          void acquireGPS();
        }
      }
    } catch (err: any) {
      showAlert('Media Error', err.message || 'Could not pick media.');
    } finally {
      setMediaBusy(false);
    }
  };

  const openInMaps = (loc: ProgressLocation) => {
    const url = `https://www.google.com/maps/search/?api=1&query=${loc.latitude},${loc.longitude}`;
    void Linking.openURL(url);
  };

  const submit = async () => {
    if (!activeSiteId) return;
    const p = Number(pct);
    if (!stage.trim() || !pct.trim() || !Number.isFinite(p) || p < 0 || p > 100) {
      showAlert('Incomplete', 'Enter a stage and a valid percent (0-100).');
      return;
    }
    setBusy(true);
    try {
      const values = {
        stage: stage.trim(),
        notes: notes.trim(),
        percentComplete: p,
        mediaBase64: media?.base64,
        mediaType: media?.type,
        location: location || null,
      };
      if (editing) await api.updateProgress(activeSiteId, editing.id, values);
      else await api.addProgress(activeSiteId, { ...values, date: todayStr() });
      setEditing(null);
      setStage('');
      setPct('');
      setNotes('');
      setMedia(null);
      setLocation(null);
      setShowForm(false);
      await load();
    } catch (e) {
      showAlert('Error', e instanceof Error ? e.message : 'Could not log progress');
    } finally {
      setBusy(false);
    }
  };

  const openForm = (entry: ProgressEntry | null) => {
    setEditing(entry);
    setStage(entry?.stage || '');
    setNotes(entry?.notes || '');
    setPct(entry ? String(entry.percentComplete) : '');
    setLocation(entry?.location || null);
    setMedia(entry?.mediaUri ? { uri: entry.mediaUri, type: entry.mediaType || 'image' } : null);
    setShowForm(true);
    list.current?.scrollToOffset({ offset: 0, animated: true });
  };

  const remove = (entry: ProgressEntry) => {
    showAlert('Delete progress entry?', entry.stage + ' · ' + fmtDate(entry.date), [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.deleteProgress(entry.siteId, entry.id);
            if (editing?.id === entry.id) setShowForm(false);
            await load();
          } catch (error) {
            showAlert('Delete failed', String(error));
          }
        },
      },
    ]);
  };

  const latest = entries[0];

  return (
    <View style={{ flex: 1 }}>
      <ScreenGradient>
        <SafeAreaView style={{ flex: 1 }} edges={['top']}>
          <ScreenHeader
            title="Progress"
            subtitle={activeSite?.name || 'No site selected'}
            right={
              activeSiteId && canManage ? (
                <TouchableOpacity
                  style={styles.addBtn}
                  onPress={() => (showForm ? setShowForm(false) : openForm(null))}
                  activeOpacity={0.8}
                >
                  <Ionicons name={showForm ? 'close' : 'add'} size={22} color="#fff" />
                </TouchableOpacity>
              ) : undefined
            }
          />
          <SiteBar />

          {!activeSiteId ? (
            <NoActiveSite />
          ) : (
            <FlatList
              ref={list}
              data={entries}
              keyExtractor={(e) => e.id}
              contentContainerStyle={{ padding: 20, paddingTop: 10, gap: 12, paddingBottom: 130 }}
              showsVerticalScrollIndicator={false}
              refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.accent} />}
              ListHeaderComponent={
                <View style={{ gap: 12 }}>
                  {loading && entries.length === 0 ? (
                    <Skeleton height={120} />
                  ) : latest ? (
                    <Card>
                      <Text style={styles.overallLabel}>Overall completion</Text>
                      <View style={styles.pctRow}>
                        <Text style={styles.bigPct}>{latest.percentComplete}%</Text>
                        <Text style={styles.stageTag}>{latest.stage}</Text>
                      </View>
                      <View style={{ marginTop: 10 }}>
                        <ProgressBar value={latest.percentComplete} height={12} tone="accent" />
                      </View>
                      <Text style={styles.updated}>Updated {fmtDate(latest.date)}</Text>
                    </Card>
                  ) : null}

                  {showForm ? (
                    <Card style={{ gap: 14 }}>
                      <Text style={styles.formTitle}>
                        {editing ? 'Edit progress · ' + fmtDate(editing.date) : "Log today’s progress"}
                      </Text>
                      <Field label="Stage">
                        <TextInput value={stage} onChangeText={setStage} placeholder="e.g. Plastering, 3rd Floor Slab" />
                      </Field>
                      <Field label="Percent complete" hint="0 to 100">
                        <TextInput value={pct} onChangeText={setPct} placeholder="0" keyboardType="number-pad" />
                      </Field>
                      <Field label="Notes">
                        <TextInput
                          value={notes}
                          onChangeText={setNotes}
                          placeholder="Daily observations, manpower, weather..."
                          multiline
                          style={{ minHeight: 65, textAlignVertical: 'top' }}
                        />
                      </Field>

                      {/* Site Evidence & GPS Verification Section */}
                      <View style={styles.evidenceSection}>
                        <Text style={styles.sectionSubhead}>SITE EVIDENCE & GPS VERIFICATION</Text>

                        {/* Media Buttons */}
                        <View style={styles.mediaButtonRow}>
                          <TouchableOpacity
                            style={styles.mediaBtn}
                            onPress={() => pickMedia('camera-photo')}
                            activeOpacity={0.75}
                            disabled={mediaBusy}
                          >
                            <Ionicons name="camera-outline" size={17} color={c.accent} />
                            <Text style={styles.mediaBtnText}>Take Photo</Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={styles.mediaBtn}
                            onPress={() => pickMedia('camera-video')}
                            activeOpacity={0.75}
                            disabled={mediaBusy}
                          >
                            <Ionicons name="videocam-outline" size={17} color={c.accent} />
                            <Text style={styles.mediaBtnText}>Record Video</Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            style={styles.mediaBtn}
                            onPress={() => pickMedia('library')}
                            activeOpacity={0.75}
                            disabled={mediaBusy}
                          >
                            <Ionicons name="images-outline" size={17} color={c.accent} />
                            <Text style={styles.mediaBtnText}>Gallery</Text>
                          </TouchableOpacity>
                        </View>

                        {/* Media Attachment Preview */}
                        {mediaBusy ? (
                          <View style={styles.busyBox}>
                            <ActivityIndicator size="small" color={c.accent} />
                            <Text style={styles.busyText}>Processing media file...</Text>
                          </View>
                        ) : media ? (
                          <View style={styles.mediaPreviewCard}>
                            {media.type === 'image' ? (
                              <Image source={{ uri: media.uri }} style={styles.mediaThumbnail} resizeMode="cover" />
                            ) : (
                              <View style={[styles.mediaThumbnail, styles.videoPlaceholder]}>
                                <Ionicons name="videocam" size={28} color="#fff" />
                                <Text style={styles.videoPlaceholderText}>Video Attached</Text>
                              </View>
                            )}
                            <View style={{ flex: 1, paddingHorizontal: 10 }}>
                              <Badge
                                label={media.type === 'video' ? 'VIDEO ATTACHED' : 'PHOTO ATTACHED'}
                                tone="success"
                                icon={media.type === 'video' ? 'videocam' : 'camera'}
                              />
                              <Text style={styles.mediaHelpText}>Evidence locked for this update</Text>
                            </View>
                            <TouchableOpacity
                              style={styles.removeMediaBtn}
                              onPress={() => setMedia(null)}
                              activeOpacity={0.7}
                            >
                              <Ionicons name="close-circle" size={22} color={c.danger} />
                            </TouchableOpacity>
                          </View>
                        ) : null}

                        {/* GPS Tagging Card */}
                        {locating ? (
                          <View style={styles.locatingBox}>
                            <ActivityIndicator size="small" color="#10B981" />
                            <Text style={styles.locatingText}>Acquiring accurate GPS satellite position...</Text>
                          </View>
                        ) : location ? (
                          <View style={styles.gpsVerifiedCard}>
                            <View style={styles.gpsIconCircle}>
                              <Ionicons name="location" size={18} color="#10B981" />
                            </View>
                            <View style={{ flex: 1 }}>
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                <Text style={styles.gpsTitle}>GPS Location Tagged</Text>
                                {location.accuracy != null ? (
                                  <Text style={styles.gpsAccuracy}>±{location.accuracy}m</Text>
                                ) : null}
                              </View>
                              <Text style={styles.gpsCoords}>
                                {location.latitude.toFixed(5)}° N, {location.longitude.toFixed(5)}° E
                              </Text>
                              {location.address ? (
                                <Text style={styles.gpsAddress} numberOfLines={2}>
                                  {location.address}
                                </Text>
                              ) : null}
                            </View>
                            <View style={{ gap: 4 }}>
                              <TouchableOpacity style={styles.gpsSmallBtn} onPress={acquireGPS}>
                                <Ionicons name="refresh" size={14} color={c.accent} />
                                <Text style={styles.gpsSmallBtnText}>Retag</Text>
                              </TouchableOpacity>
                              <TouchableOpacity style={styles.gpsSmallBtn} onPress={() => setLocation(null)}>
                                <Ionicons name="trash-outline" size={14} color={c.danger} />
                                <Text style={[styles.gpsSmallBtnText, { color: c.danger }]}>Clear</Text>
                              </TouchableOpacity>
                            </View>
                          </View>
                        ) : (
                          <TouchableOpacity style={styles.tagLocationBtn} onPress={acquireGPS} activeOpacity={0.75}>
                            <Ionicons name="navigate-circle-outline" size={19} color="#10B981" />
                            <Text style={styles.tagLocationText}>Tag Current GPS Location</Text>
                          </TouchableOpacity>
                        )}
                      </View>

                      <Button title="Save entry" onPress={submit} loading={busy} icon="checkmark" />
                    </Card>
                  ) : null}

                  {entries.length > 0 ? <Text style={styles.histTitle}>History</Text> : null}
                </View>
              }
              renderItem={({ item }) => (
                <Card style={styles.entryCard}>
                  <View style={styles.entryTop}>
                    <View style={styles.timeline}>
                      <View style={styles.dot} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={styles.entryHead}>
                        <View style={styles.entryIdentity}>
                          <Text style={styles.entryStage}>{item.stage || 'Progress'}</Text>
                          <Text style={styles.entryDate}>{fmtDate(item.date)}</Text>
                        </View>
                        {canManage && (
                          <TouchableOpacity
                            style={styles.recordAction}
                            accessibilityRole="button"
                            accessibilityLabel={`Edit ${item.stage} progress`}
                            onPress={() => openForm(item)}
                          >
                            <Ionicons name="pencil-outline" size={17} color={c.subtext} />
                          </TouchableOpacity>
                        )}
                        {canDelete && (
                          <TouchableOpacity
                            style={styles.recordAction}
                            accessibilityRole="button"
                            accessibilityLabel={`Delete ${item.stage} progress`}
                            onPress={() => remove(item)}
                          >
                            <Ionicons name="trash-outline" size={17} color={c.danger} />
                          </TouchableOpacity>
                        )}
                      </View>

                      <View style={styles.entryMeter}>
                        <View style={{ flex: 1 }}>
                          <ProgressBar value={item.percentComplete} height={6} />
                        </View>
                        <Text style={styles.entryPct}>{item.percentComplete}%</Text>
                      </View>

                      {item.notes ? <Text style={styles.entryNotes}>{item.notes}</Text> : null}

                      {/* Attached Photo or Video */}
                      {item.mediaUri ? (
                        item.mediaType === 'video' ? (
                          Platform.OS === 'web' ? (
                            <View style={styles.videoWebWrap}>
                              <video
                                src={item.mediaUri}
                                controls
                                style={{ width: '100%', maxHeight: 220, borderRadius: 12, backgroundColor: '#000' }}
                              />
                            </View>
                          ) : (
                            <TouchableOpacity
                              style={styles.videoCardNative}
                              activeOpacity={0.85}
                              onPress={() =>
                                setPreviewMedia({
                                  uri: item.mediaUri!,
                                  type: 'video',
                                  stage: item.stage,
                                  date: item.date,
                                  location: item.location,
                                })
                              }
                            >
                              <View style={styles.videoPlayOverlay}>
                                <Ionicons name="play-circle" size={44} color="#FFFFFF" />
                                <Text style={styles.videoCardText}>Site Video (Tap to View)</Text>
                              </View>
                            </TouchableOpacity>
                          )
                        ) : (
                          <TouchableOpacity
                            style={styles.imageCardWrap}
                            activeOpacity={0.85}
                            onPress={() =>
                              setPreviewMedia({
                                uri: item.mediaUri!,
                                type: 'image',
                                stage: item.stage,
                                date: item.date,
                                location: item.location,
                              })
                            }
                          >
                            <Image source={{ uri: item.mediaUri }} style={styles.entryImage} resizeMode="cover" />
                            <View style={styles.imageBadgeOverlay}>
                              <Ionicons name="camera" size={12} color="#fff" />
                              <Text style={styles.imageBadgeText}>Site Photo</Text>
                            </View>
                          </TouchableOpacity>
                        )
                      ) : null}

                      {/* GPS Location Pill */}
                      {item.location ? (
                        <TouchableOpacity
                          style={styles.locBadge}
                          onPress={() => openInMaps(item.location!)}
                          activeOpacity={0.7}
                        >
                          <Ionicons name="location" size={13} color="#10B981" />
                          <Text style={styles.locBadgeText} numberOfLines={1}>
                            {item.location.address ||
                              `${item.location.latitude.toFixed(5)}°, ${item.location.longitude.toFixed(5)}°`}
                          </Text>
                          <Ionicons name="open-outline" size={11} color="#10B981" />
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  </View>
                </Card>
              )}
              ListEmptyComponent={
                loading ? undefined : (
                  <View style={{ paddingTop: 20 }}>
                    <Empty
                      icon="trending-up-outline"
                      title="No progress logged"
                      subtitle="Tap + to record the first update with photo & GPS."
                    />
                  </View>
                )
              }
            />
          )}

          {/* Full Screen Media Preview Modal */}
          <Modal visible={!!previewMedia} transparent animationType="fade" onRequestClose={() => setPreviewMedia(null)}>
            <View style={styles.modalBackdrop}>
              <SafeAreaView style={styles.modalSafe} edges={['top', 'bottom']}>
                <View style={styles.modalHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.modalTitleText}>{previewMedia?.stage || 'Progress Evidence'}</Text>
                    <Text style={styles.modalSubText}>{previewMedia ? fmtDate(previewMedia.date) : ''}</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.modalCloseBtn}
                    onPress={() => setPreviewMedia(null)}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="close" size={22} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>

                <View style={styles.modalMediaBody}>
                  {previewMedia?.type === 'image' ? (
                    <Image source={{ uri: previewMedia.uri }} style={styles.modalImage} resizeMode="contain" />
                  ) : previewMedia?.type === 'video' ? (
                    Platform.OS === 'web' ? (
                      <video
                        src={previewMedia.uri}
                        controls
                        autoPlay
                        style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                      />
                    ) : (
                      <View style={styles.videoNoticeBox}>
                        <Ionicons name="videocam" size={48} color="#FFFFFF" />
                        <Text style={styles.videoNoticeText}>Site Video</Text>
                        <Button
                          title="Open in System Player"
                          icon="open-outline"
                          onPress={() => {
                            if (previewMedia?.uri) void Linking.openURL(previewMedia.uri);
                          }}
                          style={{ marginTop: 12 }}
                        />
                      </View>
                    )
                  ) : null}
                </View>

                {previewMedia?.location ? (
                  <TouchableOpacity
                    style={styles.modalLocationFooter}
                    onPress={() => openInMaps(previewMedia.location!)}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="location" size={17} color="#10B981" />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.modalLocCoords}>
                        {previewMedia.location.latitude.toFixed(5)}° N, {previewMedia.location.longitude.toFixed(5)}° E
                      </Text>
                      {previewMedia.location.address ? (
                        <Text style={styles.modalLocAddress} numberOfLines={1}>
                          {previewMedia.location.address}
                        </Text>
                      ) : null}
                    </View>
                    <View style={styles.modalMapsPill}>
                      <Text style={styles.modalMapsPillText}>Open Map</Text>
                      <Ionicons name="chevron-forward" size={13} color="#FFFFFF" />
                    </View>
                  </TouchableOpacity>
                ) : null}
              </SafeAreaView>
            </View>
          </Modal>
        </SafeAreaView>
      </ScreenGradient>
    </View>
  );
}

const styles = createThemedStyles((c, isDark) => ({
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: c.accent,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.soft,
  },
  overallLabel: { fontSize: 13, color: c.subtext, fontWeight: '600' },
  pctRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4 },
  bigPct: { fontSize: 36, fontWeight: '800', color: c.accent, letterSpacing: -1 },
  stageTag: {
    fontSize: 13,
    fontWeight: '700',
    color: c.accent,
    backgroundColor: c.accentSoft,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: theme.radius.pill,
    overflow: 'hidden',
  },
  updated: { fontSize: 12, color: c.muted, marginTop: 10, fontWeight: '600' },
  formTitle: { fontSize: 16, fontWeight: '800', color: c.text },
  histTitle: { fontSize: 17, fontWeight: '800', color: c.text, marginTop: 4 },
  entryCard: { padding: 14 },
  entryTop: { flexDirection: 'row', gap: 12 },
  timeline: { alignItems: 'center', paddingTop: 4 },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: c.accent },
  entryHead: { flexDirection: 'row', alignItems: 'center' },
  entryIdentity: { flex: 1, minWidth: 0, paddingRight: 8 },
  recordAction: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  entryMeter: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 },
  entryStage: { fontSize: 15, fontWeight: '700', color: c.text },
  entryPct: { fontSize: 15, fontWeight: '800', color: c.accent },
  entryDate: { fontSize: 12, color: c.subtext, marginTop: 2 },
  entryNotes: { fontSize: 13, color: c.subtext, marginTop: 8, lineHeight: 18 },

  // Evidence & GPS Form Styles
  evidenceSection: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: isDark ? 'rgba(30, 41, 59, 0.50)' : 'rgba(241, 245, 249, 0.70)',
    borderWidth: 1,
    borderColor: isDark ? 'rgba(148, 163, 184, 0.15)' : 'rgba(203, 213, 225, 0.60)',
    gap: 10,
  },
  sectionSubhead: {
    fontSize: 11,
    fontWeight: '800',
    color: c.subtext,
    letterSpacing: 0.5,
  },
  mediaButtonRow: {
    flexDirection: 'row',
    gap: 8,
  },
  mediaBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderRadius: 9,
    backgroundColor: isDark ? 'rgba(30, 41, 59, 0.85)' : '#FFFFFF',
    borderWidth: 1,
    borderColor: isDark ? 'rgba(148, 163, 184, 0.25)' : 'rgba(203, 213, 225, 0.85)',
    ...theme.shadow.soft,
  },
  mediaBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: c.text,
  },
  busyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 8,
    backgroundColor: isDark ? 'rgba(15, 23, 42, 0.6)' : '#fff',
  },
  busyText: {
    fontSize: 12,
    color: c.subtext,
    fontWeight: '600',
  },
  mediaPreviewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 10,
    backgroundColor: isDark ? 'rgba(15, 23, 42, 0.7)' : '#FFFFFF',
    borderWidth: 1,
    borderColor: isDark ? 'rgba(148, 163, 184, 0.2)' : 'rgba(203, 213, 225, 0.8)',
  },
  mediaThumbnail: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: '#000',
  },
  videoPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1E293B',
  },
  videoPlaceholderText: {
    fontSize: 9,
    color: '#fff',
    fontWeight: '700',
    marginTop: 2,
  },
  mediaHelpText: {
    fontSize: 11,
    color: c.subtext,
    marginTop: 4,
  },
  removeMediaBtn: {
    padding: 4,
  },
  tagLocationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    borderRadius: 9,
    backgroundColor: isDark ? 'rgba(16, 185, 129, 0.15)' : 'rgba(16, 185, 129, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.35)',
  },
  tagLocationText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#059669',
  },
  locatingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 9,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
  },
  locatingText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#059669',
  },
  gpsVerifiedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 10,
    backgroundColor: isDark ? 'rgba(6, 78, 59, 0.35)' : 'rgba(236, 253, 245, 0.95)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.40)',
  },
  gpsIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(16, 185, 129, 0.20)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gpsTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#059669',
  },
  gpsAccuracy: {
    fontSize: 10,
    fontWeight: '700',
    color: '#059669',
    backgroundColor: 'rgba(16, 185, 129, 0.18)',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  gpsCoords: {
    fontSize: 11,
    fontWeight: '700',
    color: c.text,
    marginTop: 1,
  },
  gpsAddress: {
    fontSize: 10,
    color: c.subtext,
    marginTop: 2,
  },
  gpsSmallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: isDark ? 'rgba(30, 41, 59, 0.8)' : '#FFFFFF',
  },
  gpsSmallBtnText: {
    fontSize: 10,
    fontWeight: '700',
    color: c.accent,
  },

  // Timeline media and location styles
  imageCardWrap: {
    position: 'relative',
    marginTop: 10,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#000',
  },
  entryImage: {
    width: '100%',
    height: 180,
  },
  imageBadgeOverlay: {
    position: 'absolute',
    top: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radius.pill,
    backgroundColor: 'rgba(0,0,0,0.65)',
  },
  imageBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  videoWebWrap: {
    marginTop: 10,
    borderRadius: 12,
    overflow: 'hidden',
  },
  videoCardNative: {
    marginTop: 10,
    height: 160,
    borderRadius: 12,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  videoPlayOverlay: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  videoCardText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  locBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 8,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: isDark ? 'rgba(6, 78, 59, 0.30)' : 'rgba(236, 253, 245, 0.90)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.30)',
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
  locBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#059669',
    flexShrink: 1,
  },

  // Modal Full Screen Preview Styles
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
  },
  modalSafe: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  modalTitleText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  modalSubText: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },
  modalCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalMediaBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
  },
  modalImage: {
    width: '100%',
    height: '100%',
  },
  videoNoticeBox: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  videoNoticeText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  modalLocationFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.4)',
  },
  modalLocCoords: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  modalLocAddress: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 1,
  },
  modalMapsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: theme.radius.pill,
    backgroundColor: '#059669',
  },
  modalMapsPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
}));
