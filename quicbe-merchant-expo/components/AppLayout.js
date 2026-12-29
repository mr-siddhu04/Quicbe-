import React from 'react';
import {
  Platform,
  SafeAreaView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, DESKTOP_BREAKPOINT, RADII, SHADOWS } from '../theme/colors';
import { formatBusinessType, getVerificationMeta } from '../utils/format';
import BrandLogo from './BrandLogo';
import StatusPill from './StatusPill';

const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', icon: 'grid-outline', activeIcon: 'grid' },
  { key: 'orders', label: 'Orders', icon: 'receipt-outline', activeIcon: 'receipt' },
  { key: 'products', label: 'Products', icon: 'pricetags-outline', activeIcon: 'pricetags' },
  { key: 'account', label: 'Account', icon: 'storefront-outline', activeIcon: 'storefront' },
];

export default function AppLayout({
  activeTab,
  onTabChange,
  merchant,
  newOrdersCount = 0,
  togglingStore = false,
  onToggleAcceptingOrders,
  onSignOut,
  children,
}) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= DESKTOP_BREAKPOINT;
  const isOnline = Boolean(merchant?.accepting_orders);
  const verificationMeta = getVerificationMeta(merchant);
  const currentTitle = NAV_ITEMS.find((item) => item.key === activeTab)?.label || 'Dashboard';

  if (isDesktop) {
    return (
      <View style={styles.desktopRoot}>
        {/* Persistent Deep Forest Green Left Sidebar */}
        <View style={styles.sidebar}>
          <View style={styles.sidebarBrand}>
            <BrandLogo size={42} showWordmark dark subtitle="MERCHANT" />
          </View>

          <View style={styles.sidebarStoreCard}>
            <Text style={styles.sidebarShopName} numberOfLines={1}>
              {merchant?.shop_name || 'Your Store'}
            </Text>
            <Text style={styles.sidebarShopType} numberOfLines={1}>
              {formatBusinessType(merchant?.business_type)}
            </Text>
            <View style={styles.sidebarToggleRow}>
              <View style={styles.statusDotRow}>
                <View
                  style={[
                    styles.statusDot,
                    { backgroundColor: isOnline ? COLORS.accent : '#8CA08D' },
                  ]}
                />
                <Text style={styles.sidebarToggleLabel}>
                  {isOnline ? 'Online' : 'Offline'}
                </Text>
              </View>
              <Switch
                value={isOnline}
                disabled={togglingStore}
                onValueChange={onToggleAcceptingOrders}
                trackColor={{ false: '#234D26', true: COLORS.accentDark }}
                thumbColor={isOnline ? COLORS.textInverse : '#C9D4C9'}
              />
            </View>
          </View>

          <View style={styles.sidebarNav}>
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.key;
              const badge = item.key === 'orders' ? newOrdersCount : 0;
              return (
                <TouchableOpacity
                  key={item.key}
                  activeOpacity={0.8}
                  onPress={() => onTabChange(item.key)}
                  style={[styles.sidebarItem, active && styles.sidebarItemActive]}
                >
                  <Ionicons
                    name={active ? item.activeIcon : item.icon}
                    size={20}
                    color={active ? COLORS.primary : COLORS.whiteAlpha70}
                  />
                  <Text style={[styles.sidebarItemLabel, active && styles.sidebarItemLabelActive]}>
                    {item.label}
                  </Text>
                  {badge > 0 ? (
                    <View style={[styles.badge, active && styles.badgeOnActive]}>
                      <Text style={[styles.badgeText, active && styles.badgeTextOnActive]}>
                        {badge > 99 ? '99+' : badge}
                      </Text>
                    </View>
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.sidebarFooter}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={onSignOut}
              style={styles.sidebarSignOut}
            >
              <Ionicons name="log-out-outline" size={19} color={COLORS.whiteAlpha70} />
              <Text style={styles.sidebarSignOutText}>Sign Out</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Main Content Area */}
        <View style={styles.desktopMain}>
          <View style={styles.desktopTopBar}>
            <View style={styles.desktopTopLeft}>
              <Text style={styles.desktopTitle}>{currentTitle}</Text>
              <StatusPill
                label={verificationMeta.label}
                bg={verificationMeta.bg}
                text={verificationMeta.text}
                border={verificationMeta.border}
                icon={verificationMeta.icon}
                compact
              />
            </View>
            <View style={styles.desktopTopRight}>
              <StatusPill
                label={isOnline ? 'Accepting Orders' : 'Store Offline'}
                bg={isOnline ? COLORS.successBg : COLORS.neutralBg}
                text={isOnline ? COLORS.success : COLORS.neutral}
                border={isOnline ? COLORS.successBorder : COLORS.neutralBorder}
                icon={isOnline ? 'radio-button-on' : 'radio-button-off'}
              />
            </View>
          </View>
          <View style={styles.desktopContent}>{children}</View>
        </View>
      </View>
    );
  }

  // Mobile Layout (Android / iOS / Narrow Web)
  return (
    <SafeAreaView style={styles.mobileRoot}>
      <View style={styles.mobileHeader}>
        <View style={styles.mobileHeaderLeft}>
          <BrandLogo size={36} />
          <View style={styles.mobileHeaderMeta}>
            <Text style={styles.mobileShopName} numberOfLines={1}>
              {merchant?.shop_name || 'QuicBe Merchant'}
            </Text>
            <Text style={styles.mobileSubtext} numberOfLines={1}>
              {formatBusinessType(merchant?.business_type)}
            </Text>
          </View>
        </View>
        <View style={styles.mobileSwitchWrap}>
          <Text
            style={[
              styles.mobileSwitchLabel,
              { color: isOnline ? COLORS.accent : COLORS.whiteAlpha70 },
            ]}
          >
            {isOnline ? 'OPEN' : 'OFF'}
          </Text>
          <Switch
            value={isOnline}
            disabled={togglingStore}
            onValueChange={onToggleAcceptingOrders}
            trackColor={{ false: '#234D26', true: COLORS.accentDark }}
            thumbColor={COLORS.card}
          />
        </View>
      </View>

      <View style={styles.mobileContent}>{children}</View>

      <View style={[styles.bottomBar, SHADOWS.card]}>
        {NAV_ITEMS.map((item) => {
          const active = activeTab === item.key;
          const badge = item.key === 'orders' ? newOrdersCount : 0;
          return (
            <TouchableOpacity
              key={item.key}
              activeOpacity={0.8}
              onPress={() => onTabChange(item.key)}
              style={styles.bottomTab}
            >
              {active ? <View style={styles.bottomIndicator} /> : null}
              <View style={styles.iconWrap}>
                <Ionicons
                  name={active ? item.activeIcon : item.icon}
                  size={22}
                  color={active ? COLORS.primary : COLORS.textMuted}
                />
                {badge > 0 ? (
                  <View style={styles.mobileBadge}>
                    <Text style={styles.mobileBadgeText}>
                      {badge > 9 ? '9+' : badge}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text style={[styles.bottomLabel, active && styles.bottomLabelActive]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  // Desktop
  desktopRoot: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
  },
  sidebar: {
    width: 248,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 20,
    justifyContent: 'space-between',
    borderRightWidth: 1,
    borderRightColor: COLORS.primaryLight,
  },
  sidebarBrand: {
    paddingHorizontal: 4,
    marginBottom: 20,
  },
  sidebarStoreCard: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADII.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.whiteAlpha16,
    marginBottom: 18,
  },
  sidebarShopName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textInverse,
  },
  sidebarShopType: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.accent,
    marginTop: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  sidebarToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.whiteAlpha10,
  },
  statusDotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  sidebarToggleLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textInverse,
  },
  sidebarNav: {
    flex: 1,
    gap: 6,
  },
  sidebarItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: RADII.md,
    gap: 12,
  },
  sidebarItemActive: {
    backgroundColor: COLORS.accent,
  },
  sidebarItemLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.whiteAlpha70,
  },
  sidebarItemLabelActive: {
    color: COLORS.primary,
    fontWeight: '800',
  },
  badge: {
    backgroundColor: COLORS.accent,
    borderRadius: RADII.pill,
    paddingHorizontal: 7,
    paddingVertical: 2,
    minWidth: 22,
    alignItems: 'center',
  },
  badgeOnActive: {
    backgroundColor: COLORS.primary,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
  },
  badgeTextOnActive: {
    color: COLORS.textInverse,
  },
  sidebarFooter: {
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: COLORS.whiteAlpha10,
  },
  sidebarSignOut: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: RADII.md,
    backgroundColor: COLORS.whiteAlpha10,
  },
  sidebarSignOutText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.whiteAlpha70,
  },
  desktopMain: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },
  desktopTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.card,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  desktopTopLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  desktopTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: -0.3,
  },
  desktopTopRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  desktopContent: {
    flex: 1,
  },

  // Mobile
  mobileRoot: {
    flex: 1,
    backgroundColor: COLORS.primary,
  },
  mobileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingTop: Platform.OS === 'android' ? 14 : 10,
  },
  mobileHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  mobileHeaderMeta: {
    marginLeft: 10,
    flex: 1,
  },
  mobileShopName: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textInverse,
  },
  mobileSubtext: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.accent,
    marginTop: 1,
  },
  mobileSwitchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADII.pill,
    paddingLeft: 10,
    paddingRight: 4,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: COLORS.whiteAlpha16,
  },
  mobileSwitchLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  mobileContent: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },
  bottomBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingBottom: Platform.OS === 'ios' ? 4 : 6,
    paddingTop: 6,
  },
  bottomTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
    position: 'relative',
  },
  bottomIndicator: {
    position: 'absolute',
    top: -6,
    width: 32,
    height: 3,
    borderRadius: 2,
    backgroundColor: COLORS.accent,
  },
  iconWrap: {
    position: 'relative',
  },
  mobileBadge: {
    position: 'absolute',
    top: -5,
    right: -10,
    backgroundColor: COLORS.accent,
    borderRadius: 9,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: COLORS.card,
  },
  mobileBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.primary,
  },
  bottomLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
    marginTop: 2,
  },
  bottomLabelActive: {
    color: COLORS.primary,
    fontWeight: '800',
  },
});
