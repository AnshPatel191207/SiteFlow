import { isBookingContact } from '../utils/bookingContact';
import { useLocalSearchParams } from 'expo-router';
import { AccessGuard } from '../components/AccessGuard';
import { OccupationInput } from '../components/OccupationInput';
import { AgeDropdownInput } from '../components/AgeDropdownInput';
import { ReligionDropdownInput } from '../components/ReligionDropdownInput';
import { BankDropdownInput } from '../components/BankDropdownInput';
import { BrokerDropdownInput } from '../components/BrokerDropdownInput';
import { UnitDropdownInput } from '../components/UnitDropdownInput';
import { File as ExpoFile } from 'expo-file-system';
import { showAlert } from '../utils/alerts';
import { useDesktopLayout, desktopDialog, desktopOverlay } from '../utils/layout';
import { mobileError, panError } from '../utils/phone';
import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList, Linking,
  Platform,
  Modal,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { theme, createThemedStyles } from '../constants/theme';
import { api } from '../services/api';
import { useSites } from '../context/store';
import { Booking, Customer, FlatShopInventory, Payment, PaymentMode, ProofDoc, JointBuyer } from '../types';
import { fmtMoney, todayDDMMYYYY, toDDMMYYYY } from '../utils/format';
import { Broker } from '../utils/partners';
import { Badge, Button, Card, Empty, Field, ProgressBar, ScreenGradient, Skeleton, TextInput } from '../components/ui';
import { NoActiveSite, ScreenHeader, SiteBar } from '../components/common';
import { receiptNumber, previewAgreementPdf, previewDeedPdf, previewReceiptPdf, previewPaymentReceiptPdf, printProofDocument } from '../services/pdf';
import * as FileSystem from 'expo-file-system/legacy';
import { BookingRow, parseBookingsXlsx } from '../services/xlsx';
import InventoryView from '../components/InventoryView';

const c = theme.colors;

const PAYMENT_PLANS: { key: string; label: string; desc: string }[] = [
  { key: 'general', label: 'General (Manual)', desc: 'No fixed schedule — update payments manually anytime' },
  { key: 'down_payment', label: 'Down Payment (100% in 1 Month)', desc: '100% payment within 1 month' },
  { key: 'semi_down_payment', label: 'Semi Down Payment (50% + 50%)', desc: '50% within 1 month, remaining 50% in 11 months' },
  { key: 'installments_6', label: '6 Monthly Installments (6 Months)', desc: '6 equal monthly installments over 6 months' },
  { key: 'installments_12', label: '12 Monthly Installments (12 Months)', desc: '12 equal monthly installments over 12 months' },
  { key: 'installments_24', label: '24 Monthly Installments (24 Months)', desc: '24 equal monthly installments over 24 months' },
  { key: 'installments_36', label: '36 Monthly Installments (36 Months)', desc: '36 equal monthly installments over 36 months' },
  { key: 'construction_linked', label: 'Construction Linked Plan (CLP)', desc: 'Milestone-based payments as construction progresses' },
];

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
  return (
    <AccessGuard screen="Sales" screenLabel="Sales & Inventory">
      <SalesScreenContent />
    </AccessGuard>
  );
}

