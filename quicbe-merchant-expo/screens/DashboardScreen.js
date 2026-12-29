import React from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, DESKTOP_BREAKPOINT, RADII, SHADOWS } from '../theme/colors';
import {
  formatDateTime,
  formatINR,
  getOrderBucket,
  getOrderStatusMeta,
  isPrintingMerchant,
} from '../utils/format';
import EmptyState from '../components/EmptyState';
import ErrorNotice from '../components/ErrorNotice';
import StatCard from '../components/StatCard';
import StatusPill from '../components/StatusPill';
import VerificationBanner from '../components/VerificationBanner';

export default function DashboardScreen({
  merchant,
  printingCentre,
  orders = [],
  products = [],
  refreshing = false,
  togglingStore = false,
  error = '',
  onDismissError,
  onRefresh,
  onToggleAcceptingOrders,
  onEditDetails,
  onOpenAddProduct,
  onNavigateOrders,
  onNavigatePrintRates,
  onAcceptOrder,
  acceptingOrderId = null,
}) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= DESKTOP_BREAKPOINT;

  const isOnline = Boolean(merchant?.accepting_orders);
  const incomingOrders = orders.filter((o) => getOrderBucket(o.order_status) === 'new');
  const preparingCount = orders.filter((o) => getOrderBucket(o.order_status) === 'preparing').length;
  const activeProductsCount = products.filter((p) => p.is_available !== false).length;
  const lowStockCount = products.filter((p) => {
    const qty = Number(p.stock);
    const threshold = Number(p.low_stock_threshold ?? 5);
    return Number.isFinite(qty) && qty <= threshold;
  }).length;
  const hasPrinting = isPrintingMerchant(merchant, printingCentre);

  const statCardStyle = isDesktop ? styles.statDesktop : styles.statMobile;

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
        <ErrorNotice message={error} onDismiss={onDismissError} style={styles.gapBottom} />

        <VerificationBanner
          merchant={merchant}
          onEditDetails={onEditDetails}
          style={styles.gapBottom}
        />

        {/* Prominent Accepting Orders Toggle Card */}
        <View style={[styles.toggleCard, isOnline ? styles.toggleCardOnline : styles.toggleCardOffline, SHADOWS.card]}>
          <View style={styles.toggleLeft}>
            <View
              style={[
                styles.liveCircle,
                { backgroundColor: isOnline ? COLORS.accent : COLORS.neutralBorder },
              ]}
            >
              <Ionicons
                name={isOnline ? 'flash' : 'pause'}
                size={22}
                color={isOnline ? COLORS.primary : COLORS.neutral}
              />
            </View>
            <View style={styles.toggleCopy}>
              <Text style={[styles.toggleTitle, isOnline && styles.textWhite]}>
                {isOnline ? 'Accepting Orders' : 'Store is Currently Offline'}
              </Text>
              <Text style={[styles.toggleSub, isOnline && styles.textWhiteMuted]}>
                {isOnline
                  ? 'Customers can place orders and print jobs right now.'
                  : 'Turn this switch on to appear live and receive new orders.'}
              </Text>
            </View>
          </View>
          <View style={styles.toggleRight}>
            {togglingStore ? (
              <ActivityIndicator
                size="small"
                color={isOnline ? COLORS.accent : COLORS.primary}
                style={styles.toggleLoader}
              />
            ) : null}
            <Switch
              value={isOnline}
              disabled={togglingStore}
              onValueChange={onToggleAcceptingOrders}
              trackColor={{ false: COLORS.borderStrong, true: COLORS.accentDark }}
              thumbColor={COLORS.card}
            />
          </View>
        </View>

        {/* 4 KPI Stat Cards */}
        <View style={styles.statsGrid}>
          <StatCard
            label="Today's Sales"
            value={formatINR(merchant?.today_sales || 0)}
            subtitle="Live store metric"
            icon="today-outline"
            highlight
            style={statCardStyle}
          />
          <StatCard
            label="Total Earnings"
            value={formatINR(merchant?.total_earnings || 0)}
            subtitle="Cumulative revenue"
            icon="wallet-outline"
            iconBg={COLORS.accentSoft}
            iconColor={COLORS.accentText}
            style={statCardStyle}
          />
          <StatCard
            label="New Orders"
            value={String(incomingOrders.length)}
            subtitle={`${preparingCount} preparing`}
            icon="notifications-outline"
            iconBg={COLORS.warningBg}
            iconColor={COLORS.warning}
            onPress={onNavigateOrders}
            style={statCardStyle}
          />
          <StatCard
            label="Active Products"
            value={String(activeProductsCount)}
            subtitle={
              lowStockCount > 0
                ? `${lowStockCount} low stock`
                : `${products.length} total listed`
            }
            icon="pricetags-outline"
            iconBg={COLORS.primarySoft}
            iconColor={COLORS.primary}
            onPress={onOpenAddProduct}
            style={statCardStyle}
          />
        </View>

        {/* Quick Actions */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
        </View>
        <View style={[styles.actionsGrid, isDesktop && styles.actionsGridDesktop]}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={onOpenAddProduct}
            style={[styles.actionCard, styles.actionPrimary, isDesktop && styles.actionCardDesktop, SHADOWS.card]}
          >
            <View style={styles.actionIconAccent}>
              <Ionicons name="add" size={22} color={COLORS.primary} />
            </View>
            <View style={styles.actionCopy}>
              <Text style={styles.actionTitleLight}>+ Add Product</Text>
              <Text style={styles.actionSubLight}>List a new item for sale</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.accent} />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={onNavigateOrders}
            style={[styles.actionCard, isDesktop && styles.actionCardDesktop, SHADOWS.card]}
          >
            <View style={styles.actionIcon}>
              <Ionicons name="receipt-outline" size={20} color={COLORS.primary} />
            </View>
            <View style={styles.actionCopy}>
              <Text style={styles.actionTitle}>View Orders</Text>
              <Text style={styles.actionSub}>
                {incomingOrders.length > 0
                  ? `${incomingOrders.length} awaiting action`
                  : 'Open live order queue'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={onNavigatePrintRates}
            style={[styles.actionCard, isDesktop && styles.actionCardDesktop, SHADOWS.card]}
          >
            <View style={[styles.actionIcon, { backgroundColor: COLORS.accentSoft }]}>
              <Ionicons name="print-outline" size={20} color={COLORS.accentText} />
            </View>
            <View style={styles.actionCopy}>
              <Text style={styles.actionTitle}>Print Rates</Text>
              <Text style={styles.actionSub}>
                {hasPrinting ? 'Update B&W / colour rates' : 'Printing centre pricing'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
        </View>

        {/* Live Incoming Orders Preview */}
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <Text style={styles.sectionTitle}>Incoming Orders</Text>
            <View style={styles.liveChip}>
              <View style={styles.liveDot} />
              <Text style={styles.liveChipText}>LIVE</Text>
            </View>
          </View>
          {orders.length > 0 ? (
            <TouchableOpacity onPress={onNavigateOrders} style={styles.seeAllBtn}>
              <Text style={styles.seeAllText}>See all</Text>
              <Ionicons name="arrow-forward" size={14} color={COLORS.primary} />
            </TouchableOpacity>
          ) : null}
        </View>

        {incomingOrders.length === 0 ? (
          <EmptyState
            icon="receipt-outline"
            title="No incoming orders right now"
            message="New orders placed by customers will appear here automatically in real time."
            actionLabel="Open Orders Queue"
            onAction={onNavigateOrders}
          />
        ) : (
          <View style={styles.orderList}>
            {incomingOrders.slice(0, 5).map((order) => {
              const statusMeta = getOrderStatusMeta(order.order_status);
              const isPrint = String(order.service_type || '').toLowerCase() === 'printing';
              const itemsCount = Array.isArray(order.order_items) ? order.order_items.length : 0;
              const isBusy = acceptingOrderId === order.id;

              return (
                <View key={order.id} style={[styles.orderCard, SHADOWS.card]}>
                  <View style={styles.orderTop}>
                    <View style={styles.orderIdBlock}>
                      <Text style={styles.orderNumber}>
                        {order.order_number || `Order`}
                      </Text>
                      <Text style={styles.orderMeta}>
                        {formatDateTime(order.created_at)}
                        {itemsCount > 0 ? ` · ${itemsCount} item${itemsCount === 1 ? '' : 's'}` : ''}
                      </Text>
                    </View>
                    <View style={styles.orderBadges}>
                      {isPrint ? (
                        <StatusPill
                          label="Printing"
                          bg={COLORS.infoBg}
                          text={COLORS.info}
                          border={COLORS.infoBorder}
                          icon="print-outline"
                          compact
                        />
                      ) : null}
                      <StatusPill
                        label={statusMeta.label}
                        bg={statusMeta.bg}
                        text={statusMeta.text}
                        border={statusMeta.border}
                        compact
                      />
                    </View>
                  </View>

                  <View style={styles.orderBottom}>
                    <View style={styles.orderAmountWrap}>
                      <Text style={styles.orderAmount}>
                        {formatINR(order.total_amount)}
                      </Text>
                      {order.payment_method ? (
                        <Text style={styles.paymentText}>
                          {String(order.payment_method).toUpperCase()}
                        </Text>
                      ) : null}
                    </View>

                    <View style={styles.orderBtnRow}>
                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={onNavigateOrders}
                        style={styles.outlineBtn}
                      >
                        <Text style={styles.outlineBtnText}>Details</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        activeOpacity={0.85}
                        disabled={isBusy}
                        onPress={() => onAcceptOrder(order)}
                        style={styles.acceptBtn}
                      >
                        {isBusy ? (
                          <ActivityIndicator size="small" color={COLORS.textInverse} />
                        ) : (
                          <>
                            <Ionicons name="checkmark" size={16} color={COLORS.accent} />
                            <Text style={styles.acceptBtnText}>Accept</Text>
                          </>
                        )}
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>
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
    paddingBottom: 32,
  },
  contentDesktop: {
    padding: 24,
    paddingBottom: 40,
  },
  inner: {
    width: '100%',
    maxWidth: 1180,
    alignSelf: 'center',
  },
  gapBottom: {
    marginBottom: 14,
  },
  toggleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: RADII.lg,
    padding: 16,
    borderWidth: 1,
    marginBottom: 16,
    gap: 12,
  },
  toggleCardOnline: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primaryLight,
  },
  toggleCardOffline: {
    backgroundColor: COLORS.card,
    borderColor: COLORS.borderStrong,
  },
  toggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  liveCircle: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleCopy: {
    flex: 1,
  },
  toggleTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  toggleSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
    lineHeight: 17,
  },
  textWhite: {
    color: COLORS.textInverse,
  },
  textWhiteMuted: {
    color: COLORS.whiteAlpha70,
  },
  toggleRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  toggleLoader: {
    marginRight: 8,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 22,
  },
  statMobile: {
    width: '48.1%',
    flexGrow: 1,
  },
  statDesktop: {
    flex: 1,
    minWidth: 200,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: -0.2,
  },
  liveChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.successBg,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
    borderRadius: RADII.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.success,
  },
  liveChipText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.success,
    letterSpacing: 0.6,
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  seeAllText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  actionsGrid: {
    gap: 10,
    marginBottom: 24,
  },
  actionsGridDesktop: {
    flexDirection: 'row',
    gap: 12,
  },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 12,
  },
  actionCardDesktop: {
    flex: 1,
  },
  actionPrimary: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  actionIconAccent: {
    width: 40,
    height: 40,
    borderRadius: RADII.md,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionIcon: {
    width: 40,
    height: 40,
    borderRadius: RADII.md,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionCopy: {
    flex: 1,
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
  },
  actionSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  actionTitleLight: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textInverse,
  },
  actionSubLight: {
    fontSize: 12,
    color: COLORS.whiteAlpha70,
    marginTop: 1,
  },
  orderList: {
    gap: 10,
  },
  orderCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
  },
  orderTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
    flexWrap: 'wrap',
  },
  orderIdBlock: {
    flex: 1,
    minWidth: 140,
  },
  orderNumber: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  orderMeta: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  orderBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  orderBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    flexWrap: 'wrap',
    gap: 10,
  },
  orderAmountWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  orderAmount: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.primary,
  },
  paymentText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  orderBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  outlineBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.card,
    minHeight: 40,
    justifyContent: 'center',
  },
  outlineBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  acceptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADII.md,
    backgroundColor: COLORS.primary,
    minHeight: 40,
    minWidth: 92,
    justifyContent: 'center',
  },
  acceptBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textInverse,
  },
});
