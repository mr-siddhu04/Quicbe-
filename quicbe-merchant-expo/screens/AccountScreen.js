import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, DESKTOP_BREAKPOINT, RADII, SHADOWS } from '../theme/colors';
import {
  formatBusinessType,
  formatDate,
  formatINR,
  getPayoutStatusMeta,
  getVerificationMeta,
} from '../utils/format';
import BrandLogo from '../components/BrandLogo';
import ConfirmModal from '../components/ConfirmModal';
import EmptyState from '../components/EmptyState';
import ErrorNotice from '../components/ErrorNotice';
import FormField from '../components/FormField';
import StatusPill from '../components/StatusPill';

export default function AccountScreen({
  session,
  merchant,
  payouts = [],
  refreshing = false,
  onRefresh,
  onUpdateMerchant,
  onEditFullProfile,
  onSignOut,
}) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= DESKTOP_BREAKPOINT;

  const [timings, setTimings] = useState(merchant?.timings || '');
  const [serviceRadiusKm, setServiceRadiusKm] = useState(
    merchant?.service_radius_km !== null && merchant?.service_radius_km !== undefined
      ? String(merchant.service_radius_km)
      : ''
  );
  const [bankName, setBankName] = useState(merchant?.bank_name || '');
  const [bankAccountNumber, setBankAccountNumber] = useState(
    merchant?.bank_account_number || ''
  );
  const [ifscCode, setIfscCode] = useState(merchant?.ifsc_code || '');
  const [upiId, setUpiId] = useState(merchant?.upi_id || '');

  const [savingStore, setSavingStore] = useState(false);
  const [savingBank, setSavingBank] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (merchant) {
      setTimings(merchant.timings || '');
      setServiceRadiusKm(
        merchant.service_radius_km !== null && merchant.service_radius_km !== undefined
          ? String(merchant.service_radius_km)
          : ''
      );
      setBankName(merchant.bank_name || '');
      setBankAccountNumber(merchant.bank_account_number || '');
      setIfscCode(merchant.ifsc_code || '');
      setUpiId(merchant.upi_id || '');
    }
  }, [merchant]);

  const verificationMeta = getVerificationMeta(merchant);

  const handleSaveStoreSettings = async () => {
    setError('');
    setNotice('');
    if (!timings.trim()) {
      setError('Store timings cannot be empty.');
      return;
    }
    const radiusVal = serviceRadiusKm.trim() === '' ? null : Number(serviceRadiusKm.trim());
    if (radiusVal !== null && (!Number.isFinite(radiusVal) || radiusVal <= 0)) {
      setError('Service radius must be a positive number in kilometres.');
      return;
    }

    setSavingStore(true);
    const result = await onUpdateMerchant({
      timings: timings.trim(),
      service_radius_km: radiusVal,
    });
    setSavingStore(false);
    if (result?.error) {
      setError(result.error);
    } else {
      setNotice('Store timings and delivery radius saved.');
    }
  };

  const handleSaveBankDetails = async () => {
    setError('');
    setNotice('');
    const hasBank = bankName.trim() || bankAccountNumber.trim() || ifscCode.trim();
    if (hasBank && (!bankName.trim() || !bankAccountNumber.trim() || !ifscCode.trim())) {
      setError('Please complete Bank Name, Account Number, and IFSC Code together.');
      return;
    }
    if (!hasBank && !upiId.trim()) {
      setError('Provide either bank account details or a UPI ID.');
      return;
    }

    setSavingBank(true);
    const result = await onUpdateMerchant({
      bank_name: bankName.trim() || null,
      bank_account_number: bankAccountNumber.trim() || null,
      ifsc_code: ifscCode.trim().toUpperCase() || null,
      upi_id: upiId.trim() || null,
    });
    setSavingBank(false);
    if (result?.error) {
      setError(result.error);
    } else {
      setNotice('Bank and UPI payout details updated.');
    }
  };

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={[styles.content, isDesktop && styles.contentDesktop]}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          colors={[COLORS.primary]}
          tintColor={COLORS.primary}
        />
      }
    >
      <View style={styles.inner}>
        <ErrorNotice message={error} onDismiss={() => setError('')} style={styles.gapBottom} />
        <ErrorNotice
          message={notice}
          type="success"
          onDismiss={() => setNotice('')}
          style={styles.gapBottom}
        />

        {/* Merchant Profile Summary Card */}
        <View style={[styles.profileCard, SHADOWS.card]}>
          <View style={styles.profileTop}>
            <BrandLogo size={54} />
            <View style={styles.profileCopy}>
              <Text style={styles.shopName}>{merchant?.shop_name || 'Your Store'}</Text>
              <Text style={styles.ownerMeta}>
                {merchant?.owner_name || 'Owner'} · {session?.user?.email || merchant?.email || ''}
              </Text>
              <View style={styles.badgesRow}>
                <StatusPill
                  label={formatBusinessType(merchant?.business_type)}
                  bg={COLORS.primarySoft}
                  text={COLORS.primary}
                  border={COLORS.successBorder}
                  compact
                />
                <StatusPill
                  label={verificationMeta.label}
                  bg={verificationMeta.bg}
                  text={verificationMeta.text}
                  border={verificationMeta.border}
                  icon={verificationMeta.icon}
                  compact
                />
              </View>
            </View>
          </View>

          <View style={styles.profileFooter}>
            <View style={styles.addressBlock}>
              <Ionicons name="location-outline" size={16} color={COLORS.primary} />
              <Text style={styles.addressText}>
                {[merchant?.address, merchant?.city, merchant?.pincode]
                  .filter(Boolean)
                  .join(', ') || 'No address saved yet'}
              </Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={onEditFullProfile}
              style={styles.editProfileBtn}
            >
              <Ionicons name="create-outline" size={16} color={COLORS.primary} />
              <Text style={styles.editProfileText}>Edit Shop & Compliance</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Two-Column Edit Cards on Desktop */}
        <View style={[styles.formsGrid, isDesktop && styles.formsGridDesktop]}>
          {/* Store Settings Card */}
          <View style={[styles.card, isDesktop && styles.formCardHalf, SHADOWS.card]}>
            <View style={styles.cardTitleRow}>
              <View style={styles.cardIcon}>
                <Ionicons name="time-outline" size={19} color={COLORS.primary} />
              </View>
              <View>
                <Text style={styles.cardTitle}>Operating Hours & Radius</Text>
                <Text style={styles.cardSub}>Control timings and delivery range</Text>
              </View>
            </View>

            <FormField
              label="Shop Timings"
              required
              leftIcon="time-outline"
              value={timings}
              onChangeText={setTimings}
              placeholder="e.g. 09:00 AM - 09:00 PM"
            />
            <FormField
              label="Service Radius (km)"
              optional
              leftIcon="navigate-outline"
              keyboardType="decimal-pad"
              value={serviceRadiusKm}
              onChangeText={setServiceRadiusKm}
              placeholder="e.g. 5"
              helper="Maximum distance from your store for orders."
            />

            <TouchableOpacity
              activeOpacity={0.85}
              disabled={savingStore}
              onPress={handleSaveStoreSettings}
              style={styles.saveBtn}
            >
              {savingStore ? (
                <ActivityIndicator size="small" color={COLORS.textInverse} />
              ) : (
                <Text style={styles.saveBtnText}>Save Store Settings</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Bank / UPI Details Card */}
          <View style={[styles.card, isDesktop && styles.formCardHalf, SHADOWS.card]}>
            <View style={styles.cardTitleRow}>
              <View style={[styles.cardIcon, { backgroundColor: COLORS.accentSoft }]}>
                <Ionicons name="wallet-outline" size={19} color={COLORS.accentText} />
              </View>
              <View>
                <Text style={styles.cardTitle}>Bank & UPI Details</Text>
                <Text style={styles.cardSub}>Destination for order settlements</Text>
              </View>
            </View>

            <FormField
              label="Bank Name"
              leftIcon="business-outline"
              value={bankName}
              onChangeText={setBankName}
              placeholder="Bank name"
            />
            <FormField
              label="Bank Account Number"
              leftIcon="card-outline"
              keyboardType="number-pad"
              value={bankAccountNumber}
              onChangeText={(v) => setBankAccountNumber(v.replace(/[^0-9]/g, ''))}
              placeholder="Account number"
            />
            <View style={styles.rowTwo}>
              <FormField
                label="IFSC Code"
                autoCapitalize="characters"
                value={ifscCode}
                onChangeText={(v) => setIfscCode(v.toUpperCase())}
                placeholder="IFSC code"
                style={styles.half}
              />
              <FormField
                label="UPI ID"
                autoCapitalize="none"
                value={upiId}
                onChangeText={setUpiId}
                placeholder="store@upi"
                style={styles.half}
              />
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              disabled={savingBank}
              onPress={handleSaveBankDetails}
              style={styles.saveBtn}
            >
              {savingBank ? (
                <ActivityIndicator size="small" color={COLORS.textInverse} />
              ) : (
                <Text style={styles.saveBtnText}>Save Payout Details</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Settlement History */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Settlement History</Text>
          <Text style={styles.sectionCount}>
            {payouts.length} record{payouts.length === 1 ? '' : 's'}
          </Text>
        </View>

        {payouts.length === 0 ? (
          <EmptyState
            icon="cash-outline"
            title="No payouts recorded yet"
            message="Completed merchant settlements will appear here automatically."
          />
        ) : isDesktop ? (
          <View style={[styles.tableCard, SHADOWS.card]}>
            <View style={styles.tableHeader}>
              <Text style={[styles.th, { flex: 1.2 }]}>Date</Text>
              <Text style={[styles.th, { flex: 1.4 }]}>Reference</Text>
              <Text style={[styles.th, { flex: 1 }]}>Status</Text>
              <Text style={[styles.th, { flex: 1, textAlign: 'right' }]}>Amount</Text>
            </View>
            {payouts.map((payout, idx) => {
              const statusMeta = getPayoutStatusMeta(payout.status || payout.payout_status);
              const refText =
                payout.reference_number ||
                payout.transaction_id ||
                payout.utr ||
                String(payout.id).slice(0, 12);
              const amount = payout.amount ?? payout.net_amount ?? payout.payout_amount ?? 0;

              return (
                <View
                  key={payout.id}
                  style={[
                    styles.tableRow,
                    idx < payouts.length - 1 && styles.rowBorder,
                  ]}
                >
                  <Text style={[styles.cellText, { flex: 1.2 }]}>
                    {formatDate(payout.paid_at || payout.created_at)}
                  </Text>
                  <Text style={[styles.cellRef, { flex: 1.4 }]} numberOfLines={1}>
                    {refText}
                  </Text>
                  <View style={{ flex: 1 }}>
                    <StatusPill
                      label={statusMeta.label}
                      bg={statusMeta.bg}
                      text={statusMeta.text}
                      border={statusMeta.border}
                      compact
                    />
                  </View>
                  <Text style={[styles.cellAmount, { flex: 1, textAlign: 'right' }]}>
                    {formatINR(amount)}
                  </Text>
                </View>
              );
            })}
          </View>
        ) : (
          <View style={styles.payoutList}>
            {payouts.map((payout) => {
              const statusMeta = getPayoutStatusMeta(payout.status || payout.payout_status);
              const refText =
                payout.reference_number ||
                payout.transaction_id ||
                payout.utr ||
                String(payout.id).slice(0, 12);
              const amount = payout.amount ?? payout.net_amount ?? payout.payout_amount ?? 0;

              return (
                <View key={payout.id} style={[styles.payoutCard, SHADOWS.card]}>
                  <View style={styles.payoutLeft}>
                    <Text style={styles.payoutAmount}>{formatINR(amount)}</Text>
                    <Text style={styles.payoutDate}>
                      {formatDate(payout.paid_at || payout.created_at)} · {refText}
                    </Text>
                  </View>
                  <StatusPill
                    label={statusMeta.label}
                    bg={statusMeta.bg}
                    text={statusMeta.text}
                    border={statusMeta.border}
                    compact
                  />
                </View>
              );
            })}
          </View>
        )}

        {/* Sign Out */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => setConfirmSignOut(true)}
          style={styles.signOutBtn}
        >
          <Ionicons name="log-out-outline" size={19} color={COLORS.danger} />
          <Text style={styles.signOutText}>Sign Out of QuicBe Merchant</Text>
        </TouchableOpacity>
      </View>

      <ConfirmModal
        visible={confirmSignOut}
        title="Sign Out"
        message="Are you sure you want to sign out of this merchant account?"
        confirmLabel="Sign Out"
        destructive
        onConfirm={() => {
          setConfirmSignOut(false);
          onSignOut();
        }}
        onCancel={() => setConfirmSignOut(false)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },
  content: {
    padding: 16,
    paddingBottom: 36,
  },
  contentDesktop: {
    padding: 24,
  },
  inner: {
    width: '100%',
    maxWidth: 1180,
    alignSelf: 'center',
  },
  gapBottom: {
    marginBottom: 14,
  },
  profileCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18,
    marginBottom: 16,
  },
  profileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  profileCopy: {
    flex: 1,
  },
  shopName: {
    fontSize: 19,
    fontWeight: '800',
    color: COLORS.text,
  },
  ownerMeta: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  profileFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  addressBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    minWidth: 200,
  },
  addressText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  editProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADII.md,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
    minHeight: 40,
  },
  editProfileText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
  },
  formsGrid: {
    gap: 14,
    marginBottom: 22,
  },
  formsGridDesktop: {
    flexDirection: 'row',
    gap: 16,
  },
  formCardHalf: {
    flex: 1,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  cardIcon: {
    width: 40,
    height: 40,
    borderRadius: RADII.md,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  cardSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  rowTwo: {
    flexDirection: 'row',
    gap: 10,
  },
  half: {
    flex: 1,
  },
  saveBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADII.md,
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textInverse,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  sectionCount: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  tableCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    marginBottom: 20,
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceAlt,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  th: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  cellText: {
    fontSize: 13,
    color: COLORS.text,
    fontWeight: '600',
  },
  cellRef: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  cellAmount: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.primary,
  },
  payoutList: {
    gap: 10,
    marginBottom: 20,
  },
  payoutCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.card,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
  },
  payoutLeft: {
    flex: 1,
    marginRight: 10,
  },
  payoutAmount: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.primary,
  },
  payoutDate: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.dangerBg,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    minHeight: 48,
    marginTop: 6,
  },
  signOutText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.danger,
  },
});
