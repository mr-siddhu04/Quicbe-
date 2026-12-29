import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADII, SHADOWS } from '../theme/colors';
import FormField from './FormField';

const QUICK_REASONS = [
  'Item out of stock',
  'Store closing soon',
  'Unable to fulfil quantity',
  'Printer / equipment unavailable',
];

export default function CancelOrderModal({
  visible,
  orderNumber,
  loading = false,
  onConfirm,
  onClose,
}) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (visible) {
      setReason('');
      setError('');
    }
  }, [visible]);

  const handleSubmit = () => {
    const trimmed = reason.trim();
    if (!trimmed) {
      setError('Please provide a reason for rejecting or cancelling this order.');
      return;
    }
    onConfirm(trimmed);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.backdrop} onPress={loading ? undefined : onClose}>
        <Pressable style={[styles.card, SHADOWS.elevated]} onPress={(e) => e.stopPropagation()}>
          <View style={styles.header}>
            <View style={styles.titleWrap}>
              <Ionicons name="close-circle-outline" size={22} color={COLORS.danger} />
              <Text style={styles.title}>Reject / Cancel Order</Text>
            </View>
            <TouchableOpacity onPress={onClose} disabled={loading} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          {orderNumber ? (
            <Text style={styles.subtitle}>Order {orderNumber}</Text>
          ) : null}

          <Text style={styles.quickLabel}>Quick reasons</Text>
          <View style={styles.chipsWrap}>
            {QUICK_REASONS.map((item) => {
              const active = reason === item;
              return (
                <TouchableOpacity
                  key={item}
                  activeOpacity={0.75}
                  onPress={() => {
                    setReason(item);
                    setError('');
                  }}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {item}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <FormField
            label="Cancellation Reason"
            required
            multiline
            numberOfLines={3}
            value={reason}
            onChangeText={(text) => {
              setReason(text);
              if (error) setError('');
            }}
            placeholder="Describe why this order cannot be fulfilled"
            error={error}
          />

          <View style={styles.actions}>
            <TouchableOpacity
              activeOpacity={0.8}
              disabled={loading}
              onPress={onClose}
              style={styles.keepBtn}
            >
              <Text style={styles.keepText}>Keep Order</Text>
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.85}
              disabled={loading}
              onPress={handleSubmit}
              style={styles.cancelOrderBtn}
            >
              {loading ? (
                <ActivityIndicator size="small" color={COLORS.textInverse} />
              ) : (
                <Text style={styles.cancelOrderText}>Confirm Cancel</Text>
              )}
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: COLORS.backdrop,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: COLORS.card,
    borderRadius: RADII.xl,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subtitle: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginTop: 4,
    marginBottom: 14,
  },
  quickLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
    marginBottom: 8,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  chipActive: {
    backgroundColor: COLORS.dangerBg,
    borderColor: COLORS.dangerBorder,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  chipTextActive: {
    color: COLORS.danger,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 6,
  },
  keepBtn: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    minHeight: 44,
    justifyContent: 'center',
  },
  keepText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  cancelOrderBtn: {
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: RADII.md,
    backgroundColor: COLORS.danger,
    minHeight: 44,
    minWidth: 128,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelOrderText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textInverse,
  },
});