function SalesScreenContent(): React.ReactElement {
  const desktop = useDesktopLayout();
  const { activeSite, activeSiteId } = useSites();
  const [tab, setTab] = useState<'inventory' | 'bookings' | 'customers'>('inventory');
  const params = useLocalSearchParams<{ section?: string; request?: string }>();
  useEffect(() => {
    if (params?.section === 'inventory' || params?.section === 'bookings' || params?.section === 'customers') {
      setTab(params.section);
    }
  }, [params?.section, params?.request]);
  const [contactBooking, setContactBooking] = useState<Booking | null>(null);
  const [source, setSource] = useState(''), [sourceDetail, setSourceDetail] = useState(''), [interest, setInterest] = useState('');
  const [budget, setBudget] = useState(''), [inquiryStage, setInquiryStage] = useState('New');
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
  const [convertingLeadId, setConvertingLeadId] = useState<string | null>(null);
  const [bName, setBName] = useState('');
  const [bPhone, setBPhone] = useState('');
  const [bEmail, setBEmail] = useState('');
  const [bPan, setBPan] = useState('');
  const [bAddress, setBAddress] = useState('');
  const [bShowJointBuyers, setBShowJointBuyers] = useState(false);
  const [bBuyer2Name, setBBuyer2Name] = useState('');
  const [bBuyer3Name, setBBuyer3Name] = useState('');
  const [bUnit, setBUnit] = useState('');
  const [bAmount, setBAmount] = useState('');
  const [bToken, setBToken] = useState('');
  const [bPaymentPlan, setBPaymentPlan] = useState('general');
  const [bPlanExpanded, setBPlanExpanded] = useState(false);
  const [bDate, setBDate] = useState(todayDDMMYYYY());
  const [bPayDate, setBPayDate] = useState(todayDDMMYYYY());
  const [bPayBank, setBPayBank] = useState('');
  const [bPayRef, setBPayRef] = useState('');
  const [bPayNote, setBPayNote] = useState('Booking token');
  const [bBrokerId, setBBrokerId] = useState('');
  const [bBrokerName, setBBrokerName] = useState('');
  const [bNotes, setBNotes] = useState('');
  const [formBusy, setFormBusy] = useState(false);

  const resetBookingForm = () => {
    setConvertingLeadId(null);
    setBName('');
    setBPhone('');
    setBEmail('');
    setBPan('');
    setBAddress('');
    setBShowJointBuyers(false);
    setBBuyer2Name('');
    setBBuyer3Name('');
    setBUnit('');
    setBAmount('');
    setBToken('');
    setBPaymentPlan('general');
    setBPlanExpanded(false);
    setBDate(todayDDMMYYYY());
    setBPayDate(todayDDMMYYYY());
    setBPayBank('');
    setBPayRef('');
    setBPayNote('Booking token');
    setBBrokerId('');
    setBBrokerName('');
    setBNotes('');
  };

  const handleBookUnitFromInventory = (unit: FlatShopInventory) => {
    resetBookingForm();
    setBUnit(unit.unitNo);
    setBAmount(String(unit.saleDeedAmount || ''));
    setBToken(String(Math.round((unit.saleDeedAmount || 0) * 0.1)));
    setShowBookingForm(true);
    setTab('bookings');
  };

  const convertLeadToBooking = (lead: Customer) => {
    resetBookingForm();
    setConvertingLeadId(lead.id);
    setBName(lead.name || '');
    setBPhone(lead.phone || '');
    setBEmail(lead.email || '');
    setBPan(lead.pan || '');
    setBAddress(lead.address || '');
    setBUnit(lead.unitRef || '');
    setBBrokerId(lead.brokerId || '');
    setBBrokerName(lead.brokerName || '');
    setBNotes(lead.notes || '');
    if (lead.budget && lead.budget > 0) {
      setBAmount(String(lead.budget));
    }
    if (lead.jointBuyers && lead.jointBuyers.length > 0) {
      setBShowJointBuyers(true);
      setBBuyer2Name(lead.jointBuyers[0]?.name || '');
      setBBuyer3Name(lead.jointBuyers[1]?.name || '');
    }
    setShowBookingForm(true);
    setTab('bookings');
  };

  // Payment modal
  const [payTarget, setPayTarget] = useState<Booking | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMode, setPayMode] = useState<PaymentMode>('bank');
  const [payBank, setPayBank] = useState('');
  const [payBranch, setPayBranch] = useState('');
  const [payRef, setPayRef] = useState('');
  const [payDate, setPayDate] = useState(todayDDMMYYYY());
  const [payChequeDate, setPayChequeDate] = useState(todayDDMMYYYY());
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
  const [recBank, setRecBank] = useState('');
  const [recBranch, setRecBranch] = useState('');
  const [recRef, setRecRef] = useState('');
  const [recDate, setRecDate] = useState(todayDDMMYYYY());
  const [recChequeDate, setRecChequeDate] = useState(todayDDMMYYYY());
  const [recBusy, setRecBusy] = useState(false);

  // Customer Management & Brokers
  const [brokers, setBrokers] = useState<Broker[]>([]);
  const [selectedBrokerFilter, setSelectedBrokerFilter] = useState<string>('All');
  const [custSearch, setCustSearch] = useState('');
  const [showCustModal, setShowCustModal] = useState(false);
  const [editingCustId, setEditingCustId] = useState<string | null>(null);
  const [cName, setCName] = useState('');
  const [cNameGujarati, setCNameGujarati] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cEmail, setCEmail] = useState('');
  const [cPan, setCPan] = useState('');
  const [cAge, setCAge] = useState('');
  const [cOccupation, setCOccupation] = useState('');
  const [cReligion, setCReligion] = useState('હિન્દુ');
  const [cAddress, setCAddress] = useState('');
  const [cUnit, setCUnit] = useState('');
  const [cNotes, setCNotes] = useState('');
  const [cBrokerId, setCBrokerId] = useState('');
  const [cBrokerName, setCBrokerName] = useState('');
  const [custBusy, setCustBusy] = useState(false);

  // Gujarati Legal Docs modal
  const [docTarget, setDocTarget] = useState<Booking | null>(null);
  const [docBusy, setDocBusy] = useState(false);

  // Joint Buyer 2 state (used in Edit Buyer modal)
  const [hasBuyer2, setHasBuyer2] = useState(false);
  const [b2NameGujarati, setB2NameGujarati] = useState('');
  const [b2NameEnglish, setB2NameEnglish] = useState('');
  const [b2Pan, setB2Pan] = useState('');
  const [b2Age, setB2Age] = useState('પુખ્ત');
  const [b2Occupation, setB2Occupation] = useState('');
  const [b2Religion, setB2Religion] = useState('હિન્દુ');
  const [b2Address, setB2Address] = useState('');

  // Joint Buyer 3 state (used in Edit Buyer modal)
  const [hasBuyer3, setHasBuyer3] = useState(false);
  const [b3NameGujarati, setB3NameGujarati] = useState('');
  const [b3NameEnglish, setB3NameEnglish] = useState('');
  const [b3Pan, setB3Pan] = useState('');
  const [b3Age, setB3Age] = useState('પુખ્ત');
  const [b3Occupation, setB3Occupation] = useState('');
  const [b3Religion, setB3Religion] = useState('હિન્દુ');
  const [b3Address, setB3Address] = useState('');

  const [cNameEnglish, setCNameEnglish] = useState('');
  const [cAgreementNo, setCAgreementNo] = useState('');
  const [cAgreementDate, setCAgreementDate] = useState('');

  const [inventory, setInventory] = useState<FlatShopInventory[]>([]);

  const openDocModal = (b: Booking) => {
    setDocTarget(b);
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
        const [{ bookings: b }, { customers: cList }, { payments: pList }, bList, invList] = await Promise.all([
          api.getBookings(activeSiteId),
          api.getCustomers(activeSiteId),
          api.getSitePayments(activeSiteId),
          api.brokers(activeSiteId).catch(() => ({ brokers: [] })),
          api.getInventory(activeSiteId).catch(() => ({ inventory: [] })),
        ]);
        setBookings(b);
        setCustomers(cList);
        setPayments(pList.filter(payment => !payment.receiptDeleted));
        setBrokers(bList.brokers || []);
        setInventory(invList?.inventory || []);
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
        const jointBuyers: JointBuyer[] = [];
        if (bBuyer2Name.trim()) {
          jointBuyers.push({ name: bBuyer2Name.trim(), nameEnglish: bBuyer2Name.trim().toUpperCase() });
        }
        if (bBuyer3Name.trim()) {
          jointBuyers.push({ name: bBuyer3Name.trim(), nameEnglish: bBuyer3Name.trim().toUpperCase() });
        }
        const dealVal = Number(bAmount) || 0;
        const tokenVal = Number(bToken) || 0;
        if (dealVal > 0 && tokenVal > dealVal) {
          showAlert(
            'Amount exceeds Sale Deed value',
            `Token / Advance (${fmtMoney(tokenVal)}) cannot exceed Total Deal / Sale Deed value (${fmtMoney(dealVal)}).`,
          );
          setFormBusy(false);
          return;
        }
        const hasExtraContact = Boolean(
          convertingLeadId ||
          bEmail.trim() ||
          bPan.trim() ||
          bAddress.trim() ||
          bBrokerId ||
          bBrokerName ||
          bNotes.trim() ||
          jointBuyers.length > 0,
        );
        const { booking: created, payment: createdPayment, customer: updatedCustomer } = await api.createBooking(activeSiteId, {
          buyerName: bName.trim(),
          buyerPhone: bPhone.trim(),
          unitRef: bUnit.trim(),
          amount: dealVal,
          tokenAmount: tokenVal,
          paymentPlan: bPaymentPlan,
          status: 'booked',
          jointBuyers: jointBuyers.length > 0 ? jointBuyers : undefined,
          skipTokenRecord: true,
          ...(tokenVal > 0
            ? {
                tokenPayment: {
                  date: bPayDate.trim() ? toDDMMYYYY(bPayDate.trim()) : todayDDMMYYYY(),
                  bankName: bPayBank.trim() || undefined,
                  refNo: bPayRef.trim() || undefined,
                  note: bPayNote.trim() || 'Booking token',
                },
              }
            : {}),
          ...(hasExtraContact
            ? {
                contact: {
                  email: bEmail.trim(),
                  pan: bPan.trim().toUpperCase(),
                  address: bAddress.trim(),
                  brokerId: bBrokerId,
                  brokerName: bBrokerName,
                  notes: bNotes.trim(),
                  ...(convertingLeadId ? { convertingLeadId } : {}),
                },
              }
            : {}),
        });

        if (created) {
          setBookings((prev) => [created, ...prev]);
          if (created.unitRef) {
            const unitKey = created.unitRef.trim().toLowerCase();
            setInventory((prev) =>
              prev.map((u) => (u.unitNo.toLowerCase() === unitKey ? { ...u, status: 'booked' } : u)),
            );
          }
        }
        if (createdPayment) {
          setPayments((prev) => [createdPayment, ...prev]);
        }
        if (updatedCustomer) {
          setCustomers((prev) => {
            const exists = prev.some((c) => c.id === updatedCustomer.id);
            return exists
              ? prev.map((c) => (c.id === updatedCustomer.id ? updatedCustomer : c))
              : [updatedCustomer, ...prev];
          });
        }

        resetBookingForm();
        setShowBookingForm(false);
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
      const matchedUnit = inventory.find(
        (u) => u.unitNo.toLowerCase() === (payTarget.unitRef || '').trim().toLowerCase(),
      );
      const totalSaleDeedValue =
        matchedUnit?.saleDeedAmount && matchedUnit.saleDeedAmount > 0
          ? matchedUnit.saleDeedAmount
          : payTarget.amount || 0;
      const alreadyCollected = payTarget.collected || 0;
      if (totalSaleDeedValue > 0 && alreadyCollected + amt > totalSaleDeedValue) {
        const remaining = Math.max(0, totalSaleDeedValue - alreadyCollected);
        showAlert(
          'Amount exceeds Sale Deed value',
          `Payment of ${fmtMoney(amt)} exceeds the remaining balance of ${fmtMoney(remaining)} (Total Sale Deed value: ${fmtMoney(totalSaleDeedValue)}).`,
        );
        return;
      }
      setPayBusy(true);
      try {
        const res = await api.addPayment(payTarget.id, {
          amount: amt,
          mode: payMode || 'bank',
          note: payNote.trim(),
          date: payDate ? toDDMMYYYY(payDate) : todayDDMMYYYY(),
          chequeDate: payChequeDate ? toDDMMYYYY(payChequeDate) : undefined,
          bankName: payBank.trim() || undefined,
          bankBranch: payBranch.trim() || undefined,
          refNo: payRef.trim() || undefined,
        } as any);
        const currentTarget = payTarget;
        setPayTarget(null);
        setPayAmount('');
        setPayNote('');
        setPayBank('');
        setPayBranch('');
        setPayRef('');
        setPayDate(todayDDMMYYYY());
        setPayChequeDate(todayDDMMYYYY());

        if (res?.payment) {
          setPayments((prev) => [res.payment, ...prev]);
          setBookings((prev) =>
            prev.map((bk) =>
              bk.id === currentTarget.id ? { ...bk, collected: (bk.collected || 0) + res.payment.amount } : bk,
            ),
          );
        }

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
            if (reverse) {
              setPayments((prev) => prev.map((item) => (item.id === p.id ? { ...item, reversed: true } : item)));
              if (!p.reversed) {
                setBookings((prev) =>
                  prev.map((bk) =>
                    bk.id === p.bookingId ? { ...bk, collected: Math.max(0, (bk.collected || 0) - p.amount) } : bk,
                  ),
                );
              }
            } else {
              setPayments((prev) => prev.filter((item) => item.id !== p.id));
            }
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
              setBookings((prev) => prev.filter((item) => item.id !== b.id));
              setPayments((prev) => prev.filter((p) => p.bookingId !== b.id));
              if (b.unitRef) {
                const unitKey = b.unitRef.trim().toLowerCase();
                setInventory((prev) =>
                  prev.map((u) => (u.unitNo.toLowerCase() === unitKey ? { ...u, status: 'available' } : u)),
                );
              }
            } catch (e) {
              showAlert('Error', e instanceof Error ? e.message : 'Could not delete');
            }
          },
        },
      ]);
    };

    // Customer CRUD Operations
    const openNewCustomerModal = () => {
      setContactBooking(null);
      setSource(''); setSourceDetail(''); setInterest(''); setBudget(''); setInquiryStage('New');
      setEditingCustId(null);
      setCName('');
      setCNameGujarati('');
      setCNameEnglish('');
      setCPhone('');
      setCEmail('');
      setCPan('');
      setCAge('');
      setCOccupation('');
      setCReligion('હિન્દુ');
      setCAddress('');
      setCUnit('');
      setCNotes('');
      setCBrokerId('');
      setCBrokerName('');
      setCAgreementNo('');
      setCAgreementDate('');
      setHasBuyer2(false);
      setB2NameGujarati('');
      setB2NameEnglish('');
      setB2Pan('');
      setB2Age('પુખ્ત');
      setB2Occupation('');
      setB2Religion('હિન્દુ');
      setB2Address('');
      setHasBuyer3(false);
      setB3NameGujarati('');
      setB3NameEnglish('');
      setB3Pan('');
      setB3Age('પુખ્ત');
      setB3Occupation('');
      setB3Religion('હિન્દુ');
      setB3Address('');
      setShowCustModal(true);
    };

    const openEditCustomerModal = (c: Customer, booking?: Booking) => {
      const b = booking || (contactBooking && isBookingContact(c, contactBooking) ? contactBooking : bookings.find(bk => isBookingContact(c, bk)));
      setContactBooking(b || null);
      setSource(c.inquirySource || ''); setSourceDetail(c.sourceDetail || ''); setInterest(c.interest || '');
      setBudget(c.budget ? String(c.budget) : ''); setInquiryStage(c.inquiryStage || 'New');
      setEditingCustId(c.id);
      setCName(c.name || b?.buyerName || '');
      setCNameGujarati(c.nameGujarati || '');
      setCNameEnglish(c.nameEnglish || b?.buyerNameEnglish || '');
      setCPhone(c.phone || b?.buyerPhone || '');
      setCEmail(c.email || '');
      setCPan(c.pan || '');
      setCAge(c.age || 'પુખ્ત');
      setCOccupation(c.occupation || '');
      setCReligion(c.religion || 'હિન્દુ');
      setCAddress(c.address || '');
      setCUnit(b?.unitRef || c.unitRef || '');
      setCNotes(c.notes || '');
      setCBrokerId(c.brokerId || '');
      setCBrokerName(c.brokerName || '');
      setCAgreementNo(c.agreementNo || b?.agreementNo || '');
      setCAgreementDate(c.agreementDate ? toDDMMYYYY(c.agreementDate) : (b?.agreementDate ? toDDMMYYYY(b.agreementDate) : ''));

      const jb1 = (b?.jointBuyers && b.jointBuyers[0]) || (c.jointBuyers && c.jointBuyers[0]);
      if (jb1) {
        setHasBuyer2(true);
        setB2NameGujarati(jb1.name || '');
        setB2NameEnglish(jb1.nameEnglish || '');
        setB2Pan(jb1.pan || '');
        setB2Age(jb1.age || 'પુખ્ત');
        setB2Occupation(jb1.occupation || '');
        setB2Religion(jb1.religion || 'હિન્દુ');
        setB2Address(jb1.address || '');
      } else {
        setHasBuyer2(false);
        setB2NameGujarati('');
        setB2NameEnglish('');
        setB2Pan('');
        setB2Age('પુખ્ત');
        setB2Occupation('');
        setB2Religion('હિન્દુ');
        setB2Address('');
      }

      const jb2 = (b?.jointBuyers && b.jointBuyers[1]) || (c.jointBuyers && c.jointBuyers[1]);
      if (jb2) {
        setHasBuyer3(true);
        setB3NameGujarati(jb2.name || '');
        setB3NameEnglish(jb2.nameEnglish || '');
        setB3Pan(jb2.pan || '');
        setB3Age(jb2.age || 'પુખ્ત');
        setB3Occupation(jb2.occupation || '');
        setB3Religion(jb2.religion || 'હિન્દુ');
        setB3Address(jb2.address || '');
      } else {
        setHasBuyer3(false);
        setB3NameGujarati('');
        setB3NameEnglish('');
        setB3Pan('');
        setB3Age('પુખ્ત');
        setB3Occupation('');
        setB3Religion('હિન્દુ');
        setB3Address('');
      }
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
        const jointBuyersList: JointBuyer[] = [];
        if (hasBuyer2 && (b2NameGujarati.trim() || b2NameEnglish.trim())) {
          jointBuyersList.push({
            name: b2NameGujarati.trim() || b2NameEnglish.trim(),
            nameEnglish: b2NameEnglish.trim().toUpperCase(),
            pan: b2Pan.trim().toUpperCase(),
            age: b2Age.trim() || 'પુખ્ત',
            occupation: b2Occupation.trim(),
            religion: b2Religion.trim() || 'હિન્દુ',
            address: b2Address.trim() || cAddress.trim(),
          });
        }
        if (hasBuyer3 && (b3NameGujarati.trim() || b3NameEnglish.trim())) {
          jointBuyersList.push({
            name: b3NameGujarati.trim() || b3NameEnglish.trim(),
            nameEnglish: b3NameEnglish.trim().toUpperCase(),
            pan: b3Pan.trim().toUpperCase(),
            age: b3Age.trim() || 'પુખ્ત',
            occupation: b3Occupation.trim(),
            religion: b3Religion.trim() || 'હિન્દુ',
            address: b3Address.trim() || cAddress.trim(),
          });
        }
        const details = {
          name: cName.trim(),
          nameGujarati: cNameGujarati.trim(),
          nameEnglish: cNameEnglish.trim().toUpperCase(),
          phone: cPhone.trim(),
          email: cEmail.trim(),
          pan: cPan.trim().toUpperCase(),
          age: cAge.trim(),
          occupation: cOccupation.trim(),
          religion: cReligion.trim(),
          address: cAddress.trim(),
          notes: cNotes.trim(),
          unitRef: cUnit.trim(),
          brokerId: cBrokerId,
          brokerName: cBrokerName,
          jointBuyers: jointBuyersList,
          agreementNo: cAgreementNo.trim(),
          agreementDate: cAgreementDate.trim() ? toDDMMYYYY(cAgreementDate.trim()) : '',
          ...(contactBooking ? {} : { inquirySource: source, sourceDetail: sourceDetail.trim(), budget: Number(budget.replace(/,/g, '')), interest, inquiryStage }),
        };
        if (details.budget !== undefined && (!Number.isFinite(details.budget) || details.budget < 0)) throw new Error('Enter a valid expected budget.');
        if (contactBooking) {
          const res = await api.editBookingContact(contactBooking.id, details);
          if (res?.booking) {
            setBookings((prev) => prev.map((bk) => (bk.id === res.booking.id ? res.booking : bk)));
          }
          if (res?.customer) {
            setCustomers((prev) => {
              const exists = prev.some((c) => c.id === res.customer.id);
              return exists
                ? prev.map((c) => (c.id === res.customer.id ? res.customer : c))
                : [res.customer, ...prev];
            });
          }
        } else if (editingCustId) {
          const res = await api.updateCustomer(editingCustId, details);
          if (res?.customer) {
            setCustomers((prev) => prev.map((c) => (c.id === res.customer.id ? res.customer : c)));
          }
        } else {
          const res = await api.createCustomer(activeSiteId, { ...details, siteId: activeSiteId });
          if (res?.customer) {
            setCustomers((prev) => [res.customer, ...prev]);
          }
        }
        setShowCustModal(false);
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
              setCustomers((prev) => prev.filter((item) => item.id !== cust.id));
            } catch (e) {
              showAlert('Error', e instanceof Error ? e.message : 'Could not delete customer');
            }
          },
        },
      ]);
    };

    // Customer Proofs (PAN & Aadhaar) CRUD and Print
    const uploadCustomerProof = async (booking: Booking, type: 'pan' | 'aadhaar') => {
      try {
        const picked = await DocumentPicker.getDocumentAsync({
          type: ['image/*', 'application/pdf'],
          copyToCacheDirectory: true,
        });
        if (picked.canceled || !picked.assets || !picked.assets[0]) return;
        const file = picked.assets[0];
        let dataUrl = file.uri;
        if (Platform.OS === 'web' && (file as any).file) {
          const reader = new FileReader();
          dataUrl = await new Promise<string>((resolve) => {
            reader.onload = () => resolve(reader.result as string);
            reader.readAsDataURL((file as any).file);
          });
        } else {
          try {
            const base64 = await FileSystem.readAsStringAsync(file.uri, { encoding: FileSystem.EncodingType.Base64 });
            const mime = file.mimeType || (file.name.endsWith('.pdf') ? 'application/pdf' : 'image/jpeg');
            dataUrl = `data:${mime};base64,${base64}`;
          } catch {
            dataUrl = file.uri;
          }
        }
        const newProof: ProofDoc = {
          id: `proof-${Date.now()}`,
          type,
          name: file.name || (type === 'pan' ? 'PAN_Card' : 'Aadhaar_Card'),
          dataUrl,
          uploadedAt: new Date().toISOString(),
        };
        const existingProofs = (booking.proofs || []).filter((p) => p.type !== type);
        const updatedProofs = [...existingProofs, newProof];
        const updateData: Partial<Booking> = {
          proofs: updatedProofs,
          ...(type === 'pan' ? { panProof: dataUrl } : { aadhaarProof: dataUrl }),
        };
        await api.updateBooking(booking.id, updateData);
        await load();
        if (docTarget?.id === booking.id) {
          setDocTarget({ ...docTarget, ...updateData });
        }
        showAlert('Success', `${type === 'pan' ? 'PAN Card' : 'Aadhaar Card'} proof saved.`);
      } catch (err) {
        showAlert('Upload error', err instanceof Error ? err.message : 'Could not upload proof');
      }
    };

    const deleteCustomerProof = async (booking: Booking, type: 'pan' | 'aadhaar') => {
      showAlert('Delete proof', `Remove ${type === 'pan' ? 'PAN Card' : 'Aadhaar Card'} proof?`, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const updatedProofs = (booking.proofs || []).filter((p) => p.type !== type);
              const updateData: Partial<Booking> = {
                proofs: updatedProofs,
                ...(type === 'pan' ? { panProof: '' } : { aadhaarProof: '' }),
              };
              await api.updateBooking(booking.id, updateData);
              await load();
              if (docTarget?.id === booking.id) {
                setDocTarget({ ...docTarget, ...updateData });
              }
            } catch (err) {
              showAlert('Delete error', err instanceof Error ? err.message : 'Could not delete proof');
            }
          },
        },
      ]);
    };

    const printCustomerProof = async (booking: Booking, type: 'pan' | 'aadhaar') => {
      const proof =
        (booking.proofs || []).find((p) => p.type === type) ||
        (type === 'pan' && booking.panProof
          ? { dataUrl: booking.panProof, name: 'PAN Card' }
          : type === 'aadhaar' && booking.aadhaarProof
            ? { dataUrl: booking.aadhaarProof, name: 'Aadhaar Card' }
            : null);

      if (!proof || !proof.dataUrl) {
        showAlert('No proof document', `Please upload ${type === 'pan' ? 'PAN Card' : 'Aadhaar Card'} proof first.`);
        return;
      }

      try {
        await printProofDocument(
          `${type === 'pan' ? 'PAN Card Proof' : 'Aadhaar Card Proof'} - ${booking.buyerName}`,
          proof.dataUrl,
          `Customer: ${booking.buyerName} • Unit: ${booking.unitRef || '—'}`
        );
      } catch (err) {
        showAlert('Print error', err instanceof Error ? err.message : 'Could not open print preview');
      }
    };

    const previewReceipt = async () => {
      if (!receiptTarget) return;
      const amt = Number(recAmount) || 0;
      setRecBusy(true);
      try {
        let finalSerial = 1;
        if (recNo.trim()) {
          finalSerial = parseInt(recNo.trim(), 10) || 1;
        } else {
          const serialRes = await api.nextReceiptSerial(activeSiteId || receiptTarget.bookingId || 'project');
          finalSerial = serialRes.serial;
        }
        await previewReceiptPdf({
          date: toDDMMYYYY(recDate),
          receiptNo: receiptNumber(finalSerial),
          buyerName: receiptTarget.buyerName,
          amount: amt,
          paymentMode: recRef.replace(/^(?:ref|ref\s*no\.?|reference)\s*[:\-]?\s*/i, '').trim(),
          bankName: recBank.trim(),
          bankBranch: recBranch.trim() || '',
          txDate: toDDMMYYYY(recChequeDate || recDate),
          chequeDate: toDDMMYYYY(recChequeDate || recDate),
        });
        setReceiptTarget(null);
      } catch (e) {
        showAlert('Error', e instanceof Error ? e.message : 'Could not generate receipt');
      } finally {
        setRecBusy(false);
      }
    };

    const genDoc = async (kind: 'agreement' | 'deed', format: 'pdf' | 'word' = 'pdf') => {
      if (!docTarget || !activeSite) return;
      const contact = customers.find(customer => isBookingContact(customer, docTarget));
      const b = {
        ...docTarget,
        buyerName: contact?.nameGujarati || docTarget.buyerName,
        buyerPhone: docTarget.buyerPhone || contact?.phone || '',
      };
      setDocBusy(true);
      try {
        const jointBuyers: JointBuyer[] = (docTarget.jointBuyers && docTarget.jointBuyers.length > 0)
          ? docTarget.jointBuyers
          : (contact?.jointBuyers || []);

        const overrides = {
          buyerName: contact?.nameGujarati || b.buyerName,
          buyerNameEnglish: (b.buyerNameEnglish || contact?.nameEnglish || '').toUpperCase(),
          buyerPan: contact?.pan || (b as any).buyerPan || undefined,
          buyerAge: contact?.age || (b as any).buyerAge || 'પુખ્ત',
          buyerOccupation: contact?.occupation || undefined,
          buyerReligion: contact?.religion || (b as any).buyerReligion || 'હિન્દુ',
          buyerAddress: contact?.address || (b as any).buyerAddress || undefined,
          jointBuyers,
          agreementNo: b.agreementNo || contact?.agreementNo || undefined,
          agreementDate: b.agreementDate || contact?.agreementDate || undefined,
        };

        if (kind === 'agreement') {
          await previewAgreementPdf(b, activeSite, undefined, undefined, overrides, format);
        } else {
          await previewDeedPdf(b, activeSite, undefined, undefined, overrides, format);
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
      if (selectedBrokerFilter && selectedBrokerFilter !== 'All') {
        if (selectedBrokerFilter === '__direct__') {
          if (cust.brokerId || cust.brokerName || (cust.inquirySource && cust.inquirySource.toLowerCase() === 'broker')) return false;
        } else {
          const matchesId = cust.brokerId === selectedBrokerFilter;
          const matchesName = cust.brokerName?.toLowerCase() === selectedBrokerFilter.toLowerCase() ||
            cust.sourceDetail?.toLowerCase() === selectedBrokerFilter.toLowerCase();
          if (!matchesId && !matchesName) return false;
        }
      }
      if (!custSearch.trim()) return true;
      const q = custSearch.toLowerCase();
      return [
        cust.name,
        cust.nameGujarati,
        cust.nameEnglish,
        cust.phone,
        cust.pan,
        cust.unitRef,
        cust.address,
        cust.email,
        cust.inquirySource,
        cust.sourceDetail,
        cust.interest,
        cust.inquiryStage,
        cust.brokerName,
      ].some(value => value?.toLowerCase().includes(q.trim()));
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
                            onPress={() => {
                              if (showBookingForm) {
                                resetBookingForm();
                                setShowBookingForm(false);
                              } else {
                                resetBookingForm();
                                setShowBookingForm(true);
                              }
                            }}>
                            <Ionicons name={showBookingForm ? 'close' : 'add'} size={16} color="#fff" style={{ marginRight: 6 }} />
                            <Text style={styles.addCustBtnText}>{showBookingForm ? 'Cancel' : 'Add'}</Text>
                          </TouchableOpacity>
                        </View>
                        {showBookingForm ? (
                          <Card style={{ gap: 12, marginBottom: 4 }}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                              <Text style={styles.formTitle}>
                                {convertingLeadId ? 'Convert Lead to Booking' : 'New Booking'}
                              </Text>
                              {convertingLeadId ? <Badge label="From Lead" tone="accent" /> : null}
                            </View>

                            <Field label="1st Buyer Name *">
                              <TextInput value={bName} onChangeText={setBName} placeholder="Full name" />
                            </Field>

                            <View style={styles.formRow}>
                              <View style={{ flex: 1 }}>
                                <Field label="Phone Number *" hint={mobileError(bPhone)}>
                                  <TextInput
                                    value={bPhone}
                                    onChangeText={setBPhone}
                                    placeholder="98xxxxxxxx"
                                    keyboardType="phone-pad"
                                  />
                                </Field>
                              </View>
                              <View style={{ flex: 1 }}>
                                <Field label="Email">
                                  <TextInput
                                    value={bEmail}
                                    onChangeText={setBEmail}
                                    placeholder="name@email.com"
                                    keyboardType="email-address"
                                    autoCapitalize="none"
                                  />
                                </Field>
                              </View>
                            </View>

                            <View style={styles.formRow}>
                              <View style={{ flex: 1 }}>
                                <Field label="PAN Card No." hint={panError(bPan)}>
                                  <TextInput
                                    value={bPan}
                                    onChangeText={(t) => setBPan(t.toUpperCase())}
                                    placeholder="ABCDE1234F"
                                    autoCapitalize="characters"
                                  />
                                </Field>
                              </View>
                              <View style={{ flex: 1 }}>
                                <Field label="Booking Date">
                                  <TextInput
                                    value={bDate}
                                    onChangeText={setBDate}
                                    placeholder="DD-MM-YYYY"
                                  />
                                </Field>
                              </View>
                            </View>

                            <Field label="Residential Address">
                              <TextInput
                                value={bAddress}
                                onChangeText={setBAddress}
                                placeholder="Full residential address"
                              />
                            </Field>

                            <TouchableOpacity
                              style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                paddingVertical: 8,
                                paddingHorizontal: 10,
                                borderRadius: 8,
                                backgroundColor: bShowJointBuyers ? c.accentSoft : c.hairline,
                                gap: 8,
                              }}
                              onPress={() => setBShowJointBuyers(!bShowJointBuyers)}
                            >
                              <Ionicons
                                name={bShowJointBuyers ? 'checkbox-outline' : 'square-outline'}
                                size={18}
                                color={bShowJointBuyers ? c.accent : c.subtext}
                              />
                              <Text style={{ fontWeight: '700', color: c.text, fontSize: 12 }}>
                                + Add Joint Buyers (2nd / 3rd Name)
                              </Text>
                            </TouchableOpacity>

                            {bShowJointBuyers && (
                              <View style={styles.formRow}>
                                <View style={{ flex: 1 }}>
                                  <Field label="2nd Buyer Name">
                                    <TextInput
                                      value={bBuyer2Name}
                                      onChangeText={setBBuyer2Name}
                                      placeholder="Optional 2nd buyer"
                                    />
                                  </Field>
                                </View>
                                <View style={{ flex: 1 }}>
                                  <Field label="3rd Buyer Name">
                                    <TextInput
                                      value={bBuyer3Name}
                                      onChangeText={setBBuyer3Name}
                                      placeholder="Optional 3rd buyer"
                                    />
                                  </Field>
                                </View>
                              </View>
                            )}

                            <Field label="Unit Selection / Ref">
                              <UnitDropdownInput
                                units={inventory}
                                value={bUnit}
                                onChangeText={setBUnit}
                                onSelectUnit={(unit) => {
                                  setBUnit(unit.unitNo);
                                  if (unit.saleDeedAmount > 0) {
                                    setBAmount(String(unit.saleDeedAmount));
                                    if (!bToken) {
                                      setBToken(String(Math.round(unit.saleDeedAmount * 0.1)));
                                    }
                                  }
                                }}
                              />
                            </Field>

                            <View style={styles.formRow}>
                              <View style={{ flex: 1 }}>
                                <Field label="Total Deal Amount (₹)">
                                  <TextInput value={bAmount} onChangeText={setBAmount} placeholder="0" keyboardType="numeric" />
                                </Field>
                              </View>
                              <View style={{ flex: 1 }}>
                                <Field label="Token / Advance (₹)">
                                  <TextInput value={bToken} onChangeText={setBToken} placeholder="0" keyboardType="numeric" />
                                </Field>
                              </View>
                            </View>

                            <Field label="Payment Method / Installment Plan">
                              <View>
                                <TouchableOpacity
                                  accessibilityRole="button"
                                  onPress={() => setBPlanExpanded(!bPlanExpanded)}
                                  style={{
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    paddingHorizontal: 12,
                                    paddingVertical: 11,
                                    borderRadius: 10,
                                    borderWidth: 1,
                                    borderColor: c.cardBorder,
                                    backgroundColor: c.cardSolid,
                                  }}
                                >
                                  <View style={{ flex: 1 }}>
                                    <Text style={{ fontSize: 14, fontWeight: '600', color: c.text }}>
                                      {(PAYMENT_PLANS.find((p) => p.key === bPaymentPlan) || PAYMENT_PLANS[0]).label}
                                    </Text>
                                    <Text style={{ fontSize: 11, color: c.subtext, marginTop: 2 }}>
                                      {(PAYMENT_PLANS.find((p) => p.key === bPaymentPlan) || PAYMENT_PLANS[0]).desc}
                                    </Text>
                                  </View>
                                  <Ionicons name={bPlanExpanded ? 'chevron-up' : 'chevron-down'} size={18} color={c.subtext} />
                                </TouchableOpacity>
                                {bPlanExpanded && (
                                  <View
                                    style={{
                                      marginTop: 4,
                                      borderRadius: 8,
                                      borderWidth: 1,
                                      borderColor: c.cardBorder,
                                      backgroundColor: c.cardSolid,
                                      overflow: 'hidden',
                                    }}
                                  >
                                    {PAYMENT_PLANS.map((plan) => {
                                      const isSel = bPaymentPlan === plan.key;
                                      return (
                                        <TouchableOpacity
                                          key={plan.key}
                                          onPress={() => {
                                            setBPaymentPlan(plan.key);
                                            setBPlanExpanded(false);
                                          }}
                                          style={{
                                            paddingHorizontal: 12,
                                            paddingVertical: 10,
                                            borderBottomWidth: 1,
                                            borderBottomColor: c.hairline,
                                            backgroundColor: isSel ? c.accentSoft : 'transparent',
                                          }}
                                        >
                                          <Text style={{ fontSize: 13, fontWeight: isSel ? '700' : '600', color: isSel ? c.accent : c.text }}>
                                            {plan.label}
                                          </Text>
                                          <Text style={{ fontSize: 11, color: c.subtext, marginTop: 1 }}>{plan.desc}</Text>
                                        </TouchableOpacity>
                                      );
                                    })}
                                  </View>
                                )}
                                {(() => {
                                  const total = Number(bAmount) || 0;
                                  const tok = Number(bToken) || 0;
                                  const bal = Math.max(0, total - tok);
                                  if (total <= 0) return null;
                                  if (bPaymentPlan === 'down_payment') {
                                    return (
                                      <Text style={{ fontSize: 11, color: c.accent, fontWeight: '600', marginTop: 5 }}>
                                        Schedule: Remaining {fmtMoney(bal)} (100% total) due within 1 month.
                                      </Text>
                                    );
                                  }
                                  if (bPaymentPlan === 'semi_down_payment') {
                                    const half = Math.round(total * 0.5);
                                    return (
                                      <Text style={{ fontSize: 11, color: c.accent, fontWeight: '600', marginTop: 5 }}>
                                        Schedule: {fmtMoney(half)} (50%) in 1 month + {fmtMoney(total - half)} (50%) in 11 months.
                                      </Text>
                                    );
                                  }
                                  const mMatch = bPaymentPlan.match(/^installments_(\d+)$/);
                                  if (mMatch) {
                                    const months = Number(mMatch[1]);
                                    const perMonth = Math.round(bal / months);
                                    return (
                                      <Text style={{ fontSize: 11, color: c.accent, fontWeight: '600', marginTop: 5 }}>
                                        Schedule: {months} × {fmtMoney(perMonth)} / month (on balance {fmtMoney(bal)}).
                                      </Text>
                                    );
                                  }
                                  return null;
                                })()}
                              </View>
                            </Field>

                            {Number(bToken) > 0 && (
                              <View style={{ gap: 10, padding: 10, borderRadius: 10, backgroundColor: c.card, borderWidth: 1, borderColor: c.cardBorder }}>
                                <Text style={{ fontSize: 12, fontWeight: '700', color: c.accent }}>
                                  Token Payment Details
                                </Text>
                                <View style={styles.formRow}>
                                  <View style={{ flex: 1 }}>
                                    <Field label="Payment Date">
                                      <TextInput
                                        value={bPayDate}
                                        onChangeText={setBPayDate}
                                        placeholder="DD-MM-YYYY"
                                      />
                                    </Field>
                                  </View>
                                  <View style={{ flex: 1 }}>
                                    <Field label="Cheque / Ref No.">
                                      <TextInput
                                        value={bPayRef}
                                        onChangeText={setBPayRef}
                                        placeholder="Cheque / UTR No."
                                      />
                                    </Field>
                                  </View>
                                </View>
                                <Field label="Bank Name">
                                  <BankDropdownInput value={bPayBank} onChange={setBPayBank} />
                                </Field>
                                <Field label="Payment Note">
                                  <TextInput
                                    value={bPayNote}
                                    onChangeText={setBPayNote}
                                    placeholder="Booking token"
                                  />
                                </Field>
                              </View>
                            )}

                            <Field label="Referred by Broker">
                              <BrokerDropdownInput
                                brokers={brokers}
                                brokerId={bBrokerId}
                                brokerName={bBrokerName}
                                onSelect={(id, name) => {
                                  setBBrokerId(id);
                                  setBBrokerName(name);
                                }}
                              />
                            </Field>

                            <Field label="Notes / Remarks">
                              <TextInput
                                value={bNotes}
                                onChangeText={setBNotes}
                                placeholder="Payment plan, loan info, or special terms"
                              />
                            </Field>

                            <Button
                              title={convertingLeadId ? 'Confirm & Convert to Booking' : 'Create booking'}
                              onPress={createBooking}
                              disabled={!!mobileError(bPhone) || !!panError(bPan)}
                              loading={formBusy}
                              icon="checkmark"
                            />
                          </Card>
                        ) : null}</View>
                    }
                    renderItem={({ item }) => {
                      const pct = item.amount > 0 ? Math.min(100, (item.collected / item.amount) * 100) : 0;
                      const done = pct >= 100;
                      const bookingPayments = payments.filter((p) => p.bookingId === item.id);
                      const isExpanded = !!expandedBookingPayments[item.id];
                      const matchedUnit = inventory.find(
                        (u) => u.unitNo.toLowerCase() === (item.unitRef || '').trim().toLowerCase()
                      );
                      const saleDeedAmt = matchedUnit?.saleDeedAmount || item.amount;
                      const tenPctAmt = Math.round(saleDeedAmt * 0.1);
                      const customer = customers.find((c) => isBookingContact(c, item));
                      const agreementNo = (item.agreementNo || customer?.agreementNo || '').trim();
                      const agreementDate = (item.agreementDate || customer?.agreementDate || '').trim();
                      const hasAgreement = Boolean(agreementNo && agreementDate);
                      const isAgreementDue = tenPctAmt > 0 && item.collected >= tenPctAmt && !hasAgreement;
                      return (
                        <Card>
                          <View style={styles.bTop}>
                            <View style={{ flex: 1 }}>
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                <Text style={styles.buyer}>{item.buyerName}</Text>
                                {hasAgreement ? (
                                  <Badge label={`✓ Agreement #${agreementNo} (${toDDMMYYYY(agreementDate)})`} tone="success" />
                                ) : null}
                              </View>
                              <Text style={styles.bMeta}>
                                Unit {item.unitRef || '—'} {item.buyerPhone ? `• ${item.buyerPhone}` : ''}
                              </Text>
                              {item.paymentPlan && item.paymentPlan !== 'general' ? (
                                <View style={{ flexDirection: 'row', marginTop: 4 }}>
                                  <Badge
                                    label={`Plan: ${(PAYMENT_PLANS.find((p) => p.key === item.paymentPlan)?.label || item.paymentPlan)}`}
                                    tone="accent"
                                  />
                                </View>
                              ) : null}
                            </View>
                            <View style={{ flexDirection: 'row' }}>
                              {(['Edit buyer', 'Call', 'WhatsApp'] as const).map((action, i) => <TouchableOpacity key={action}
                                accessibilityRole="button" accessibilityLabel={action + ' ' + item.buyerName} style={{ padding: 8 }}
                                onPress={() => {
                                  if (i === 0) {
                                    const cst = customers.find(c => isBookingContact(c, item));
                                    if (cst) openEditCustomerModal(cst); else openNewCustomerModal();
                                    setContactBooking(item);
                                    setCName(item.buyerName);
                                    setCPhone(item.buyerPhone);
                                    setCUnit(item.unitRef);
                                    setCNameEnglish(item.buyerNameEnglish || cst?.nameEnglish || '');
                                    setCAgreementNo(item.agreementNo || cst?.agreementNo || '');
                                    setCAgreementDate(item.agreementDate ? toDDMMYYYY(item.agreementDate) : (cst?.agreementDate ? toDDMMYYYY(cst.agreementDate) : ''));
                                    const jb = (item.jointBuyers && item.jointBuyers.length > 0) ? item.jointBuyers : (cst?.jointBuyers || []);
                                    if (jb[0]) {
                                      setHasBuyer2(true);
                                      setB2NameGujarati(jb[0].name || '');
                                      setB2NameEnglish(jb[0].nameEnglish || '');
                                      setB2Pan(jb[0].pan || '');
                                      setB2Age(jb[0].age || 'પુખ્ત');
                                      setB2Occupation(jb[0].occupation || '');
                                      setB2Religion(jb[0].religion || 'હિન્દુ');
                                      setB2Address(jb[0].address || '');
                                    } else {
                                      setHasBuyer2(false);
                                      setB2NameGujarati('');
                                      setB2NameEnglish('');
                                      setB2Pan('');
                                      setB2Age('પુખત');
                                      setB2Occupation('');
                                      setB2Religion('હિન્દુ');
                                      setB2Address('');
                                    }
                                    if (jb[1]) {
                                      setHasBuyer3(true);
                                      setB3NameGujarati(jb[1].name || '');
                                      setB3NameEnglish(jb[1].nameEnglish || '');
                                      setB3Pan(jb[1].pan || '');
                                      setB3Age(jb[1].age || 'પુખ્ત');
                                      setB3Occupation(jb[1].occupation || '');
                                      setB3Religion(jb[1].religion || 'હિન્દુ');
                                      setB3Address(jb[1].address || '');
                                    } else {
                                      setHasBuyer3(false);
                                      setB3NameGujarati('');
                                      setB3NameEnglish('');
                                      setB3Pan('');
                                      setB3Age('પુખ્ત');
                                      setB3Occupation('');
                                      setB3Religion('હિન્દુ');
                                      setB3Address('');
                                    }
                                    return;
                                  }
                                  if (!item.buyerPhone || mobileError(item.buyerPhone)) { showAlert('Mobile number needed', 'Edit the buyer to enter a valid mobile number.'); return }
                                  const number = '91' + item.buyerPhone.replace(/\D/g, '').slice(-10);
                                  Linking.openURL(i === 1 ? 'tel:+' + number : 'https://wa.me/' + number).catch(() => showAlert('Could not open', action + ' is unavailable on this device.'));
                                }}><Ionicons name={i === 0 ? 'pencil-outline' : i === 1 ? 'call-outline' : 'logo-whatsapp'} size={18} color={c.accent} /></TouchableOpacity>)}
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

                          {isAgreementDue && (
                            <View style={styles.agreementDueBanner}>
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                                <View style={styles.agreementDueIcon}>
                                  <Ionicons name="document-text" size={17} color="#d97706" />
                                </View>
                                <View style={{ flex: 1 }}>
                                  <Text style={styles.agreementDueTitle}>
                                    Time to make Sale Agreement (બનાખત કરવાનો સમય થયો છે)
                                  </Text>
                                  <Text style={styles.agreementDueSub}>
                                    10%+ collected ({fmtMoney(item.collected)} / {fmtMoney(saleDeedAmt)} deed amount)
                                  </Text>
                                </View>
                              </View>
                              <TouchableOpacity
                                style={styles.agreementDueBtn}
                                onPress={() => openDocModal(item)}
                                activeOpacity={0.8}
                              >
                                <Text style={styles.agreementDueBtnText}>Make Agreement</Text>
                                <Ionicons name="arrow-forward" size={13} color="#fff" />
                              </TouchableOpacity>
                            </View>
                          )}

                          <View style={styles.actions}>
                            <Button
                              title="Pay"
                              small
                              variant="success"
                              icon="cash-outline"
                              onPress={() => {
                                setPayTarget(item);
                                setPayAmount('');
                                setPayMode('bank');
                                setPayBank('');
                                setPayBranch('');
                                setPayRef('');
                                setPayDate(todayDDMMYYYY());
                                setPayChequeDate(todayDDMMYYYY());
                                setPayNote('');
                              }}
                              style={{ flex: 1 }}
                            />
                            <Button
                              title={`Payment Records (${bookingPayments.length})`}
                              small
                              variant={isExpanded ? 'primary' : 'outline'}
                              icon={isExpanded ? 'chevron-up-outline' : 'receipt-outline'}
                              onPress={() => toggleBookingPayments(item.id)}
                              style={{ flex: 1.5 }}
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
                                        <Badge label={`Receipt #${receiptNumber(p.receiptSerial || 1)}`} tone="accent" />
                                        <Text style={styles.payRecordAmt}>{fmtMoney(p.amount)}</Text>
                                        <Text style={styles.payRecordDate}>{toDDMMYYYY(p.date)}</Text>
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
                                            <Text style={styles.payRecordRef}>
                                              {p.refNo.replace(/^(?:ref|ref\s*no\.?|reference)\s*[:\-]?\s*/i, '').trim()}
                                            </Text>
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
                      <SalesSearch value={custSearch} onChange={setCustSearch} placeholder="Search name, phone, broker, source…" />
                      <TouchableOpacity style={styles.addCustBtn} onPress={openNewCustomerModal}>
                        <Ionicons name="person-add" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                        <Text style={styles.addCustBtnText}>Add</Text>
                      </TouchableOpacity>
                    </View>

                    {/* Broker Filter Chips with Lead counts */}
                    <View style={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 6 }}>
                      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                        <TouchableOpacity
                          style={[styles.modeChip, selectedBrokerFilter === 'All' && styles.modeChipActive]}
                          onPress={() => setSelectedBrokerFilter('All')}
                        >
                          <Text style={[styles.modeText, selectedBrokerFilter === 'All' && styles.modeTextActive]}>
                            All Leads ({leads.length})
                          </Text>
                        </TouchableOpacity>
                        {brokers.map((b) => {
                          const count = leads.filter(l => l.brokerId === b.id || l.brokerName?.toLowerCase() === b.name.toLowerCase() || l.sourceDetail?.toLowerCase() === b.name.toLowerCase()).length;
                          const isSel = selectedBrokerFilter === b.id;
                          return (
                            <TouchableOpacity
                              key={b.id}
                              style={[styles.modeChip, isSel && styles.modeChipActive]}
                              onPress={() => setSelectedBrokerFilter(isSel ? 'All' : b.id)}
                            >
                              <Text style={[styles.modeText, isSel && styles.modeTextActive]}>
                                🤝 {b.name} ({count})
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                        <TouchableOpacity
                          style={[styles.modeChip, selectedBrokerFilter === '__direct__' && styles.modeChipActive]}
                          onPress={() => setSelectedBrokerFilter(selectedBrokerFilter === '__direct__' ? 'All' : '__direct__')}
                        >
                          <Text style={[styles.modeText, selectedBrokerFilter === '__direct__' && styles.modeTextActive]}>
                            Direct ({leads.filter(l => !l.brokerId && !l.brokerName && (!l.inquirySource || l.inquirySource.toLowerCase() !== 'broker')).length})
                          </Text>
                        </TouchableOpacity>
                      </ScrollView>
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

                            {item.brokerName ? (
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                <Badge label={`🤝 Broker: ${item.brokerName}`} tone="accent" />
                              </View>
                            ) : null}

                            {[item.inquiryStage, item.inquirySource, item.sourceDetail, item.interest, item.budget ? fmtMoney(item.budget) : ''].some(Boolean) &&
                              <Text style={styles.bMeta}>{[item.inquiryStage, item.inquirySource, item.sourceDetail, item.interest, item.budget ? 'Budget ' + fmtMoney(item.budget) : ''].filter(Boolean).join(' · ')}</Text>}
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
                              {item.inquiryStage !== 'Converted' && (
                                <Button
                                  title="Convert to Booking"
                                  small
                                  variant="primary"
                                  icon="arrow-forward-circle-outline"
                                  onPress={() => convertLeadToBooking(item)}
                                  style={{ flex: 1.4 }}
                                />
                              )}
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
                <Field label={contactBooking ? 'Full Name / 1st Buyer Name *' : 'Full Name *'}>
                  <TextInput value={cName} onChangeText={setCName} placeholder="e.g. Ramesh Govindbhai Patel" />
                </Field>

                {contactBooking && (
                  <>
                    <Field label="Name in Gujarati / પૂરું નામ ગુજરાતીમાં">
                      <TextInput value={cNameGujarati} onChangeText={setCNameGujarati} placeholder="દા.ત. રમેશભાઈ ગોવિંદભાઈ પટેલ" />
                    </Field>

                    <Field label="Name in English (CAPITALS)">
                      <TextInput
                        value={cNameEnglish}
                        onChangeText={text => setCNameEnglish(text.toUpperCase())}
                        placeholder="e.g. RAMESHBHAI GOVINDBHAI PATEL"
                        autoCapitalize="characters"
                      />
                    </Field>
                  </>
                )}

                <View style={styles.formRow}>
                  <View style={{ flex: 1 }}>
                    <Field label="Phone Number *" hint={mobileError(cPhone)}>
                      <TextInput
                        value={cPhone}
                        onChangeText={setCPhone}
                        placeholder="98xxxxxxxx"
                        keyboardType="phone-pad"
                      />
                    </Field>
                  </View>
                  <View style={{ flex: 1 }}>
                    {contactBooking ? (
                      <Field label="Allotted Unit">
                        <TextInput editable={false} value={cUnit} onChangeText={setCUnit} placeholder="e.g. A-201" />
                      </Field>
                    ) : (
                      <Field label="Email">
                        <TextInput
                          value={cEmail}
                          onChangeText={setCEmail}
                          placeholder="name@email.com"
                          keyboardType="email-address"
                          autoCapitalize="none"
                        />
                      </Field>
                    )}
                  </View>
                </View>

                {contactBooking && (
                  <>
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
                          <AgeDropdownInput value={cAge} onChange={setCAge} placeholder="૪૦" />
                        </Field>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Field label="Occupation / Trade">
                          <OccupationInput value={cOccupation} onChange={setCOccupation} />
                        </Field>
                      </View>
                    </View>

                    <Field label="Religion / ધર્મ">
                      <ReligionDropdownInput value={cReligion} onChange={setCReligion} />
                    </Field>

                    <Field label="Residential Address">
                      <TextInput
                        value={cAddress}
                        onChangeText={setCAddress}
                        placeholder="અમદાવાદ, ગુજરાત"
                      />
                    </Field>
                  </>
                )}

                {contactBooking && (
                  <>
                {/* Joint Buyer 2 Toggle & Details */}
                <TouchableOpacity
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: 10,
                    paddingHorizontal: 12,
                    borderRadius: 8,
                    backgroundColor: hasBuyer2 ? c.accentSoft : c.hairline,
                    marginTop: 4,
                    gap: 8,
                  }}
                  onPress={() => setHasBuyer2(!hasBuyer2)}
                >
                  <Ionicons
                    name={hasBuyer2 ? 'checkbox-outline' : 'square-outline'}
                    size={20}
                    color={hasBuyer2 ? c.accent : c.subtext}
                  />
                  <Text style={{ fontWeight: '700', color: c.text, fontSize: 13 }}>
                    + Add Joint Buyer (૨) વેચાણ લેનાર
                  </Text>
                </TouchableOpacity>

                {hasBuyer2 && (
                  <View style={{ gap: 10, padding: 12, borderRadius: 10, backgroundColor: c.card, borderWidth: 1, borderColor: c.cardBorder }}>
                    <Text style={{ fontWeight: '800', color: c.accent, fontSize: 13 }}>
                      (૨) જોઈન્ટ ખરીદનાર વિગત / Joint Buyer 2 Details
                    </Text>
                    <Field label="Full Name / પૂરું નામ (ગુજરાતી)">
                      <TextInput
                        value={b2NameGujarati}
                        onChangeText={setB2NameGujarati}
                        placeholder="દા.ત. ફાલ્ગુની અતુલકુમાર પટેલ"
                      />
                    </Field>
                    <Field label="Full Name in English (CAPITALS)">
                      <TextInput
                        value={b2NameEnglish}
                        onChangeText={t => setB2NameEnglish(t.toUpperCase())}
                        placeholder="e.g. FALGUNI ATULKUMAR PATEL"
                        autoCapitalize="characters"
                      />
                    </Field>
                    <Field label="PAN No. (પાન નંબર)" hint={panError(b2Pan)}>
                      <TextInput
                        value={b2Pan}
                        onChangeText={t => setB2Pan(t.toUpperCase())}
                        placeholder="e.g. ATOPP7243H"
                        autoCapitalize="characters"
                      />
                    </Field>
                    <View style={styles.formRow}>
                      <View style={{ flex: 1 }}>
                        <Field label="Age / ઉંમર">
                          <AgeDropdownInput value={b2Age} onChange={setB2Age} />
                        </Field>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Field label="Occupation / ધંધો">
                          <OccupationInput value={b2Occupation} onChange={setB2Occupation} />
                        </Field>
                      </View>
                    </View>
                    <Field label="Religion / ધર્મ">
                      <ReligionDropdownInput value={b2Religion} onChange={setB2Religion} />
                    </Field>
                    <Field label="Residential Address (if different)">
                      <TextInput
                        value={b2Address}
                        onChangeText={setB2Address}
                        placeholder="Leave blank to use main address above"
                      />
                    </Field>
                  </View>
                )}

                {/* Joint Buyer 3 Toggle & Details */}
                <TouchableOpacity
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: 10,
                    paddingHorizontal: 12,
                    borderRadius: 8,
                    backgroundColor: hasBuyer3 ? c.accentSoft : c.hairline,
                    marginTop: 6,
                    gap: 8,
                  }}
                  onPress={() => setHasBuyer3(!hasBuyer3)}
                >
                  <Ionicons
                    name={hasBuyer3 ? 'checkbox-outline' : 'square-outline'}
                    size={20}
                    color={hasBuyer3 ? c.accent : c.subtext}
                  />
                  <Text style={{ fontWeight: '700', color: c.text, fontSize: 13 }}>
                    + Add Joint Buyer (૩) વેચાણ લેનાર
                  </Text>
                </TouchableOpacity>

                {hasBuyer3 && (
                  <View style={{ gap: 10, padding: 12, borderRadius: 10, backgroundColor: c.card, borderWidth: 1, borderColor: c.cardBorder, marginTop: 4 }}>
                    <Text style={{ fontWeight: '800', color: c.accent, fontSize: 13 }}>
                      (૩) ત્રીજા જોઈન્ટ ખરીદનાર વિગત / Joint Buyer 3 Details
                    </Text>
                    <Field label="Full Name / પૂરું નામ (ગુજરાતી)">
                      <TextInput
                        value={b3NameGujarati}
                        onChangeText={setB3NameGujarati}
                        placeholder="દા.ત. અતુલકુમાર ધરણીધર પટેલ"
                      />
                    </Field>
                    <Field label="Full Name in English (CAPITALS)">
                      <TextInput
                        value={b3NameEnglish}
                        onChangeText={t => setB3NameEnglish(t.toUpperCase())}
                        placeholder="e.g. ATULKUMAR DHARNIDHAR PATEL"
                        autoCapitalize="characters"
                      />
                    </Field>
                    <Field label="PAN No. (પાન નંબર)" hint={panError(b3Pan)}>
                      <TextInput
                        value={b3Pan}
                        onChangeText={t => setB3Pan(t.toUpperCase())}
                        placeholder="e.g. APPPP3730C"
                        autoCapitalize="characters"
                      />
                    </Field>
                    <View style={styles.formRow}>
                      <View style={{ flex: 1 }}>
                        <Field label="Age / ઉંમર">
                          <AgeDropdownInput value={b3Age} onChange={setB3Age} />
                        </Field>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Field label="Occupation / ધંધો">
                          <OccupationInput value={b3Occupation} onChange={setB3Occupation} />
                        </Field>
                      </View>
                    </View>
                    <Field label="Religion / ધર્મ">
                      <ReligionDropdownInput value={b3Religion} onChange={setB3Religion} />
                    </Field>
                    <Field label="Residential Address (if different)">
                      <TextInput
                        value={b3Address}
                        onChangeText={setB3Address}
                        placeholder="Leave blank to use main address above"
                      />
                    </Field>
                  </View>
                )}

                {/* Sale Agreement Details */}
                <View style={{ marginTop: 6, padding: 12, borderRadius: 10, backgroundColor: c.card, borderWidth: 1, borderColor: c.cardBorder, gap: 10 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Ionicons name="document-text-outline" size={16} color={c.accent} />
                    <Text style={{ fontWeight: '800', color: c.text, fontSize: 13 }}>
                      Sale Agreement Details (વેચાણ દસ્તાવેજ માટે બનાખતની વિગત)
                    </Text>
                  </View>
                  <Text style={{ fontSize: 11, color: c.subtext }}>
                    Enter registered sale agreement number and date to record the agreement and use in sale deed:
                  </Text>
                  <View style={styles.formRow}>
                    <View style={{ flex: 1 }}>
                      <Field label="બાનાખત અનુક્રમ નં. (Agreement Reg No.)">
                        <TextInput
                          value={cAgreementNo}
                          onChangeText={setCAgreementNo}
                          placeholder="દા.ત. 12345"
                        />
                      </Field>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Field label="બાનાખત તારીખ (Agreement Date)">
                        <TextInput
                          value={cAgreementDate}
                          onChangeText={setCAgreementDate}
                          placeholder="DD-MM-YYYY"
                        />
                      </Field>
                    </View>
                  </View>
                </View>

                {/* Customer Identity Proofs for booking */}
                {contactBooking && (
                  <View style={{ marginTop: 6, padding: 12, borderRadius: 10, backgroundColor: c.card, borderWidth: 1, borderColor: c.cardBorder, gap: 10 }}>
                    <Text style={{ fontWeight: '800', color: c.text, fontSize: 13 }}>
                      📄 Customer Identity Proofs (Print to attach with Deed)
                    </Text>

                    {/* PAN Card Proof */}
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 8, borderRadius: 8, backgroundColor: c.cardSolid }}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontWeight: '700', fontSize: 13, color: c.text }}>PAN Card Proof</Text>
                        <Text style={{ fontSize: 11, color: (contactBooking.proofs?.some(p => p.type === 'pan') || contactBooking.panProof) ? c.success : c.subtext }}>
                          {(contactBooking.proofs?.some(p => p.type === 'pan') || contactBooking.panProof) ? '✓ Attached' : 'Not attached'}
                        </Text>
                      </View>
                      <View style={{ flexDirection: 'row', gap: 6 }}>
                        {(contactBooking.proofs?.some(p => p.type === 'pan') || contactBooking.panProof) ? (
                          <>
                            <Button
                              title="Print"
                              small
                              variant="outline"
                              icon="print-outline"
                              onPress={() => printCustomerProof(contactBooking, 'pan')}
                            />
                            <TouchableOpacity
                              style={styles.trash}
                              onPress={() => deleteCustomerProof(contactBooking, 'pan')}
                            >
                              <Ionicons name="trash-outline" size={16} color={c.danger} />
                            </TouchableOpacity>
                          </>
                        ) : (
                          <Button
                            title="Upload PAN"
                            small
                            variant="primary"
                            icon="cloud-upload-outline"
                            onPress={() => uploadCustomerProof(contactBooking, 'pan')}
                          />
                        )}
                      </View>
                    </View>

                    {/* Aadhaar Card Proof */}
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 8, borderRadius: 8, backgroundColor: c.cardSolid }}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontWeight: '700', fontSize: 13, color: c.text }}>Aadhaar Card Proof</Text>
                        <Text style={{ fontSize: 11, color: (contactBooking.proofs?.some(p => p.type === 'aadhaar') || contactBooking.aadhaarProof) ? c.success : c.subtext }}>
                          {(contactBooking.proofs?.some(p => p.type === 'aadhaar') || contactBooking.aadhaarProof) ? '✓ Attached' : 'Not attached'}
                        </Text>
                      </View>
                      <View style={{ flexDirection: 'row', gap: 6 }}>
                        {(contactBooking.proofs?.some(p => p.type === 'aadhaar') || contactBooking.aadhaarProof) ? (
                          <>
                            <Button
                              title="Print"
                              small
                              variant="outline"
                              icon="print-outline"
                              onPress={() => printCustomerProof(contactBooking, 'aadhaar')}
                            />
                            <TouchableOpacity
                              style={styles.trash}
                              onPress={() => deleteCustomerProof(contactBooking, 'aadhaar')}
                            >
                              <Ionicons name="trash-outline" size={16} color={c.danger} />
                            </TouchableOpacity>
                          </>
                        ) : (
                          <Button
                            title="Upload Aadhaar"
                            small
                            variant="primary"
                            icon="cloud-upload-outline"
                            onPress={() => uploadCustomerProof(contactBooking, 'aadhaar')}
                          />
                        )}
                      </View>
                    </View>
                  </View>
                )}
                  </>
                )}

                {!contactBooking && <>
                  <Field label="Referred by Broker">
                    <BrokerDropdownInput
                      brokers={brokers}
                      brokerId={cBrokerId}
                      brokerName={cBrokerName}
                      onSelect={(id, name) => {
                        setCBrokerId(id);
                        setCBrokerName(name);
                        if (name.trim()) {
                          setSource('Broker');
                          setSourceDetail(name.trim());
                        }
                      }}
                    />
                  </Field>

                  {([{ label: 'Inquiry source', options: ['Broker', 'Advertisement', 'Newspaper', 'Referral', 'Walk-in', 'Other'], value: source, set: setSource },
                  { label: 'Property interest', options: ['1 BHK', '2 BHK', '3 BHK', '4+ BHK', 'Shop', 'Other'], value: interest, set: setInterest },
                  { label: 'Inquiry stage', options: ['New', 'Contacted', 'Site visit', 'Negotiating', 'Converted', 'Lost'], value: inquiryStage, set: setInquiryStage }]).map(group =>
                    <Field key={group.label} label={group.label}><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{group.options.map(option =>
                      <Button key={option} small title={option} variant={group.value === option ? 'primary' : 'outline'} onPress={() => group.set(option)} />)}</View></Field>)}
                  <Field label="Source details"><TextInput placeholder="Broker name, ad platform or newspaper" value={sourceDetail} onChangeText={setSourceDetail} /></Field>
                  <Field label="Expected budget (₹)"><TextInput keyboardType="numeric" value={budget} onChangeText={setBudget} /></Field>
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
                      <TextInput value={recNo} onChangeText={setRecNo} placeholder="Auto (e.g. 01, 02, 101)" />
                    </Field>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Field label="Receipt Date (DD-MM-YYYY)">
                      <TextInput value={recDate} onChangeText={setRecDate} placeholder="DD-MM-YYYY" />
                    </Field>
                  </View>
                </View>

                <Field label="Cheque / Instrument Date (DD-MM-YYYY)">
                  <TextInput
                    value={recChequeDate}
                    onChangeText={setRecChequeDate}
                    placeholder="DD-MM-YYYY"
                  />
                </Field>

                <Field label="Amount Received (₹)">
                  <TextInput
                    value={recAmount}
                    onChangeText={setRecAmount}
                    placeholder="500000"
                    keyboardType="numeric"
                  />
                </Field>

                <Field label="Bank Name">
                  <BankDropdownInput
                    value={recBank}
                    onChange={setRecBank}
                    placeholder="Select or enter bank name..."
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
                {(() => {
                  if (!payTarget) return null;
                  const matchedUnit = inventory.find(
                    (u) => u.unitNo.toLowerCase() === (payTarget.unitRef || '').trim().toLowerCase(),
                  );
                  const totalSaleDeedValue =
                    matchedUnit?.saleDeedAmount && matchedUnit.saleDeedAmount > 0
                      ? matchedUnit.saleDeedAmount
                      : payTarget.amount || 0;
                  const alreadyCollected = payTarget.collected || 0;
                  const remaining = Math.max(0, totalSaleDeedValue - alreadyCollected);
                  const entered = Number(payAmount) || 0;
                  const exceeds = totalSaleDeedValue > 0 && alreadyCollected + entered > totalSaleDeedValue;
                  return (
                    <View
                      style={{
                        padding: 10,
                        borderRadius: 10,
                        backgroundColor: exceeds ? 'rgba(239,68,68,0.1)' : c.accentSoft,
                        borderWidth: 1,
                        borderColor: exceeds ? c.danger : c.cardBorder,
                        gap: 3,
                      }}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '700', color: exceeds ? c.danger : c.text }}>
                        Sale Deed Value: {fmtMoney(totalSaleDeedValue)} · Remaining: {fmtMoney(remaining)}
                      </Text>
                      {exceeds && (
                        <Text style={{ fontSize: 11, fontWeight: '600', color: c.danger }}>
                          Entered amount ({fmtMoney(entered)}) exceeds remaining balance ({fmtMoney(remaining)}).
                        </Text>
                      )}
                    </View>
                  );
                })()}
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
                    <Field label="Payment Date (DD-MM-YYYY)">
                      <TextInput
                        value={payDate}
                        onChangeText={setPayDate}
                        placeholder="DD-MM-YYYY"
                      />
                    </Field>
                  </View>
                </View>

                <Field label="Cheque / Instrument Date (DD-MM-YYYY)">
                  <TextInput
                    value={payChequeDate}
                    onChangeText={setPayChequeDate}
                    placeholder="DD-MM-YYYY"
                  />
                </Field>

                <Field label="Cheque / Draft / RTGS Ref No.">
                  <TextInput
                    value={payRef}
                    onChangeText={setPayRef}
                    placeholder="e.g. Cheque No. 402195 / UTR HDFC0001928"
                  />
                </Field>

                <Field label="Bank Name">
                  <BankDropdownInput
                    value={payBank}
                    onChange={setPayBank}
                    placeholder="Select or enter bank name..."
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
                  <Text style={styles.sheetTitle}>કાનૂની દસ્તાવેજ / Legal Documents</Text>
                  <Text style={styles.sheetSub}>
                    {docTarget?.buyerName} • Unit {docTarget?.unitRef || '—'}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setDocTarget(null)}>
                  <Ionicons name="close" size={24} color={c.subtext} />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 14, marginTop: 14, paddingBottom: 20 }}>
                {(() => {
                  if (!docTarget) return null;
                  const contact = customers.find(customer => isBookingContact(customer, docTarget));
                  const jbList = (docTarget.jointBuyers && docTarget.jointBuyers.length > 0)
                    ? docTarget.jointBuyers
                    : (contact?.jointBuyers || []);
                  const agrNo = (docTarget.agreementNo || contact?.agreementNo || '').trim();
                  const agrDate = (docTarget.agreementDate || contact?.agreementDate || '').trim();

                  const primaryEnglish = (docTarget.buyerNameEnglish || contact?.nameEnglish || '').toUpperCase();

                  return (
                    <>
                      {/* Buyer Summary Snapshot Card */}
                      <View style={styles.docSummaryCard}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                          <Text style={styles.docSummaryTitle}>Buyer & Unit Information</Text>
                          <TouchableOpacity
                            onPress={() => {
                              const target = docTarget;
                              setDocTarget(null);
                              if (contact) openEditCustomerModal(contact); else openNewCustomerModal();
                              setContactBooking(target);
                              setCName(target.buyerName);
                              setCPhone(target.buyerPhone);
                              setCUnit(target.unitRef);
                              setCNameEnglish(target.buyerNameEnglish || contact?.nameEnglish || '');
                              setCAgreementNo(target.agreementNo || contact?.agreementNo || '');
                              setCAgreementDate(target.agreementDate ? toDDMMYYYY(target.agreementDate) : (contact?.agreementDate ? toDDMMYYYY(contact.agreementDate) : ''));
                              if (jbList[0]) {
                                setHasBuyer2(true);
                                setB2NameGujarati(jbList[0].name || '');
                                setB2NameEnglish(jbList[0].nameEnglish || '');
                                setB2Pan(jbList[0].pan || '');
                                setB2Age(jbList[0].age || 'પુખ્ત');
                                setB2Occupation(jbList[0].occupation || '');
                                setB2Religion(jbList[0].religion || 'હિન્દુ');
                                setB2Address(jbList[0].address || '');
                              }
                              if (jbList[1]) {
                                setHasBuyer3(true);
                                setB3NameGujarati(jbList[1].name || '');
                                setB3NameEnglish(jbList[1].nameEnglish || '');
                                setB3Pan(jbList[1].pan || '');
                                setB3Age(jbList[1].age || 'પુખ્ત');
                                setB3Occupation(jbList[1].occupation || '');
                                setB3Religion(jbList[1].religion || 'હિન્દુ');
                                setB3Address(jbList[1].address || '');
                              }
                            }}
                            style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
                          >
                            <Ionicons name="pencil-outline" size={14} color={c.accent} />
                            <Text style={{ fontSize: 12, fontWeight: '700', color: c.accent }}>Edit buyer details</Text>
                          </TouchableOpacity>
                        </View>

                        <View style={{ marginTop: 8, gap: 4 }}>
                          <Text style={styles.docSummaryLine}>
                            <Text style={{ fontWeight: '700' }}>૧. પ્રથમ ખરીદનાર: </Text>
                            {contact?.nameGujarati || docTarget.buyerName}
                            {primaryEnglish ? ` (${primaryEnglish})` : ''}
                          </Text>
                          {jbList.map((jb, idx) => (
                            <Text key={idx} style={styles.docSummaryLine}>
                              <Text style={{ fontWeight: '700' }}>{idx === 0 ? '૨. જોઈન્ટ ખરીદનાર: ' : '૩. જોઈન્ટ ખરીદનાર: '}</Text>
                              {jb.name}
                              {jb.nameEnglish ? ` (${jb.nameEnglish.toUpperCase()})` : ''}
                            </Text>
                          ))}
                          <Text style={styles.docSummaryLine}>
                            <Text style={{ fontWeight: '700' }}>Unit: </Text>{docTarget.unitRef || '—'}  •  <Text style={{ fontWeight: '700' }}>Deal Value: </Text>{fmtMoney(docTarget.amount)}
                          </Text>
                          {agrNo ? (
                            <Text style={[styles.docSummaryLine, { color: c.success, fontWeight: '600' }]}>
                              ✓ Agreement Reg No: #{agrNo} {agrDate ? `(${toDDMMYYYY(agrDate)})` : ''}
                            </Text>
                          ) : null}
                        </View>
                      </View>

                      {/* ONLY TWO SELECTIONS */}
                      <View style={{ gap: 12, marginTop: 4 }}>
                        {/* Option 1: Sale Agreement */}
                        <View style={[styles.docSelectCard, { flexDirection: 'column', alignItems: 'stretch', gap: 10 }]}>
                          <TouchableOpacity
                            style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}
                            onPress={() => genDoc('agreement', 'pdf')}
                            disabled={docBusy}
                            activeOpacity={0.8}
                          >
                            <View style={[styles.docSelectIcon, { backgroundColor: c.accentSoft }]}>
                              <Ionicons name="reader-outline" size={26} color={c.accent} />
                            </View>
                            <View style={{ flex: 1 }}>
                              <Text style={styles.docSelectTitle}>૧. બાનાખતનો કરાર (Sale Agreement)</Text>
                              <Text style={styles.docSelectSub}>
                                Complete 27 Pages Gujarati Legal Banakhat Document with full terms, conditions and buyer schedule.
                              </Text>
                            </View>
                          </TouchableOpacity>
                          <View style={{ flexDirection: 'row', gap: 8 }}>
                            <Button
                              small
                              title="Export PDF"
                              icon="document-text-outline"
                              variant="primary"
                              disabled={docBusy}
                              onPress={() => genDoc('agreement', 'pdf')}
                              style={{ flex: 1 }}
                            />
                            <Button
                              small
                              title="Export Word (.doc)"
                              icon="document-outline"
                              variant="outline"
                              disabled={docBusy}
                              onPress={() => genDoc('agreement', 'word')}
                              style={{ flex: 1 }}
                            />
                          </View>
                        </View>

                        {/* Option 2: Sale Deed */}
                        <View style={[styles.docSelectCard, { flexDirection: 'column', alignItems: 'stretch', gap: 10 }]}>
                          <TouchableOpacity
                            style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}
                            onPress={() => genDoc('deed', 'pdf')}
                            disabled={docBusy}
                            activeOpacity={0.8}
                          >
                            <View style={[styles.docSelectIcon, { backgroundColor: '#ecfdf5' }]}>
                              <Ionicons name="ribbon-outline" size={26} color="#059669" />
                            </View>
                            <View style={{ flex: 1 }}>
                              <Text style={styles.docSelectTitle}>૨. વેચાણ દસ્તાવેજ (Sale Deed)</Text>
                              <Text style={styles.docSelectSub}>
                                Complete 17 Pages Gujarati Registered Sale Deed with clause (H) agreement references and schedule.
                              </Text>
                            </View>
                          </TouchableOpacity>
                          <View style={{ flexDirection: 'row', gap: 8 }}>
                            <Button
                              small
                              title="Export PDF"
                              icon="document-text-outline"
                              variant="primary"
                              disabled={docBusy}
                              onPress={() => genDoc('deed', 'pdf')}
                              style={{ flex: 1 }}
                            />
                            <Button
                              small
                              title="Export Word (.doc)"
                              icon="document-outline"
                              variant="outline"
                              disabled={docBusy}
                              onPress={() => genDoc('deed', 'word')}
                              style={{ flex: 1 }}
                            />
                          </View>
                        </View>
                      </View>
                    </>
                  );
                })()}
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
    agreementDueBanner: {
      marginTop: 12,
      paddingVertical: 10,
      paddingHorizontal: 12,
      borderRadius: 10,
      backgroundColor: isDark ? 'rgba(217, 119, 6, 0.15)' : '#fffbeb',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(245, 158, 11, 0.4)' : '#fde68a',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    agreementDueIcon: {
      width: 32,
      height: 32,
      borderRadius: 8,
      backgroundColor: isDark ? 'rgba(245, 158, 11, 0.2)' : '#fef3c7',
      alignItems: 'center',
      justifyContent: 'center',
    },
    agreementDueTitle: {
      fontSize: 12,
      fontWeight: '800',
      color: isDark ? '#fbbf24' : '#b45309',
    },
    agreementDueSub: {
      fontSize: 11,
      color: isDark ? '#fcd34d' : '#92400e',
      marginTop: 2,
    },
    agreementDueBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      backgroundColor: '#d97706',
      paddingVertical: 7,
      paddingHorizontal: 10,
      borderRadius: 8,
    },
    agreementDueBtnText: {
      fontSize: 11,
      fontWeight: '700',
      color: '#fff',
    },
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
    docSummaryCard: {
      padding: 12,
      borderRadius: 12,
      backgroundColor: c.card,
      borderWidth: 1,
      borderColor: c.cardBorder,
    },
    docSummaryTitle: {
      fontSize: 13,
      fontWeight: '800',
      color: c.text,
    },
    docSummaryLine: {
      fontSize: 12,
      color: c.text,
      lineHeight: 18,
    },
    docSelectCard: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: 14,
      borderRadius: 12,
      backgroundColor: c.card,
      borderWidth: 1.5,
      borderColor: c.cardBorder,
      gap: 12,
      ...theme.shadow.soft,
    },
    docSelectIcon: {
      width: 48,
      height: 48,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    docSelectTitle: {
      fontSize: 14,
      fontWeight: '800',
      color: c.text,
    },
    docSelectSub: {
      fontSize: 11,
      color: c.subtext,
      marginTop: 2,
      lineHeight: 15,
    },
  }));