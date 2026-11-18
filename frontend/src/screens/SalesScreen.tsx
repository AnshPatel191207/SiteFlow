import { isBookingContact } from '../bookingContact';
import { useRoute, type RouteProp } from '@react-navigation/native';
import type { RootTabParamList } from '../navigationRef';
import { OccupationInput } from '../components/OccupationInput';
import { File as ExpoFile } from 'expo-file-system';
import { showAlert } from '../alerts';
import { useDesktopLayout, desktopDialog, desktopOverlay } from '../layout';
import { mobileError, panError } from '../phone';
import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList, Linking,
  Platform,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { theme, createThemedStyles } from '../theme';
import { api } from '../api';
import { useSites } from '../store';
import { Booking, Customer, FlatShopInventory, Invoice, Payment, PaymentMode } from '../types';
import { fmtDate, fmtMoney, todayStr } from '../format';
import { Badge, Button, Card, Empty, Field, ProgressBar, ScreenGradient, Skeleton, TextInput } from '../ui';
import { NoActiveSite, ScreenHeader, SiteBar } from '../components';
import { receiptNumber, previewAgreementPdf, previewDeedPdf, previewInvoicePdf, previewReceiptPdf, previewPaymentReceiptPdf } from '../pdf';
import { BookingRow, parseBookingsXlsx } from '../xlsx';
import InventoryView from '../components/InventoryView';

const c = theme.colors;
const MODES: PaymentMode[] = ['cash', 'upi', 'bank', 'cheque'];

function SalesSearch({ value, onChange, placeholder }: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <View style={styles.searchBox}>
      <Ionicons name="search-outline" size={18} color={c.subtext} style={{ marginRight: 6 }} />
      <TextInput value={value} onChangeText={onChange} placeholder={placeholder} accessibilityLabel={placeholder}
        style={{ flex: 1, height: 38, paddingVertical: 0 }} />
      {!!value && (
        <TouchableOpacity accessibilityLabel="Clear search" onPress={() => onChange('')}>
          <Ionicons name="close-circle" size={18} color={c.subtext} />
        </TouchableOpacity>
      )}
    </View>
  );
}

