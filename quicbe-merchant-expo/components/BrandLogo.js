import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme/colors';

const LOGO_SOURCE = require('../assets/logo.png');

export default function BrandLogo({
  size = 44,
  showWordmark = false,
  dark = true,
  subtitle = 'MERCHANT',
  style,
}) {
  const radius = Math.round(size * 0.24);
  return (
    <View style={[styles.row, style]}>
      <View
        style={[
          styles.iconFrame,
          {
            width: size,
            height: size,
            borderRadius: radius,
          },
        ]}
      >
        <Image
          source={LOGO_SOURCE}
          style={{ width: size * 1.06, height: size * 1.06 }}
          resizeMode="cover"
          accessibilityLabel="QuicBe Merchant logo"
        />
      </View>
      {showWordmark ? (
        <View style={styles.wordmark}>
          <View style={styles.brandRow}>
            <Text style={[styles.brandPrimary, { color: dark ? COLORS.textInverse : COLORS.primary }]}>
              Quic
            </Text>
            <Text style={styles.brandAccent}>Be</Text>
          </View>
          {subtitle ? (
            <Text
              style={[
                styles.subtitle,
                { color: dark ? COLORS.accent : COLORS.textSecondary },
              ]}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconFrame: {
    backgroundColor: COLORS.primary,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(245, 183, 0, 0.28)',
  },
  wordmark: {
    marginLeft: 12,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  brandPrimary: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  brandAccent: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.accent,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.6,
    marginTop: 1,
  },
});
