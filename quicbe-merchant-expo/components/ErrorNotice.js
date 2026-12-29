import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADII } from '../theme/colors';

export default function ErrorNotice({ message, type = 'error', onDismiss, style }) {
  if (!message) return null;

  const isSuccess = type === 'success';
  const isWarning = type === 'warning';
  const bg = isSuccess ? COLORS.successBg : isWarning ? COLORS.warningBg : COLORS.dangerBg;
  const border = isSuccess ? COLORS.successBorder : isWarning ? COLORS.warningBorder : COLORS.dangerBorder;
  const color = isSuccess ? COLORS.success : isWarning ? COLORS.warning : COLORS.danger;
  const icon = isSuccess
    ? 'checkmark-circle-outline'
    : isWarning
    ? 'warning-outline'
    : 'alert-circle-outline';

  return (
    <View style={[styles.box, { backgroundColor: bg, borderColor: border }, style]}>
      <Ionicons name={icon} size={18} color={color} style={styles.icon} />
      <Text style={[styles.text, { color }]}>{message}</Text>
      {onDismiss ? (
        <TouchableOpacity
          onPress={onDismiss}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityLabel="Dismiss message"
        >
          <Ionicons name="close" size={18} color={color} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADII.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  icon: {
    marginRight: 8,
  },
  text: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
    marginRight: 8,
  },
});