export default function SalesScreen(): React.ReactElement {
  const desktop = useDesktopLayout();
  const { activeSite, activeSiteId } = useSites();
  const [tab, setTab] = useState<'inventory' | 'bookings' | 'customers'>('inventory');
  const route=useRoute<RouteProp<RootTabParamList,'Sales'>>();
  useEffect(()=>{ if(route.params?.section) setTab(route.params.section); },[route.params]);
  const [contactBooking,setContactBooking]=useState<Booking|null>(null);
  const [source,setSource]=useState(''), [sourceDetail,setSourceDetail]=useState(''), [interest,setInterest]=useState('');
  const [budget,setBudget]=useState(''), [inquiryStage,setInquiryStage]=useState('New');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [bookingSearch, setBookingSearch] = useState('');
  const query = bookingSearch.trim().toLowerCase();
  const cleanQ = query.replace(/[\s\-_]/g, '');
  const matchingBookings = bookings.filter((b) => {
    if (!query) return true;
    const unitClean = (b.unitRef || '').toLowerCase().replace(/[\s\-_]/g, '');
    const matchesUnit = (b.unitRef || '').toLowerCase().includes(query) || (cleanQ.length > 0 && unitClean.includes(cleanQ));
    const matchesOther = [b.buyerName, b.buyerPhone, b.status].some((v) => v?.toLowerCase().includes(query));
    return matchesUnit || matchesOther;
  });
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [expandedBookingPayments, setExpandedBookingPayments] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const toggleBookingPayments = (bookingId: string) => {
    setExpandedBookingPayments((prev) => ({
      ...prev,
      [bookingId]: !prev[bookingId],
    }));
  };

  // New booking form modal / card
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [bName, setBName] = useState('');
  const [bPhone, setBPhone] = useState('');
  const [bUnit, setBUnit] = useState('');
  const [bAmount, setBAmount] = useState('');
  const [bToken, setBToken] = useState('');
  const [formBusy, setFormBusy] = useState(false);

  const handleBookUnitFromInventory = (unit: FlatShopInventory) => {
    setBUnit(unit.unitNo);
    setBAmount(String(unit.saleDeedAmount || ''));
    setBToken(String(Math.round((unit.saleDeedAmount || 0) * 0.1)));
    setShowBookingForm(true);
    setTab('bookings');
  };

  // Payment modal
  const [payTarget, setPayTarget] = useState<Booking | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMode, setPayMode] = useState<PaymentMode>('upi');
  const [payBank, setPayBank] = useState('State Bank of India');
  const [payBranch, setPayBranch] = useState('');
  const [payRef, setPayRef] = useState('');
  const [payDate, setPayDate] = useState(todayStr());
  const [payNote, setPayNote] = useState('');
  const [payBusy, setPayBusy] = useState(false);

  // Receipt Modal (8.5 * 5.5 inches)
  const [receiptTarget, setReceiptTarget] = useState<{
    buyerName: string;
    unitRef?: string;
    amount?: number;
    bookingId?: string;
    customerId?: string;
  } | null>(null);
  const [recAmount, setRecAmount] = useState('500000');
  const [recNo, setRecNo] = useState('');
  const [recMode, setRecMode] = useState<PaymentMode>('bank');
  const [recBank, setRecBank] = useState('State Bank of India');
  const [recBranch, setRecBranch] = useState('');
  const [recRef, setRecRef] = useState('RTGS / Cheque Payment');
  const [recDate, setRecDate] = useState(todayStr());
  const [recBusy, setRecBusy] = useState(false);

  // Customer Management
  const [custSearch, setCustSearch] = useState('');
  const [showCustModal, setShowCustModal] = useState(false);
  const [editingCustId, setEditingCustId] = useState<string | null>(null);
  const [cName, setCName] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cEmail, setCEmail] = useState('');
  const [cPan, setCPan] = useState('');
  const [cAge, setCAge] = useState('૪૦');
  const [cOccupation, setCOccupation] = useState('વેપાર / નોકરી');
  const [cAddress, setCAddress] = useState('અમદાવાદ, ગુજરાત');
  const [cUnit, setCUnit] = useState('');
  const [cNotes, setCNotes] = useState('');
  const [custBusy, setCustBusy] = useState(false);

  // Gujarati Legal Docs modal
  const [docTarget, setDocTarget] = useState<Booking | null>(null);
  const [docPan, setDocPan] = useState('');
  const [docAge, setDocAge] = useState('૪૦');
  const [docOccupation, setDocOccupation] = useState('વેપાર / નોકરી');
  const [docAddress, setDocAddress] = useState('અમદાવાદ, ગુજરાત');
  const [docPhone, setDocPhone] = useState('');
  const [docBusy, setDocBusy] = useState(false);

  const openDocModal = (b: Booking) => {
    const contact = customers.find(customer => isBookingContact(customer, b));
    setDocTarget(b);
    setDocPhone(b.buyerPhone || '');
    setDocPan(contact?.pan || (b as any).buyerPan || '');
    setDocAge(contact?.age || (b as any).buyerAge || '૪૦');
    setDocOccupation(contact?.occupation || (b as any).buyerOccupation || 'વેપાર / નોકરી');
    setDocAddress(contact?.address || (b as any).buyerAddress || 'અમદાવાદ, ગુજરાત');
  };

  // Import modal
  const [showImport, setShowImport] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState('');
  const [importCreated, setImportCreated] = useState(0);
  const [importErrors, setImportErrors] = useState<string[]>([]);

  const load = useCallback(async () => {
    if (!activeSiteId) {
      setLoading(false);
      return;
    }
    try {
      const [{ bookings: b }, { customers: cList }, { payments: pList }] = await Promise.all([
        api.getBookings(activeSiteId),
        api.getCustomers(activeSiteId),
        api.getSitePayments(activeSiteId),
      ]);
      setBookings(b);
      setCustomers(cList);
      setPayments(pList.filter(payment => !payment.receiptDeleted));
    } finally {
      setLoading(false);
    }
  }, [activeSiteId]);

  useEffect(() => {
    setLoading(true);
    void load();
  }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  // Booking CRUD
  const createBooking = async () => {
    if (!activeSiteId) return;
    if (!bName.trim()) {
      showAlert('Missing name', 'Enter buyer name.');
      return;
    }
    setFormBusy(true);
    try {
      await api.createBooking(activeSiteId, {
        buyerName: bName.trim(),
        buyerPhone: bPhone.trim(),
        unitRef: bUnit.trim(),
        amount: Number(bAmount) || 0,
        tokenAmount: Number(bToken) || 0,
        status: 'booked',
      });
      setBName('');
      setBPhone('');
      setBUnit('');
      setBAmount('');
      setBToken('');
      setShowBookingForm(false);
      await load();
    } catch (e) {
      showAlert('Error', e instanceof Error ? e.message : 'Could not create booking');
    } finally {
      setFormBusy(false);
    }
  };

  const submitPayment = async (andGenerateReceipt = false) => {
    if (!payTarget) return;
    const amt = Number(payAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      showAlert('Invalid amount', 'Enter a positive amount.');
      return;
    }
    setPayBusy(true);
    try {
      const res = await api.addPayment(payTarget.id, {
        amount: amt,
        mode: payMode,
        note: payNote.trim(),
        date: payDate || todayStr(),
        bankName: payBank.trim() || undefined,
        bankBranch: payBranch.trim() || undefined,
        refNo: payRef.trim() || undefined,
      });
      const currentTarget = payTarget;
      setPayTarget(null);
      setPayAmount('');
      setPayNote('');
      setPayBank('State Bank of India');
      setPayBranch('');
      setPayRef('');
      setPayDate(todayStr());
      await load();

      if (andGenerateReceipt && res?.payment) {
        await previewPaymentReceiptPdf(res.payment, currentTarget, activeSite || undefined);
      }
    } catch (e) {
      showAlert('Error', e instanceof Error ? e.message : 'Could not record payment');
    } finally {
      setPayBusy(false);
    }
  };

  const paymentActions = (p: Payment, booking?: Booking) => {
    const confirmAction = (reverse: boolean) => {
      const title = reverse ? 'Reverse payment' : 'Delete receipt';
      const message = reverse ? 'Remove this amount from collections and mark the payment reversed?' : 'Delete this receipt? The payment will still count toward collections.';
      const apply = async () => {
        try {
          await (reverse ? api.reversePayment(p.id) : api.deleteReceipt(p.id));
          await load();
        } catch (error) {
          const reason = error instanceof Error ? error.message : 'Please retry.';
          if (Platform.OS === 'web') window.alert(reason); else showAlert(title, reason);
        }
      };
      if (Platform.OS === 'web') { if (window.confirm(message)) void apply(); }
      else showAlert(title, message, [{ text: 'Cancel' }, { text: title, style: 'destructive', onPress: apply }]);
    };
    const action = (label: string, icon: keyof typeof Ionicons.glyphMap, onPress: () => void) => (
      <TouchableOpacity accessibilityLabel={label} accessibilityRole="button" onPress={onPress}
        style={{ width: 36, height: 40, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={17} color={icon === 'trash-outline' ? c.danger : c.subtext} />
      </TouchableOpacity>
    );
    return <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' }}>
      {p.reversed ? <Badge label="Reversed" tone="warning" /> : <>
        {action('Reverse payment', 'arrow-undo-outline', () => confirmAction(true))}
        {action('Preview receipt', 'receipt-outline', () => generateReceiptForPayment(p, booking))}
      </>}
      {action('Delete receipt', 'trash-outline', () => confirmAction(false))}
    </View>;
  };

  const generateReceiptForPayment = async (p: Payment, b?: Booking) => {
    const booking = b || bookings.find((candidate) => candidate.id === p.bookingId);
    if (!booking) {
      showAlert('Booking not found', 'Cannot determine buyer for this payment.');
      return;
    }
    try {
      await previewPaymentReceiptPdf(p, booking, activeSite || undefined);
    } catch (err) {
      showAlert('Error', err instanceof Error ? err.message : 'Could not generate receipt');
    }
  };

  const deleteBooking = (b: Booking) => {
    showAlert('Delete booking', `Remove booking for ${b.buyerName}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.deleteBooking(b.id);
            await load();
          } catch (e) {
            showAlert('Error', e instanceof Error ? e.message : 'Could not delete');
          }
        },
      },
    ]);
  };

  // Customer CRUD Operations
  const openNewCustomerModal = () => {
    setContactBooking(null); setSource('');setSourceDetail('');setInterest('');setBudget('');setInquiryStage('New');
    setEditingCustId(null);
    setCName('');
    setCPhone('');
    setCEmail('');
    setCPan('');
    setCAge('');
    setCOccupation('');
    setCAddress('');
    setCUnit('');
    setCNotes('');
    setShowCustModal(true);
  };

  const openEditCustomerModal = (c: Customer) => {
    setContactBooking(null);
    setSource(c.inquirySource || '');setSourceDetail(c.sourceDetail || '');setInterest(c.interest || '');
    setBudget(c.budget ? String(c.budget) : '');setInquiryStage(c.inquiryStage || 'New');
    setEditingCustId(c.id);
    setCName(c.name);
    setCPhone(c.phone || '');
    setCEmail(c.email || '');
    setCPan(c.pan || '');
    setCAge(c.age || '');
    setCOccupation(c.occupation || '');
    setCAddress(c.address || '');
    setCUnit(c.unitRef || '');
    setCNotes(c.notes || '');
    setShowCustModal(true);
  };

  const saveCustomer = async () => {
    if (!activeSiteId) return;
    if (!cName.trim()) {
      showAlert('Missing name', 'Please enter customer name.');
      return;
    }
    setCustBusy(true);
    try {
      const details={name:cName.trim(), phone:cPhone.trim(), email:cEmail.trim(), pan:cPan.trim(),
        age:cAge.trim(),occupation:cOccupation.trim(),address:cAddress.trim(),notes:cNotes.trim(),unitRef:cUnit.trim(),
        ...(contactBooking ? {} : { inquirySource:source,sourceDetail:sourceDetail.trim(),budget:Number(budget.replace(/,/g,'')),interest,inquiryStage })};
      if (details.budget !== undefined && (!Number.isFinite(details.budget) || details.budget < 0)) throw new Error('Enter a valid expected budget.');
      if (contactBooking) await api.editBookingContact(contactBooking.id,details);
      else if(editingCustId) await api.updateCustomer(editingCustId,details);
      else await api.createCustomer(activeSiteId,{...details,siteId:activeSiteId});
      setShowCustModal(false);
      await load();
    } catch (e) {
      showAlert('Error', e instanceof Error ? e.message : 'Could not save customer');
    } finally {
      setCustBusy(false);
    }
  };

  const deleteCustomer = (cust: Customer) => {
    showAlert('Delete Customer', `Are you sure you want to delete customer "${cust.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.deleteCustomer(cust.id);
            await load();
          } catch (e) {
            showAlert('Error', e instanceof Error ? e.message : 'Could not delete customer');
          }
        },
      },
    ]);
  };

  // Receipt Modal Openers
  const openReceiptForBooking = (b: Booking) => {
    const bookingPayments = payments.filter((p) => p.bookingId === b.id);
    const lastPayment = bookingPayments.find(p => !p.reversed && !p.receiptDeleted);
    const amt = lastPayment ? lastPayment.amount : (b.collected > 0 ? b.collected : (b.tokenAmount > 0 ? b.tokenAmount : b.amount));
    setReceiptTarget({
      buyerName: b.buyerName,
      unitRef: b.unitRef,
      amount: amt,
      bookingId: b.id,
    });
    setRecAmount(String(amt));
    setRecNo(lastPayment ? receiptNumber(b.unitRef, lastPayment.receiptSerial || 1) : '');
    setRecBranch(lastPayment?.bankBranch || '');
    setRecMode(lastPayment?.mode || 'bank');
    setRecBank(lastPayment?.bankName || 'State Bank of India');
    setRecBranch(lastPayment?.bankBranch || '');
    setRecRef(lastPayment?.refNo ? `Ref: ${lastPayment.refNo}` : 'RTGS / NEFT Transfer');
    setRecDate(lastPayment?.date || todayStr());
  };

  const previewReceipt = async () => {
    if (!receiptTarget) return;
    const amt = Number(recAmount) || 0;
    setRecBusy(true);
    try {
      await previewReceiptPdf({
        date: fmtDate(recDate),
        receiptNo: recNo.trim() || receiptNumber(receiptTarget.unitRef, (await api.nextReceiptSerial(receiptTarget.bookingId || receiptTarget.customerId!)).serial),
        buyerName: receiptTarget.buyerName,
        amount: amt,
        paymentMode: `${recMode.toUpperCase()}${recRef.trim() ? ' - ' + recRef.trim() : ''}`,
        bankName: recBank.trim(),
        bankBranch: recBranch.trim() || '',
        txDate: fmtDate(recDate),
      });
      setReceiptTarget(null);
    } catch (e) {
      showAlert('Error', e instanceof Error ? e.message : 'Could not generate receipt');
    } finally {
      setRecBusy(false);
    }
  };

  const genDoc = async (kind: 'agreement' | 'deed') => {
    if (!docTarget || !activeSite) return;
    const b = { ...docTarget, buyerPhone: docPhone.trim() };
    setDocBusy(true);
    try {
      if (kind === 'agreement') {
        await previewAgreementPdf(b, activeSite, undefined, undefined, {
          buyerPan: docPan.trim() || undefined,
          buyerAge: docAge.trim() || undefined,
          buyerOccupation: docOccupation.trim() || undefined,
          buyerAddress: docAddress.trim() || undefined,
        });
      } else {
        await previewDeedPdf(b, activeSite, undefined, undefined, {
          buyerPan: docPan.trim() || undefined,
          buyerAge: docAge.trim() || undefined,
          buyerOccupation: docOccupation.trim() || undefined,
          buyerAddress: docAddress.trim() || undefined,
        });
      }
      setDocTarget(null);
    } catch (e) {
      showAlert('Error', e instanceof Error ? e.message : 'Could not generate document');
    } finally {
      setDocBusy(false);
    }
  };

  const pickAndImportXlsx = async () => {
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel'],
        copyToCacheDirectory: Platform.OS !== 'android',
      });
      if (picked.canceled || !picked.assets || picked.assets.length === 0) return;
      const asset = picked.assets[0];
      setImporting(true);
      setImportProgress('Reading file…');
      setImportCreated(0);
      setImportErrors([]);

      const buf = Platform.OS === 'web'
        ? await (asset.file ?? await (await fetch(asset.uri)).blob()).arrayBuffer()
        : await new ExpoFile(asset.uri).arrayBuffer();

      const { rows, errors } = await parseBookingsXlsx(buf);
      if (rows.length === 0 && errors.length === 0) {
        showAlert('No data', 'Could not find any rows in the spreadsheet.');
        setImporting(false);
        return;
      }
      setImportProgress(`Parsed ${rows.length} rows. Importing…`);

      if (!activeSiteId) return;
      const { created, errors: importErrors } = await api.importBookings(
        activeSiteId,
        rows.map((r: BookingRow) => ({
          buyerName: r.buyerName,
          buyerPhone: r.buyerPhone,
          unitRef: r.unitRef,
          amount: r.amount,
          tokenAmount: r.tokenAmount,
          status: r.status,
        })),
      );

      setImportCreated(created.length);
      setImportErrors(importErrors);
      setImportProgress('Done');
      await load();
      if (importErrors.length > 0) {
        showAlert('Import complete', `Imported ${created.length} rows. ${importErrors.length} errors — see log.`);
      } else {
        showAlert('Import complete', `Successfully imported ${created.length} flats/shops.`);
      }
    } catch (e) {
      showAlert('Import failed', e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setImporting(false);
    }
  };

  // Filtered customers
  const leads = customers.filter(customer => !bookings.some(b => b.status !== 'cancelled' && isBookingContact(customer, b)));
  const filteredCustomers = leads.filter((cust) => {
    if (!custSearch.trim()) return true;
    const q = custSearch.toLowerCase();
    return [cust.name, cust.phone, cust.pan, cust.unitRef, cust.address, cust.email,
      cust.inquirySource, cust.sourceDetail, cust.interest, cust.inquiryStage]
      .some(value => value?.toLowerCase().includes(q.trim()));
  });

  return (
    <View style={{ flex: 1 }}>
      <ScreenGradient>
        <SafeAreaView style={{ flex: 1 }} edges={['top']}>
          <ScreenHeader title="Sales" subtitle={activeSite?.name || 'No site selected'} />
          <SiteBar />

          {!activeSiteId ? (
            <NoActiveSite />
          ) : (
            <>
              {/* Screen Tabs */}
              <View style={styles.tabs}>
                {(['inventory', 'bookings', 'customers'] as const).map((t) => (
                  <TouchableOpacity
                    key={t}
                    style={[styles.tab, tab === t && styles.tabActive]}
                    onPress={() => setTab(t)}
                  >
                    <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
                      {t === 'inventory'
                        ? 'Flats & Shops'
                        : t === 'bookings'
                        ? `Bookings (${bookings.length})`
                        : `Leads (${leads.length})`}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Tab 1: Flats & Shops Inventory */}
              {tab === 'inventory' ? (
                <InventoryView
                  siteId={activeSiteId}
                  siteName={activeSite?.name || 'Santora'}
                  onBookUnit={handleBookUnitFromInventory}
                  onInventoryUpdated={load}
                />
              ) : tab === 'bookings' ? (
                /* Tab 2: Bookings */
                <FlatList
                  data={matchingBookings}
                  keyExtractor={(b) => b.id}
                  contentContainerStyle={{ padding: 20, paddingTop: 8, gap: 12, paddingBottom: 40 }}
                  showsVerticalScrollIndicator={false}
                  refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.accent} />}
                  ListHeaderComponent={
                    <View style={{ gap: 12 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><SalesSearch value={bookingSearch} onChange={setBookingSearch} placeholder="Search buyer, unit, phone or status" />
                        <TouchableOpacity style={styles.addCustBtn} accessibilityRole="button"
                          accessibilityLabel={showBookingForm ? 'Cancel new booking' : 'New booking'}
                          onPress={() => setShowBookingForm(!showBookingForm)}>
                          <Ionicons name={showBookingForm ? 'close' : 'add'} size={16} color="#fff" style={{ marginRight: 6 }} />
                          <Text style={styles.addCustBtnText}>{showBookingForm ? 'Cancel' : 'Add'}</Text>
                        </TouchableOpacity>
                      </View>
                      {showBookingForm ? (
                      <Card style={{ gap: 12, marginBottom: 4 }}>
                        <Text style={styles.formTitle}>New booking</Text>
                        <Field label="Buyer name">
                          <TextInput value={bName} onChangeText={setBName} placeholder="Full name" />
                        </Field>
                        <View style={styles.formRow}>
                          <View style={{ flex: 1 }}>
                            <Field label="Phone" hint={mobileError(bPhone)}>
                              <TextInput
                                value={bPhone}
                                onChangeText={setBPhone}
                                placeholder="98xxxxxxxx"
                                keyboardType="phone-pad"
                              />
                            </Field>
                          </View>
                          <View style={{ flex: 1 }}>
                            <Field label="Unit ref">
                              <TextInput value={bUnit} onChangeText={setBUnit} placeholder="A-302" />
                            </Field>
                          </View>
                        </View>
                        <View style={styles.formRow}>
                          <View style={{ flex: 1 }}>
                            <Field label="Amount (₹)">
                              <TextInput value={bAmount} onChangeText={setBAmount} placeholder="0" keyboardType="numeric" />
                            </Field>
                          </View>
                          <View style={{ flex: 1 }}>
                            <Field label="Token (₹)">
                              <TextInput value={bToken} onChangeText={setBToken} placeholder="0" keyboardType="numeric" />
                            </Field>
                          </View>
                        </View>
                        <Button title="Create booking" onPress={createBooking} disabled={!!mobileError(bPhone)} loading={formBusy} icon="checkmark" />
                      </Card>
                    ) : null}</View>
                  }
                  renderItem={({ item }) => {
                    const pct = item.amount > 0 ? Math.min(100, (item.collected / item.amount) * 100) : 0;
                    const done = pct >= 100;
                    const bookingPayments = payments.filter((p) => p.bookingId === item.id);
                    const isExpanded = !!expandedBookingPayments[item.id];
                    return (
                      <Card>
                        <View style={styles.bTop}>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.buyer}>{item.buyerName}</Text>
                            <Text style={styles.bMeta}>
                              Unit {item.unitRef || '—'} {item.buyerPhone ? `• ${item.buyerPhone}` : ''}
                            </Text>
                          </View>
                          <View style={{flexDirection:'row'}}>
                            {(['Edit buyer','Call','WhatsApp'] as const).map((action,i)=><TouchableOpacity key={action}
                              accessibilityRole="button" accessibilityLabel={action+' '+item.buyerName} style={{padding:8}}
                              onPress={()=>{
                                if(i===0){
                                  const customer=customers.find(c => isBookingContact(c, item));
                                  if(customer) openEditCustomerModal(customer); else openNewCustomerModal();
                                  setContactBooking(item);setCName(item.buyerName);setCPhone(item.buyerPhone);setCUnit(item.unitRef);return;
                                }
                                if(!item.buyerPhone || mobileError(item.buyerPhone)){showAlert('Mobile number needed','Edit the buyer to enter a valid mobile number.');return}
                                const number='91'+item.buyerPhone.replace(/\D/g,'').slice(-10);
                                Linking.openURL(i===1?'tel:+'+number:'https://wa.me/'+number).catch(()=>showAlert('Could not open',action+' is unavailable on this device.'));
                              }}><Ionicons name={i===0?'pencil-outline':i===1?'call-outline':'logo-whatsapp'} size={18} color={c.accent}/></TouchableOpacity>)}
                          </View>
                        </View>

                        <View style={styles.amtRow}>
                          <View>
                            <Text style={styles.amtLabel}>Deal value</Text>
                            <Text style={styles.amtValue}>{fmtMoney(item.amount)}</Text>
                          </View>
                          <View style={{ alignItems: 'flex-end' }}>
                            <Text style={styles.amtLabel}>Collected</Text>
                            <Text style={[styles.amtValue, { color: c.success }]}>{fmtMoney(item.collected)}</Text>
                          </View>
                        </View>

                        <View style={{ marginTop: 10 }}>
                          <ProgressBar value={pct} tone={done ? 'success' : 'accent'} />
                          <View style={styles.pctRow}>
                            <Text style={styles.pctText}>{Math.round(pct)}% collected</Text>
                            <Text style={styles.pctText}>Bal {fmtMoney(Math.max(0, item.amount - item.collected))}</Text>
                          </View>
                        </View>

                        <View style={styles.actions}>
                          <Button
                            title="Pay"
                            small
                            variant="success"
                            icon="cash-outline"
                            onPress={() => {
                              setPayTarget(item);
                              setPayAmount('');
                              setPayMode('upi');
                              setPayBank('State Bank of India');
                              setPayBranch('');
                              setPayRef('');
                              setPayDate(todayStr());
                              setPayNote('');
                            }}
                            style={{ flex: 1 }}
                          />
                          <Button
                            title="Receipt"
                            small
                            variant="primary"
                            icon="receipt-outline"
                            onPress={() => openReceiptForBooking(item)}
                            style={{ flex: 1 }}
                          />
                          <Button
                            title="Docs"
                            small
                            variant="outline"
                            icon="folder-open-outline"
                            onPress={() => openDocModal(item)}
                            style={{ flex: 1 }}
                          />
                          <TouchableOpacity onPress={() => deleteBooking(item)} style={styles.trash}>
                            <Ionicons name="trash-outline" size={17} color={c.danger} />
                          </TouchableOpacity>
                        </View>

                        {/* Payment Records Section with individual Receipt button for each and every payment */}
                        <TouchableOpacity
                          style={styles.paymentSectionToggle}
                          onPress={() => toggleBookingPayments(item.id)}
                          activeOpacity={0.7}
                        >
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                            <Ionicons name="receipt-outline" size={15} color={c.accent} />
                            <Text style={styles.paymentSectionTitle}>
                              Payment Records ({bookingPayments.length})
                            </Text>
                          </View>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                            <Text style={{ fontSize: 11, color: c.subtext, fontWeight: '600' }}>
                              {isExpanded ? 'Hide' : 'View receipts'}
                            </Text>
                            <Ionicons name={isExpanded ? 'chevron-up' : 'chevron-down'} size={15} color={c.subtext} />
                          </View>
                        </TouchableOpacity>

                        {isExpanded && (
                          <View style={styles.paymentListContainer}>
                            {bookingPayments.length === 0 ? (
                              <Text style={styles.noPaymentsText}>
                                No payments recorded yet. Tap "Pay" above to record a payment.
                              </Text>
                            ) : (
                              bookingPayments.map((p) => (
                                <View key={p.id} style={styles.paymentRecordCard}>
                                  <View style={{ flex: 1, marginRight: 8 }}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                      <Text style={styles.payRecordAmt}>{fmtMoney(p.amount)}</Text>
                                      <Badge label={p.mode.toUpperCase()} tone="accent" />
                                      <Text style={styles.payRecordDate}>{fmtDate(p.date)}</Text>
                                    </View>
                                    {(p.bankName || p.bankBranch || p.refNo || p.note) ? (
                                      <View style={{ marginTop: 4 }}>
                                        {p.bankName ? (
                                          <Text style={styles.payRecordBank}>
                                            🏦 {p.bankName}
                                            {p.bankBranch ? ` • Branch: ${p.bankBranch}` : ''}
                                          </Text>
                                        ) : null}
                                        {p.refNo ? (
                                          <Text style={styles.payRecordRef}>Ref: {p.refNo}</Text>
                                        ) : p.note ? (
                                          <Text style={styles.payRecordRef}>{p.note}</Text>
                                        ) : null}
                                      </View>
                                    ) : null}
                                  </View>
                                  {paymentActions(p, item)}
                                </View>
                              ))
                            )}
                          </View>
                        )}
                      </Card>
                    );
                  }}
                  ListEmptyComponent={
                    loading ? (
                      <View style={{ gap: 10 }}>
                        {[0, 1, 2].map((i) => (
                          <Skeleton key={i} height={160} />
                        ))}
                      </View>
                    ) : (
                      <View style={{ paddingTop: 20 }}>
                        <Empty icon="pricetags-outline" title={query ? "No matching bookings" : "No bookings"} subtitle={query ? "Try another buyer, unit, phone or status." : "Tap + to add the first unit booking."} />
                      </View>
                    )
                  }
                />
              ) : (
                /* Tab 3: Customers Data (CRUD) */
                <View style={{ flex: 1 }}>
                  {/* Search and Add customer toolbar */}
                  <View style={styles.custToolbar}>
                    <SalesSearch value={custSearch} onChange={setCustSearch} placeholder="Search name, phone, source, interest…" />
                    <TouchableOpacity style={styles.addCustBtn} onPress={openNewCustomerModal}>
                      <Ionicons name="person-add" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                      <Text style={styles.addCustBtnText}>Add</Text>
                    </TouchableOpacity>
                  </View>

                  {/* Customer List */}
                  <FlatList
                    data={filteredCustomers}
                    keyExtractor={(cust) => cust.id}
                    contentContainerStyle={{ padding: 20, paddingTop: 6, gap: 12, paddingBottom: 50 }}
                    showsVerticalScrollIndicator={false}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.accent} />}
                    renderItem={({ item }) => {
                      const initials = item.name
                        .split(' ')
                        .map((n) => n[0])
                        .slice(0, 2)
                        .join('')
                        .toUpperCase();

                      return (
                        <Card style={{ gap: 10 }}>
                          {/* Customer Header */}
                          <View style={styles.custHeader}>
                            <View style={styles.custAvatar}>
                              <Text style={styles.custAvatarText}>{initials || 'CU'}</Text>
                            </View>
                            <View style={{ flex: 1 }}>
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                <Text style={styles.custName}>{item.name}</Text>
                                {item.unitRef ? (
                                  <Badge label={`Unit ${item.unitRef}`} tone="accent" />
                                ) : null}
                              </View>
                              <Text style={styles.custPhone}>
                                <Ionicons name="call-outline" size={12} color={c.subtext} /> {item.phone || 'No phone'}
                              </Text>
                            </View>
                          </View>

                          {[item.inquiryStage,item.inquirySource,item.sourceDetail,item.interest,item.budget?fmtMoney(item.budget):''].some(Boolean) &&
                            <Text style={styles.bMeta}>{[item.inquiryStage,item.inquirySource,item.sourceDetail,item.interest,item.budget?'Budget '+fmtMoney(item.budget):''].filter(Boolean).join(' · ')}</Text>}
                          {/* Customer Details Pill / Grid */}
                          <View style={styles.custDetailGrid}>
                            {item.email ? (
                              <View style={styles.detailItem}>
                                <Ionicons name="mail-outline" size={13} color={c.subtext} />
                                <Text style={styles.detailText}>{item.email}</Text>
                              </View>
                            ) : null}
                            {item.pan ? (
                              <View style={styles.detailItem}>
                                <Ionicons name="card-outline" size={13} color={c.accent} />
                                <Text style={[styles.detailText, { fontWeight: '700' }]}>PAN: {item.pan}</Text>
                              </View>
                            ) : null}
                            {item.age || item.occupation ? (
                              <View style={styles.detailItem}>
                                <Ionicons name="briefcase-outline" size={13} color={c.subtext} />
                                <Text style={styles.detailText}>
                                  {item.age ? `Age: ${item.age} yrs` : ''}
                                  {item.age && item.occupation ? ' • ' : ''}
                                  {item.occupation || ''}
                                </Text>
                              </View>
                            ) : null}
                            {item.address ? (
                              <View style={styles.detailItem}>
                                <Ionicons name="location-outline" size={13} color={c.subtext} />
                                <Text style={styles.detailText} numberOfLines={1}>{item.address}</Text>
                              </View>
                            ) : null}
                          </View>

                          {item.notes ? (
                            <Text style={styles.custNotes}>Note: {item.notes}</Text>
                          ) : null}

                          {/* Customer Actions */}
                          <View style={styles.actions}>
                            <Button
                              title="Edit"
                              small
                              variant="outline"
                              icon="create-outline"
                              onPress={() => openEditCustomerModal(item)}
                              style={{ flex: 1 }}
                            />
                            <TouchableOpacity onPress={() => deleteCustomer(item)} style={styles.trash}>
                              <Ionicons name="trash-outline" size={17} color={c.danger} />
                            </TouchableOpacity>
                          </View>

                        </Card>
                      );
                    }}
                    ListEmptyComponent={
                      loading ? (
                        <View style={{ gap: 10 }}>
                          {[0, 1, 2].map((i) => (
                            <Skeleton key={i} height={140} />
                          ))}
                        </View>
                      ) : (
                        <View style={{ paddingTop: 30 }}>
                          <Empty
                            icon="people-outline"
                            title="No leads found"
                            subtitle={custSearch ? 'No leads match your search.' : 'Tap "Add" to record a new inquiry.'}
                          />
                        </View>
                      )
                    }
                  />
                </View>
              )}
            </>
          )}
        </SafeAreaView>
      </ScreenGradient>

      {/* Customer Create / Edit Modal */}
      <Modal visible={showCustModal} transparent animationType="slide" onRequestClose={() => setShowCustModal(false)}>
        <View style={[styles.overlay, desktop && desktopOverlay]}>
          <View style={[styles.sheet, desktop && desktopDialog, { maxHeight: '88%' }]}>
            <View style={styles.sheetHead}>
              <Text style={styles.sheetTitle}>{contactBooking ? 'Edit buyer details' : editingCustId ? 'Edit lead' : 'New inquiry'}</Text>
              <TouchableOpacity onPress={() => setShowCustModal(false)}>
                <Ionicons name="close" size={24} color={c.subtext} />
              </TouchableOpacity>
            </View>
            <Text style={styles.sheetSub}>
              {contactBooking ? 'Update the contact for this booking.' : 'Record contact details and property preferences.'}
            </Text>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 12, marginTop: 14 }}>
              <Field label="Full Name *">
                <TextInput value={cName} onChangeText={setCName} placeholder="e.g. Ramesh Govindbhai Patel" />
              </Field>

              <View style={styles.formRow}>
                <View style={{ flex: 1 }}>
                  <Field label="Phone Number" hint={mobileError(cPhone)}>
                    <TextInput
                      value={cPhone}
                      onChangeText={setCPhone}
                      placeholder="98xxxxxxxx"
                      keyboardType="phone-pad"
                    />
                  </Field>
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="Allotted Unit">
                    <TextInput editable={!contactBooking} value={cUnit} onChangeText={setCUnit} placeholder="e.g. A-201" />
                  </Field>
                </View>
              </View>

              <View style={styles.formRow}>
                <View style={{ flex: 1 }}>
                  <Field label="Email">
                    <TextInput
                      value={cEmail}
                      onChangeText={setCEmail}
                      placeholder="name@email.com"
                      keyboardType="email-address"
                      autoCapitalize="none"
                    />
                  </Field>
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="PAN Card No." hint={panError(cPan)}>
                    <TextInput
                      value={cPan}
                      onChangeText={text => setCPan(text.toUpperCase())}
                      placeholder="ABCDE1234F"
                      autoCapitalize="characters"
                    />
                  </Field>
                </View>
              </View>

              <View style={styles.formRow}>
                <View style={{ flex: 1 }}>
                  <Field label="Age (Years)">
                    <TextInput value={cAge} onChangeText={setCAge} placeholder="૪૦" />
                  </Field>
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="Occupation / Trade">
                    <TextInput value={cOccupation} onChangeText={setCOccupation} placeholder="વેપાર / નોકરી" />
                  </Field>
                </View>
              </View>

              <Field label="Residential Address">
                <TextInput
                  value={cAddress}
                  onChangeText={setCAddress}
                  placeholder="અમદાવાદ, ગુજરાત"
                />
              </Field>

              {!contactBooking && <>
                {([{label:'Inquiry source',options:['Broker','Advertisement','Newspaper','Referral','Walk-in','Other'],value:source,set:setSource},
                  {label:'Property interest',options:['1 BHK','2 BHK','3 BHK','4+ BHK','Shop','Other'],value:interest,set:setInterest},
                  {label:'Inquiry stage',options:['New','Contacted','Site visit','Negotiating','Converted','Lost'],value:inquiryStage,set:setInquiryStage}]).map(group=>
                  <Field key={group.label} label={group.label}><View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>{group.options.map(option=>
                    <Button key={option} small title={option} variant={group.value===option?'primary':'outline'} onPress={()=>group.set(option)}/>)}</View></Field>)}
                <Field label="Source details"><TextInput placeholder="Broker name, ad platform or newspaper" value={sourceDetail} onChangeText={setSourceDetail}/></Field>
                <Field label="Expected budget (₹)"><TextInput keyboardType="numeric" value={budget} onChangeText={setBudget}/></Field>
              </>}
              <Field label="Notes / Remarks">
                <TextInput
                  value={cNotes}
                  onChangeText={setCNotes}
                  placeholder="Any preferences or booking remarks"
                />
              </Field>

              <Button
                title={contactBooking || editingCustId ? 'Save changes' : 'Save lead'}
                onPress={saveCustomer}
                disabled={!!mobileError(cPhone) || !!panError(cPan)} loading={custBusy}
                icon="checkmark"
                style={{ marginTop: 8 }}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Exact 8.5 * 5.5 Inch Receipt Generation Modal */}
      <Modal visible={receiptTarget !== null} transparent animationType="slide" onRequestClose={() => setReceiptTarget(null)}>
        <View style={[styles.overlay, desktop && desktopOverlay]}>
          <View style={[styles.sheet, desktop && desktopDialog, { maxHeight: '85%' }]}>
            <View style={styles.sheetHead}>
              <View>
                <Text style={styles.sheetTitle}>Generate Receipt (8.5 × 5.5 in)</Text>
                <Text style={styles.sheetSub}>
                  {receiptTarget?.buyerName} {receiptTarget?.unitRef ? `• Unit ${receiptTarget.unitRef}` : ''}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setReceiptTarget(null)}>
                <Ionicons name="close" size={24} color={c.subtext} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 12, marginTop: 14 }}>
              <View style={styles.formRow}>
                <View style={{ flex: 1 }}>
                  <Field label="Receipt No.">
                    <TextInput value={recNo} onChangeText={setRecNo} placeholder="Assigned on preview" />
                  </Field>
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="Receipt Date">
                    <TextInput value={recDate} onChangeText={setRecDate} placeholder="YYYY-MM-DD" />
                  </Field>
                </View>
              </View>

              <Field label="Amount Received (₹)">
                <TextInput
                  value={recAmount}
                  onChangeText={setRecAmount}
                  placeholder="500000"
                  keyboardType="numeric"
                />
              </Field>

              <Field label="Payment Mode">
                <View style={styles.modeRow}>
                  {MODES.map((m) => (
                    <TouchableOpacity
                      key={m}
                      style={[styles.modeChip, recMode === m && styles.modeChipActive]}
                      onPress={() => setRecMode(m)}
                    >
                      <Text style={[styles.modeText, recMode === m && styles.modeTextActive]}>
                        {m.toUpperCase()}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </Field>

              <Field label="Bank Name">
                <TextInput
                  value={recBank}
                  onChangeText={setRecBank}
                  placeholder="State Bank of India / HDFC Bank"
                />
              </Field>

              <Field label="Bank Branch">
                <TextInput
                  value={recBranch}
                  onChangeText={setRecBranch}
                  placeholder="e.g. Bodakdev Branch / SG Highway Branch"
                />
              </Field>

              <Field label="Cheque / Draft / RTGS / IMPS Ref No.">
                <TextInput
                  value={recRef}
                  onChangeText={setRecRef}
                  placeholder="e.g. Cheque No. 402195 / UTR HDFC0001928"
                />
              </Field>

              <Button
                title="Preview receipt"
                onPress={previewReceipt}
                loading={recBusy}
                icon="receipt-outline"
                variant="primary"
                style={{ marginTop: 10, marginBottom: 10 }}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Payment modal */}
      <Modal visible={payTarget !== null} transparent animationType="slide" onRequestClose={() => setPayTarget(null)}>
        <View style={[styles.overlay, desktop && desktopOverlay]}>
          <View style={[styles.sheet, desktop && desktopDialog, { maxHeight: '90%' }]}>
            <View style={styles.sheetHead}>
              <View>
                <Text style={styles.sheetTitle}>Record Payment</Text>
                <Text style={styles.sheetSub}>
                  {payTarget?.buyerName} • Unit {payTarget?.unitRef || '—'} • Bal{' '}
                  {fmtMoney(Math.max(0, (payTarget?.amount || 0) - (payTarget?.collected || 0)))}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setPayTarget(null)}>
                <Ionicons name="close" size={24} color={c.subtext} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 12, marginTop: 12, paddingBottom: 16 }}>
              <View style={styles.formRow}>
                <View style={{ flex: 1 }}>
                  <Field label="Amount (₹)">
                    <TextInput
                      value={payAmount}
                      onChangeText={setPayAmount}
                      placeholder="0"
                      keyboardType="numeric"
                      autoFocus
                    />
                  </Field>
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="Payment Date">
                    <TextInput
                      value={payDate}
                      onChangeText={setPayDate}
                      placeholder="YYYY-MM-DD"
                    />
                  </Field>
                </View>
              </View>

              <Field label="Payment Mode">
                <View style={styles.modeRow}>
                  {MODES.map((m) => (
                    <TouchableOpacity
                      key={m}
                      style={[styles.modeChip, payMode === m && styles.modeChipActive]}
                      onPress={() => setPayMode(m)}
                    >
                      <Text style={[styles.modeText, payMode === m && styles.modeTextActive]}>
                        {m.toUpperCase()}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </Field>

              <Field label="Cheque / Draft / RTGS Ref No.">
                <TextInput
                  value={payRef}
                  onChangeText={setPayRef}
                  placeholder="e.g. Cheque No. 402195 / UTR HDFC0001928"
                />
              </Field>

              <Field label="Bank Name">
                <TextInput
                  value={payBank}
                  onChangeText={setPayBank}
                  placeholder="e.g. State Bank of India / HDFC Bank"
                />
              </Field>

              <Field label="Bank Branch (New Line)">
                <TextInput
                  value={payBranch}
                  onChangeText={setPayBranch}
                  placeholder="e.g. Bodakdev Branch / SG Highway Branch"
                />
              </Field>

              <Field label="Note / Remarks">
                <TextInput
                  value={payNote}
                  onChangeText={setPayNote}
                  placeholder="e.g. Installment 1 / Booking Token"
                />
              </Field>

              <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
                <Button
                  title="Save Payment"
                  onPress={() => submitPayment(false)}
                  loading={payBusy}
                  variant="outline"
                  icon="checkmark"
                  style={{ flex: 1 }}
                />
                <Button
                  title="Save & Preview Receipt"
                  onPress={() => submitPayment(true)}
                  loading={payBusy}
                  variant="primary"
                  icon="receipt-outline"
                  style={{ flex: 1.3 }}
                />
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Gujarati Docs modal */}
      <Modal visible={docTarget !== null} transparent animationType="slide" onRequestClose={() => setDocTarget(null)}>
        <View style={[styles.overlay, desktop && desktopOverlay]}>
          <View style={[styles.sheet, desktop && desktopDialog, { maxHeight: '85%' }]}>
            <View style={styles.sheetHead}>
              <View>
                <Text style={styles.sheetTitle}>કાનૂની દસ્તાવેજ / Legal Docs</Text>
                <Text style={styles.sheetSub}>
                  {docTarget?.buyerName} • Unit {docTarget?.unitRef || '—'}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setDocTarget(null)}>
                <Ionicons name="close" size={24} color={c.subtext} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 12, marginTop: 14 }}>
              <Text style={{ fontSize: 12, color: c.subtext, fontStyle: 'italic' }}>
                દસ્તાવેજમાં આપમેળે યુનિટ અને ગ્રાહક ડેટા ભરાશે. નીચેની વિગતો જરૂરિયાત મુજબ સંપાદિત કરી શકાય છે:
              </Text>

              <Field label="Mobile number" hint={mobileError(docPhone)}>
                <TextInput value={docPhone} onChangeText={setDocPhone} keyboardType="phone-pad" placeholder="+91" />
              </Field>
              <Field label="PAN No. (પાન નંબર)" hint={panError(docPan)}>
                <TextInput
                  value={docPan}
                  onChangeText={text => setDocPan(text.toUpperCase())}
                  placeholder="e.g. ABCDE1234F"
                  autoCapitalize="characters"
                />
              </Field>

              <View style={styles.formRow}>
                <View style={{ flex: 1 }}>
                  <Field label="Age / ઉંમર (વર્ષ)">
                    <TextInput value={docAge} onChangeText={setDocAge} placeholder="૪૦" />
                  </Field>
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="Occupation / ધંધો">
                    <OccupationInput value={docOccupation} onChange={setDocOccupation} />
                  </Field>
                </View>
              </View>

              <Field label="Residential Address / રહેવાસી">
                <TextInput
                  value={docAddress}
                  onChangeText={setDocAddress}
                  placeholder="અમદાવાદ, ગુજરાત"
                />
              </Field>

              <View style={{ gap: 10, marginTop: 10, marginBottom: 10 }}>
                <Button
                  title="૧. બાનાખતનો કરાર (27 Pages PDF)"
                  variant="primary"
                  icon="reader-outline"
                  onPress={() => genDoc('agreement')}
                  disabled={!!mobileError(docPhone) || !!panError(docPan)} loading={docBusy}
                />
                <Button
                  title="૨. વેચાણ દસ્તાવેજ (17 Pages PDF)"
                  variant="success"
                  icon="ribbon-outline"
                  onPress={() => genDoc('deed')}
                  disabled={!!mobileError(docPhone) || !!panError(docPan)} loading={docBusy}
                />
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Import flats/shops modal */}
      <Modal visible={showImport} transparent animationType="slide" onRequestClose={() => setShowImport(false)}>
        <View style={[styles.overlay, desktop && desktopOverlay]}>
          <View style={[styles.sheet, desktop && desktopDialog]}>
            <View style={styles.sheetHead}>
              <Text style={styles.sheetTitle}>Import flats / shops</Text>
              <TouchableOpacity onPress={() => setShowImport(false)}>
                <Ionicons name="close" size={24} color={c.subtext} />
              </TouchableOpacity>
            </View>
            <Text style={styles.sheetSub}>Select an .xlsx file with columns: Buyer Name, Phone, Unit Ref, Amount, Token, Status</Text>
            <View style={{ gap: 12, marginTop: 10 }}>
              <Button title="Pick .xlsx file" onPress={pickAndImportXlsx} loading={importing} icon="document-text-outline" />
              {importProgress ? (
                <View style={{ gap: 4 }}>
                  <Text style={styles.importStatus}>{importProgress}</Text>
                  {importCreated > 0 ? <Text style={styles.importStatus}>Imported: {importCreated} rows</Text> : null}
                  {importErrors.length > 0 ? <Text style={styles.importError}>Errors: {importErrors.length}</Text> : null}
                </View>
              ) : null}
            </View>
          </View>
        </View>
      </Modal>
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
  tabs: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingTop: 6, paddingBottom: 4 },
  tab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: theme.radius.md,
    backgroundColor: isDark ? 'rgba(30, 41, 59, 0.70)' : 'rgba(255, 255, 255, 0.60)',
    borderWidth: 1,
    borderColor: c.cardBorder,
    alignItems: 'center',
  },
  tabActive: { backgroundColor: c.accent, borderColor: c.accent },
  tabText: { fontSize: 13, fontWeight: '700', color: c.subtext },
  tabTextActive: { color: '#fff' },
  formTitle: { fontSize: 16, fontWeight: '800', color: c.text },
  formRow: { flexDirection: 'row', gap: 12 },
  bTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  buyer: { fontSize: 16, fontWeight: '800', color: c.text },
  bMeta: { fontSize: 12, color: c.subtext, marginTop: 3 },
  amtRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 14 },
  amtLabel: { fontSize: 11, color: c.muted, fontWeight: '600' },
  amtValue: { fontSize: 16, fontWeight: '800', color: c.text, marginTop: 2 },
  pctRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  pctText: { fontSize: 11, color: c.subtext, fontWeight: '600' },
  actions: { flexDirection: 'row', gap: 8, marginTop: 14, alignItems: 'center' },
  trash: {
    width: 38,
    height: 38,
    borderRadius: theme.radius.sm,
    backgroundColor: c.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  custToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 4,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: isDark ? 'rgba(30, 41, 59, 0.85)' : 'rgba(255, 255, 255, 0.85)',
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: c.cardBorder,
    paddingHorizontal: 12,
  },
  addCustBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.accent,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: theme.radius.md,
    ...theme.shadow.soft,
  },
  addCustBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  custHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  custAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: isDark ? 'rgba(56, 189, 248, 0.20)' : '#EAF4FF',
    borderWidth: 1,
    borderColor: isDark ? 'rgba(56, 189, 248, 0.35)' : '#BAE6FD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  custAvatarText: {
    fontSize: 15,
    fontWeight: '900',
    color: c.accent,
  },
  custName: {
    fontSize: 16,
    fontWeight: '800',
    color: c.text,
  },
  custPhone: {
    fontSize: 12,
    color: c.subtext,
    marginTop: 2,
    fontWeight: '600',
  },
  custDetailGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: isDark ? 'rgba(148, 163, 184, 0.10)' : '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  detailText: {
    fontSize: 11.5,
    color: c.text,
  },
  custNotes: {
    fontSize: 11.5,
    color: c.subtext,
    fontStyle: 'italic',
    marginTop: 2,
  },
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
  modeRow: { flexDirection: 'row', gap: 8 },
  modeChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: theme.radius.md,
    backgroundColor: isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(15, 42, 89, 0.05)',
    alignItems: 'center',
  },
  modeChipActive: { backgroundColor: c.accent },
  modeText: { fontSize: 12, fontWeight: '700', color: c.subtext },
  modeTextActive: { color: '#fff' },
  importStatus: { fontSize: 13, color: c.text, fontWeight: '600' },
  importError: { fontSize: 13, color: c.danger, fontWeight: '600' },
  paymentSectionToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 7,
    paddingHorizontal: 10,
    marginTop: 8,
    borderRadius: 8,
    backgroundColor: isDark ? 'rgba(56, 189, 248, 0.08)' : '#F0F9FF',
    borderWidth: 1,
    borderColor: isDark ? 'rgba(56, 189, 248, 0.20)' : '#E0F2FE',
  },
  paymentSectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: c.accent,
  },
  paymentListContainer: {
    gap: 8,
    marginTop: 6,
    paddingTop: 2,
  },
  noPaymentsText: {
    fontSize: 12,
    color: c.subtext,
    fontStyle: 'italic',
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  paymentRecordCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: 8,
    backgroundColor: isDark ? 'rgba(15, 23, 42, 0.6)' : '#F8FAFC',
    borderWidth: 1,
    borderColor: isDark ? 'rgba(148, 163, 184, 0.15)' : '#E2E8F0',
  },
  payRecordAmt: {
    fontSize: 14,
    fontWeight: '800',
    color: c.success,
  },
  payRecordDate: {
    fontSize: 11,
    color: c.subtext,
    fontWeight: '600',
  },
  payRecordBank: {
    fontSize: 11,
    color: c.text,
    fontWeight: '600',
    marginTop: 2,
  },
  payRecordRef: {
    fontSize: 10.5,
    color: c.subtext,
    marginTop: 1,
  },
  payRecordReceiptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
    backgroundColor: isDark ? 'rgba(128, 0, 32, 0.25)' : '#FFF1F2',
    borderWidth: 1,
    borderColor: isDark ? 'rgba(128, 0, 32, 0.5)' : '#FECDD3',
  },
  payRecordReceiptText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#800020',
  },
}));