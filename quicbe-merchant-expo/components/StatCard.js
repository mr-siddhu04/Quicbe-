import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADII, SHADOWS } from '../theme/colors';

export default function StatCard({
  label,
  value,
  subtitle,
  icon,
  iconBg = COLORS.primarySoft,
  iconColor = COLORS.primary,
  highlight = false,
  onPress,
  style,
}) {
  const Container = onPress ? TouchableOpacity : View;
  return (
    <Container
      activeOpacity={0.8}
      onPress={onPress}
      style={[
        styles.card,
        highlight && styles.cardHighlight,
        SHADOWS.card,
        style,
      ]}
    >
      <View style={styles.topRow}>
        <Text
          style={[styles.label, highlight && styles.labelHighlight]}
          numberOfLines={1}
        >
          {label}
        </Text>
        <View
          style={[
            styles.iconBox,
            { backgroundColor: highlight ? COLORS.whiteAlpha16 : iconBg },
          ]}
        >
          <Ionicons
            name={icon}
            size={18}
            color={highlight ? COLORS.accent : iconColor}
          />
        </View>
      </View>
      <Text
        style={[styles.value, highlight && styles.valueHighlight]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>
      {subtitle ? (
        <Text
          style={[styles.subtitle, highlight && styles.subtitleHighlight]}
          numberOfLines={1}
        >
          {subtitle}
        </Text>
      ) : null}
    </Container>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    minHeight: 112,
    justifyContent: 'space-between',
  },
  cardHighlight: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primaryLight,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    flex: 1,
    marginRight: 8,
  },
  labelHighlight: {
    color: COLORS.whiteAlpha70,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: -0.5,
  },
  valueHighlight: {
    color: COLORS.textInverse,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 4,
  },
  subtitleHighlight: {
    color: COLORS.accent,
    fontWeight: '600',
  },
});
