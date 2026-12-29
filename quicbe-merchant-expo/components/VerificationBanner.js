import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADII } from '../theme/colors';

export default function VerificationBanner({ merchant, onEditDetails, style }) {
  if (!merchant) return null;
  const status = String(merchant.verification_status || '').toLowerCase();
  const isVerified = merchant.is_verified === true || status === 'approved' || status === 'verified';
  if (isVerified) return null;

  const isRejected = status === 'rejected';

  return (
    <View
      style={[
        styles.banner,
        isRejected ? styles.bannerRejected : styles.bannerPending,
        style,
      ]}
    >
      <View
        style={[
          styles.iconBox,
          { backgroundColor: isRejected ? COLORS.dangerBg : COLORS.card },
        ]}
      >
        <Ionicons
          name={isRejected ? 'alert-circle-outline' : 'time-outline'}
          size={22}
          color={isRejected ? COLORS.danger : COLORS.accentText}
        />
      </View>
      <View style={styles.content}>
        <Text
          style={[
            styles.title,
            { color: isRejected ? COLORS.danger : COLORS.accentText },
          ]}
        >
          {isRejected ? 'Verification Requires Updates' : 'Verification Pending'}
        </Text>
        <Text style={styles.message}>
          {isRejected
            ? 'Please review your shop and compliance details, update any missing information, and resubmit.'
            : 'Your shop profile has been submitted and is awaiting verification. You can review or edit your details anytime.'}
        </Text>
      </View>
      {onEditDetails ? (
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={onEditDetails}
          style={[styles.editBtn, isRejected && styles.editBtnRejected]}
        >
          <Text style={[styles.editText, isRejected && styles.editTextRejected]}>
            Edit Details
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    borderRadius: RADII.lg,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  bannerPending: {
    backgroundColor: COLORS.accentSoft,
    borderColor: COLORS.warningBorder,
  },
  bannerRejected: {
    backgroundColor: COLORS.dangerBg,
    borderColor: COLORS.dangerBorder,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    minWidth: 180,
  },
  title: {
    fontSize: 14,
    fontWeight: '800',
  },
  message: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 17,
    marginTop: 2,
  },
  editBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADII.md,
    minHeight: 40,
    justifyContent: 'center',
  },
  editBtnRejected: {
    backgroundColor: COLORS.danger,
  },
  editText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textInverse,
  },
  editTextRejected: {
    color: COLORS.textInverse,
  },
});
