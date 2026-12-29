import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../config/supabase';
import { COLORS, DESKTOP_BREAKPOINT, RADII, SHADOWS } from '../theme/colors';
import { BUSINESS_TYPES, toNullableText } from '../utils/format';
import BrandLogo from '../components/BrandLogo';
import ErrorNotice from '../components/ErrorNotice';
import FormField from '../components/FormField';
import OptionPicker from '../components/OptionPicker';

const STEPS = [
  { num: 1, title: 'Shop Details', subtitle: 'Store identity & zone' },
  { num: 2, title: 'Compliance', subtitle: 'Tax & licences' },
  { num: 3, title: 'Payouts', subtitle: 'Bank & UPI details' },
];

export default function OnboardingScreen({
  session,
  existingMerchant = null,
  onCompleted,
  onCancel,
  onSignOut,
}) {
  const isEditing = Boolean(existingMerchant?.id);
  const { width } = useWindowDimensions();
  const isDesktop = width >= DESKTOP_BREAKPOINT;

  const [step, setStep] = useState(1);
  const [zones, setZones] = useState([]);
  const [zonesLoading, setZonesLoading] = useState(true);
  const [zonesError, setZonesError] = useState('');

  // Step 1: Shop Details
  const [shopName, setShopName] = useState(existingMerchant?.shop_name || '');
  const [ownerName, setOwnerName] = useState(existingMerchant?.owner_name || '');
  const [phone, setPhone] = useState(existingMerchant?.phone || '');
  const [businessType, setBusinessType] = useState(
    existingMerchant?.business_type || 'grocery'
  );
  const [serviceZoneId, setServiceZoneId] = useState(
    existingMerchant?.service_zone_id || ''
  );
  const [address, setAddress] = useState(existingMerchant?.address || '');
  const [city, setCity] = useState(existingMerchant?.city || '');
  const [pincode, setPincode] = useState(existingMerchant?.pincode || '');
  const [timings, setTimings] = useState(existingMerchant?.timings || '');

  // Step 2: Compliance
  const [gstNumber, setGstNumber] = useState(existingMerchant?.gst_number || '');
  const [panCard, setPanCard] = useState(existingMerchant?.pan_card || '');
  const [fssaiLicense, setFssaiLicense] = useState(
    existingMerchant?.fssai_license || ''
  );
  const [drugLicenseNumber, setDrugLicenseNumber] = useState(
    existingMerchant?.drug_license_number || ''
  );

  // Step 3: Payouts
  const [bankName, setBankName] = useState(existingMerchant?.bank_name || '');
  const [bankAccountNumber, setBankAccountNumber] = useState(
    existingMerchant?.bank_account_number || ''
  );
  const [ifscCode, setIfscCode] = useState(existingMerchant?.ifsc_code || '');
  const [upiId, setUpiId] = useState(existingMerchant?.upi_id || '');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadZones = async () => {
      setZonesLoading(true);
      setZonesError('');
      try {
        const { data, error: fetchError } = await supabase
          .from('service_zones')
          .select('*')
          .eq('is_active', true)
          .order('name', { ascending: true });

        if (!active) return;
        if (fetchError) {
          // Retry without ordering in case the column name differs
          const fallbackRes = await supabase
            .from('service_zones')
            .select('*')
            .eq('is_active', true);
          if (!active) return;
          if (fallbackRes.error) {
            setZonesError(fallbackRes.error.message || 'Unable to load service zones.');
          } else {
            setZones(fallbackRes.data || []);
          }
        } else {
          setZones(data || []);
        }
      } catch (err) {
        if (active) {
          setZonesError(err?.message || 'Unable to fetch active service zones.');
        }
      } finally {
        if (active) setZonesLoading(false);
      }
    };
    loadZones();
    return () => {
      active = false;
    };
  }, []);

  const zoneOptions = zones.map((z) => {
    const zoneLabel = z.name || z.zone_name || z.title || String(z.id);
    const metaParts = [z.city, z.pincode].filter(Boolean);
    return {
      value: z.id,
      label: zoneLabel,
      description: metaParts.length > 0 ? metaParts.join(' · ') : undefined,
      icon: 'location-outline',
    };
  });

  const validateStep = (targetStep) => {
    setError('');
    if (targetStep === 1) {
      if (!shopName.trim()) return 'Shop name is required.';
      if (!ownerName.trim()) return 'Owner name is required.';
      if (!phone.trim() || phone.replace(/\D/g, '').length < 10) {
        return 'Enter a valid 10-digit phone number.';
      }
      if (!businessType) return 'Please select a business type.';
      if (zones.length > 0 && !serviceZoneId) {
        return 'Please select an active service zone.';
      }
      if (!address.trim()) return 'Store address is required.';
      if (!city.trim()) return 'City is required.';
      if (!pincode.trim() || pincode.replace(/\D/g, '').length < 5) {
        return 'Enter a valid pincode.';
      }
      if (!timings.trim()) return 'Operating timings are required.';
    }
    if (targetStep === 2) {
      if (gstNumber.trim() && gstNumber.trim().length < 15) {
        return 'GST number must be 15 characters if provided.';
      }
      if (panCard.trim() && panCard.trim().length < 10) {
        return 'PAN card number must be 10 characters if provided.';
      }
      if (businessType === 'pharmacy' && !drugLicenseNumber.trim()) {
        return 'Drug licence number is required for Pharmacy stores.';
      }
    }
    if (targetStep === 3) {
      const hasBank =
        bankName.trim() || bankAccountNumber.trim() || ifscCode.trim();
      if (hasBank) {
        if (!bankName.trim() || !bankAccountNumber.trim() || !ifscCode.trim()) {
          return 'Complete bank name, account number, and IFSC code together.';
        }
      }
      if (!hasBank && !upiId.trim()) {
        return 'Provide either bank account details or a UPI ID for payouts.';
      }
    }
    return '';
  };

  const handleNext = () => {
    const validationErr = validateStep(step);
    if (validationErr) {
      setError(validationErr);
      return;
    }
    setStep((prev) => Math.min(3, prev + 1));
  };

  const handleSubmit = async () => {
    const validationErr = validateStep(3);
    if (validationErr) {
      setError(validationErr);
      return;
    }

    setSaving(true);
    setError('');
    try {
      const payload = {
        shop_name: shopName.trim(),
        owner_name: ownerName.trim(),
        phone: phone.trim(),
        email: existingMerchant?.email || session?.user?.email || null,
        business_type: businessType,
        service_zone_id: serviceZoneId || null,
        address: address.trim(),
        city: city.trim(),
        pincode: pincode.trim(),
        timings: timings.trim(),
        gst_number: toNullableText(gstNumber.toUpperCase()),
        pan_card: toNullableText(panCard.toUpperCase()),
        fssai_license: toNullableText(fssaiLicense),
        drug_license_number: toNullableText(drugLicenseNumber),
        bank_name: toNullableText(bankName),
        bank_account_number: toNullableText(bankAccountNumber),
        ifsc_code: toNullableText(ifscCode.toUpperCase()),
        upi_id: toNullableText(upiId),
      };

      let result;
      if (isEditing) {
        result = await supabase
          .from('merchants')
          .update(payload)
          .eq('id', existingMerchant.id)
          .eq('owner_user_id', session.user.id)
          .select()
          .single();
      } else {
        result = await supabase
          .from('merchants')
          .insert({
            ...payload,
            owner_user_id: session.user.id,
            verification_status: 'pending',
            is_verified: false,
            accepting_orders: false,
          })
          .select()
          .single();
      }

      if (result.error) {
        setError(result.error.message || 'Could not save your shop details.');
      } else if (result.data) {
        onCompleted(result.data);
      }
    } catch (err) {
      setError(err?.message || 'Unexpected error while saving merchant profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.root}>
      {/* Header */}
      <View style={styles.header}>
        <BrandLogo
          size={36}
          showWordmark
          dark
          subtitle={isEditing ? 'EDIT SHOP' : 'ONBOARDING'}
        />
        <View style={styles.headerActions}>
          {isEditing && onCancel ? (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={onCancel}
              style={styles.headerGhostBtn}
            >
              <Text style={styles.headerGhostText}>Back</Text>
            </TouchableOpacity>
          ) : null}
          {!isEditing && onSignOut ? (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={onSignOut}
              style={styles.headerGhostBtn}
            >
              <Ionicons name="log-out-outline" size={16} color={COLORS.whiteAlpha70} />
              <Text style={styles.headerGhostText}>Sign Out</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.container}>
            {/* Heading */}
            <View style={styles.titleBlock}>
              <Text style={styles.pageTitle}>
                {isEditing ? 'Update Shop & Compliance Details' : 'Set up your QuicBe store'}
              </Text>
              <Text style={styles.pageSubtitle}>
                {isEditing
                  ? 'Changes are saved directly to your live merchant record.'
                  : 'Complete these 3 steps to submit your shop for verification.'}
              </Text>
            </View>

            {/* Stepper */}
            <View style={styles.stepperCard}>
              {STEPS.map((item, idx) => {
                const done = step > item.num;
                const active = step === item.num;
                return (
                  <React.Fragment key={item.num}>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => {
                        if (isEditing || item.num <= step) {
                          setError('');
                          setStep(item.num);
                        }
                      }}
                      style={styles.stepItem}
                    >
                      <View
                        style={[
                          styles.stepCircle,
                          active && styles.stepCircleActive,
                          done && styles.stepCircleDone,
                        ]}
                      >
                        {done ? (
                          <Ionicons name="checkmark" size={16} color={COLORS.textInverse} />
                        ) : (
                          <Text
                            style={[
                              styles.stepNum,
                              (active || done) && styles.stepNumActive,
                            ]}
                          >
                            {item.num}
                          </Text>
                        )}
                      </View>
                      <View style={styles.stepCopy}>
                        <Text
                          style={[
                            styles.stepTitle,
                            active && styles.stepTitleActive,
                          ]}
                          numberOfLines={1}
                        >
                          {item.title}
                        </Text>
                        {isDesktop ? (
                          <Text style={styles.stepSub} numberOfLines={1}>
                            {item.subtitle}
                          </Text>
                        ) : null}
                      </View>
                    </TouchableOpacity>
                    {idx < STEPS.length - 1 ? (
                      <View
                        style={[
                          styles.stepLine,
                          step > item.num && styles.stepLineDone,
                        ]}
                      />
                    ) : null}
                  </React.Fragment>
                );
              })}
            </View>

            {/* Form Card */}
            <View style={[styles.card, SHADOWS.card]}>
              <ErrorNotice message={error} onDismiss={() => setError('')} style={styles.notice} />

              {step === 1 ? (
                <View>
                  <Text style={styles.sectionHeading}>Step 1 · Shop Details</Text>
                  <Text style={styles.sectionDesc}>
                    Tell customers and riders where your store is located and what you sell.
                  </Text>

                  <View style={isDesktop ? styles.gridRow : undefined}>
                    <FormField
                      label="Shop Name"
                      required
                      leftIcon="storefront-outline"
                      value={shopName}
                      onChangeText={setShopName}
                      placeholder="Enter your store name"
                      style={isDesktop ? styles.half : undefined}
                    />
                    <FormField
                      label="Owner Name"
                      required
                      leftIcon="person-outline"
                      value={ownerName}
                      onChangeText={setOwnerName}
                      placeholder="Full legal name"
                      style={isDesktop ? styles.half : undefined}
                    />
                  </View>

                  <View style={isDesktop ? styles.gridRow : undefined}>
                    <FormField
                      label="Phone Number"
                      required
                      leftIcon="call-outline"
                      keyboardType="phone-pad"
                      value={phone}
                      onChangeText={setPhone}
                      placeholder="10-digit mobile number"
                      style={isDesktop ? styles.half : undefined}
                    />
                    <FormField
                      label="Store Timings"
                      required
                      leftIcon="time-outline"
                      value={timings}
                      onChangeText={setTimings}
                      placeholder="e.g. 09:00 AM - 09:00 PM"
                      style={isDesktop ? styles.half : undefined}
                    />
                  </View>

                  <Text style={styles.fieldLabel}>
                    Business Type <Text style={styles.req}>*</Text>
                  </Text>
                  <View style={styles.typeGrid}>
                    {BUSINESS_TYPES.map((type) => {
                      const active = businessType === type.value;
                      return (
                        <TouchableOpacity
                          key={type.value}
                          activeOpacity={0.8}
                          onPress={() => {
                            setBusinessType(type.value);
                            setError('');
                          }}
                          style={[
                            styles.typeCard,
                            isDesktop && styles.typeCardDesktop,
                            active && styles.typeCardActive,
                          ]}
                        >
                          <View
                            style={[
                              styles.typeIconBox,
                              active && styles.typeIconBoxActive,
                            ]}
                          >
                            <Ionicons
                              name={type.icon}
                              size={18}
                              color={active ? COLORS.primary : COLORS.textSecondary}
                            />
                          </View>
                          <View style={styles.typeCopy}>
                            <Text
                              style={[
                                styles.typeLabel,
                                active && styles.typeLabelActive,
                              ]}
                            >
                              {type.label}
                            </Text>
                            <Text style={styles.typeDesc} numberOfLines={2}>
                              {type.description}
                            </Text>
                          </View>
                          <Ionicons
                            name={active ? 'checkmark-circle' : 'ellipse-outline'}
                            size={20}
                            color={active ? COLORS.primary : COLORS.borderStrong}
                          />
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <OptionPicker
                    label="Service Zone"
                    required={zones.length > 0}
                    optional={zones.length === 0}
                    value={serviceZoneId}
                    options={zoneOptions}
                    onSelect={setServiceZoneId}
                    placeholder={
                      zonesLoading
                        ? 'Loading active service zones...'
                        : 'Select your service zone'
                    }
                    emptyText={
                      zonesError || 'No active service zones are configured yet.'
                    }
                    helper={
                      zonesError
                        ? `Could not load zones: ${zonesError}`
                        : 'Loaded live from active service zones.'
                    }
                  />

                  <FormField
                    label="Full Street Address"
                    required
                    multiline
                    numberOfLines={2}
                    value={address}
                    onChangeText={setAddress}
                    placeholder="Shop number, building, street, landmark"
                  />

                  <View style={styles.gridRow}>
                    <FormField
                      label="City"
                      required
                      value={city}
                      onChangeText={setCity}
                      placeholder="Enter city"
                      style={styles.half}
                    />
                    <FormField
                      label="Pincode"
                      required
                      keyboardType="number-pad"
                      value={pincode}
                      onChangeText={(v) => setPincode(v.replace(/[^0-9]/g, ''))}
                      placeholder="Postal code"
                      style={styles.half}
                    />
                  </View>
                </View>
              ) : null}

              {step === 2 ? (
                <View>
                  <Text style={styles.sectionHeading}>Step 2 · Compliance & Licences</Text>
                  <Text style={styles.sectionDesc}>
                    Provide your tax registration and any category-specific licences for faster approval.
                  </Text>

                  <View style={isDesktop ? styles.gridRow : undefined}>
                    <FormField
                      label="GST Number"
                      optional
                      autoCapitalize="characters"
                      leftIcon="document-text-outline"
                      value={gstNumber}
                      onChangeText={(v) => setGstNumber(v.toUpperCase())}
                      placeholder="15-character GSTIN"
                      style={isDesktop ? styles.half : undefined}
                    />
                    <FormField
                      label="PAN Card"
                      optional
                      autoCapitalize="characters"
                      leftIcon="card-outline"
                      value={panCard}
                      onChangeText={(v) => setPanCard(v.toUpperCase())}
                      placeholder="10-character PAN"
                      style={isDesktop ? styles.half : undefined}
                    />
                  </View>

                  <View style={isDesktop ? styles.gridRow : undefined}>
                    <FormField
                      label="FSSAI Licence"
                      optional
                      keyboardType="number-pad"
                      leftIcon="shield-checkmark-outline"
                      value={fssaiLicense}
                      onChangeText={setFssaiLicense}
                      placeholder="Food safety licence number"
                      helper="Recommended if selling packaged food or beverages."
                      style={isDesktop ? styles.half : undefined}
                    />
                    <FormField
                      label="Drug Licence Number"
                      required={businessType === 'pharmacy'}
                      optional={businessType !== 'pharmacy'}
                      autoCapitalize="characters"
                      leftIcon="medkit-outline"
                      value={drugLicenseNumber}
                      onChangeText={(v) => setDrugLicenseNumber(v.toUpperCase())}
                      placeholder="Pharmacy licence number"
                      helper={
                        businessType === 'pharmacy'
                          ? 'Mandatory for Pharmacy stores.'
                          : 'Only needed if selling medicines.'
                      }
                      style={isDesktop ? styles.half : undefined}
                    />
                  </View>
                </View>
              ) : null}

              {step === 3 ? (
                <View>
                  <Text style={styles.sectionHeading}>Step 3 · Bank & Payout Details</Text>
                  <Text style={styles.sectionDesc}>
                    Configure where your order settlements should be transferred.
                  </Text>

                  <View style={isDesktop ? styles.gridRow : undefined}>
                    <FormField
                      label="Bank Name"
                      leftIcon="business-outline"
                      value={bankName}
                      onChangeText={setBankName}
                      placeholder="Bank name"
                      style={isDesktop ? styles.half : undefined}
                    />
                    <FormField
                      label="IFSC Code"
                      autoCapitalize="characters"
                      leftIcon="code-outline"
                      value={ifscCode}
                      onChangeText={(v) => setIfscCode(v.toUpperCase())}
                      placeholder="11-character IFSC"
                      style={isDesktop ? styles.half : undefined}
                    />
                  </View>

                  <FormField
                    label="Bank Account Number"
                    keyboardType="number-pad"
                    leftIcon="wallet-outline"
                    value={bankAccountNumber}
                    onChangeText={(v) => setBankAccountNumber(v.replace(/[^0-9]/g, ''))}
                    placeholder="Account number"
                  />

                  <FormField
                    label="UPI ID"
                    optional
                    autoCapitalize="none"
                    leftIcon="at-outline"
                    value={upiId}
                    onChangeText={setUpiId}
                    placeholder="store@upi"
                    helper="You can provide a bank account, a UPI ID, or both."
                  />

                  {!isEditing ? (
                    <View style={styles.submitInfoBox}>
                      <Ionicons name="time-outline" size={18} color={COLORS.accentText} />
                      <Text style={styles.submitInfoText}>
                        Your store will be saved with status{' '}
                        <Text style={styles.bold}>pending</Text> for verification. You can review or edit your details anytime from the dashboard.
                      </Text>
                    </View>
                  ) : null}
                </View>
              ) : null}

              {/* Footer Actions */}
              <View style={styles.actionsRow}>
                {step > 1 ? (
                  <TouchableOpacity
                    activeOpacity={0.8}
                    disabled={saving}
                    onPress={() => {
                      setError('');
                      setStep((prev) => prev - 1);
                    }}
                    style={styles.backBtn}
                  >
                    <Ionicons name="arrow-back" size={17} color={COLORS.textSecondary} />
                    <Text style={styles.backBtnText}>Previous</Text>
                  </TouchableOpacity>
                ) : (
                  <View />
                )}

                {step < 3 ? (
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={handleNext}
                    style={styles.nextBtn}
                  >
                    <Text style={styles.nextBtnText}>Continue</Text>
                    <Ionicons name="arrow-forward" size={17} color={COLORS.accent} />
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    activeOpacity={0.85}
                    disabled={saving}
                    onPress={handleSubmit}
                    style={styles.nextBtn}
                  >
                    {saving ? (
                      <ActivityIndicator size="small" color={COLORS.textInverse} />
                    ) : (
                      <>
                        <Ionicons name="checkmark-circle-outline" size={18} color={COLORS.accent} />
                        <Text style={styles.nextBtnText}>
                          {isEditing ? 'Save Changes' : 'Submit for Verification'}
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  root: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerGhostBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADII.md,
    backgroundColor: COLORS.whiteAlpha10,
  },
  headerGhostText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textInverse,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
    alignItems: 'center',
  },
  container: {
    width: '100%',
    maxWidth: 780,
  },
  titleBlock: {
    marginBottom: 18,
    marginTop: 4,
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: -0.4,
  },
  pageSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 4,
    lineHeight: 19,
  },
  stepperCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 16,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  stepCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accentDark,
  },
  stepCircleDone: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  stepNum: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  stepNumActive: {
    color: COLORS.primary,
  },
  stepCopy: {
    flexShrink: 1,
  },
  stepTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  stepTitleActive: {
    color: COLORS.primary,
    fontWeight: '800',
  },
  stepSub: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  stepLine: {
    flex: 1,
    height: 2,
    backgroundColor: COLORS.border,
    marginHorizontal: 8,
  },
  stepLineDone: {
    backgroundColor: COLORS.primary,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADII.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
  },
  notice: {
    marginBottom: 14,
  },
  sectionHeading: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
  },
  sectionDesc: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 4,
    marginBottom: 18,
    lineHeight: 19,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 12,
  },
  half: {
    flex: 1,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 8,
  },
  req: {
    color: COLORS.danger,
  },
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 16,
  },
  typeCard: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: RADII.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  typeCardDesktop: {
    width: '48.8%',
  },
  typeCardActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  typeIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: COLORS.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  typeIconBoxActive: {
    backgroundColor: COLORS.accentSoft,
    borderColor: COLORS.warningBorder,
  },
  typeCopy: {
    flex: 1,
  },
  typeLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  typeLabelActive: {
    color: COLORS.primary,
  },
  typeDesc: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
    lineHeight: 15,
  },
  submitInfoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: COLORS.accentSoft,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.warningBorder,
    padding: 12,
    marginTop: 4,
  },
  submitInfoText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.accentText,
    lineHeight: 18,
  },
  bold: {
    fontWeight: '800',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 12,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.card,
    minHeight: 46,
  },
  backBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  nextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: RADII.md,
    backgroundColor: COLORS.primary,
    minHeight: 46,
    minWidth: 140,
    justifyContent: 'center',
  },
  nextBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textInverse,
  },
});
