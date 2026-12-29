import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADII } from '../theme/colors';

export default function StatusPill({
  label,
  bg = COLORS.neutralBg,
  text = COLORS.neutral,
  border = COLORS.neutralBorder,
  icon,
  compact = false,
  style,
}) {
  return (
    <View
      style={[
        styles.pill,
        compact && styles.pillCompact,
        { backgroundColor: bg, borderColor: border },
        style,
      ]}
    >
      {icon ? (
        <Ionicons
          name={icon}
          size={compact ? 11 : 13}
          color={text}
          style={styles.icon}
        />
      ) : null}
      <Text
        style={[
          styles.label,
          compact && styles.labelCompact,
          { color: text },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.pill,
    borderWidth: 1,
  },
  pillCompact: {
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  icon: {
    marginRight: 4,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  labelCompact: {
    fontSize: 11,
  },
});
