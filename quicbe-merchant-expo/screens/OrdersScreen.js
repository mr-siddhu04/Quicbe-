import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Platform,
  RefreshControl,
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
import {
  ORDER_TABS,
  formatDateTime,
  formatINR,
  getOrderBucket,
  getOrderStatusMeta,
} from '../utils/format';
import CancelOrderModal from '../components/CancelOrderModal';
import EmptyState from '../components/EmptyState';
import ErrorNotice from '../components/ErrorNotice';
import StatusPill from '../components/StatusPill';

function resolvePrintFilePath(req) {
  if (!req) return '';
  return (
    req.file_path ||
    req.document_path ||
    req.storage_path ||
    req.pdf_path ||
    req.file_url ||
    ''
  );
}

function getPrintColorLabel(req) {
  if (!req) return '—';
  if (req.color_mode) return String(req.color_mode).toUpperCase();
  if (typeof req.is_color === 'boolean') return req.is_color ? 'Color' : 'B&W';
  return '—';
}

function getPrintSideLabel(req) {
  if (!req) return '—';
  if (req.print_sides) return String(req.print_sides);
  if (req.sides) return String(req.sides);
  if (typeof req.is_duplex === 'boolean') return req.is_duplex ? 'Duplex (Double)' : 'Single-sided';
  if (typeof req.double_sided === 'boolean') {
    return req.double_sided ? 'Duplex (Double)' : 'Single-sided';
  }
  return '—';
}

export default function OrdersScreen({
  orders = [],
  printingRequestsByOrder = {},
  realtimeConnected = false,
  refreshing = false,
  onRefresh,
  onUpdateOrderStatus,
  updatingOrderId = null,
}) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= DESKTOP_BREAKPOINT;

  const [activeTab, setActiveTab] = useState('new');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const counts = useMemo(() => {
    const map = { new: 0, preparing: 0, ready: 0, completed: 0, cancelled: 0 };
    orders.forEach((order) => {
      const bucket = getOrderBucket(order.order_status);
      map[bucket] = (map[bucket] || 0) + 1;
    });
    return map;
  }, [orders]);

  const filteredOrders = useMemo(
    () => orders.filter((order) => getOrderBucket(order.order_status) === activeTab),
    [orders, activeTab]
  );

  const handleStatusAction = async (order, nextStatus, extra = {}) => {
    setError('');
    setNotice('');
    const result = await onUpdateOrderStatus(order.id, nextStatus, extra);
    if (result?.error) {
      setError(result.error);
    } else {
      setNotice(`Order ${order.order_number || ''} updated to ${getOrderStatusMeta(nextStatus).label}.`);
    }
  };

  const handleConfirmCancel = async (reason) => {
    if (!cancelTarget) return;
    const target = cancelTarget;
    setError('');
    setNotice('');
    const result = await onUpdateOrderStatus(target.id, 'cancelled', {
      cancellation_reason: reason,
      cancelled_at: new Date().toISOString(),
    });
    setCancelTarget(null);
    if (result?.error) {
      setError(result.error);
    } else {
      setNotice(`Order ${target.order_number || ''} has been cancelled.`);
    }
  };

  const handleDownloadPdf = async (orderId, req) => {
    const rawPath = resolvePrintFilePath(req);
    if (!rawPath) {
      setError('No document file path is attached to this printing request.');
      return;
    }

    setDownloadingId(orderId);
    setError('');
    try {
      let targetUrl = '';
      if (rawPath.startsWith('https://') || rawPath.startsWith('http://')) {
        targetUrl = rawPath;
      } else {
        const cleanPath = rawPath.replace(/^printing-documents\//, '').replace(/^\/+/, '');
        const { data, error: signError } = await supabase.storage
          .from('printing-documents')
          .createSignedUrl(cleanPath, 300);

        if (signError || !data?.signedUrl) {
          setError(
            signError?.message ||
              'Could not generate a secure signed link for this PDF.'
          );
          return;
        }
        targetUrl = data.signedUrl;
      }

      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.open(targetUrl, '_blank', 'noopener,noreferrer');
      } else {
        await Linking.openURL(targetUrl);
      }
    } catch (err) {
      setError(err?.message || 'Unable to open document.');
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <View style={styles.root}>
      {/* Filter Header */}
      <View style={styles.filterHeader}>
        <View style={styles.filterInner}>
          <View style={styles.liveStatusRow}>
            <View style={styles.liveLeft}>
              <Text style={styles.headerHeading}>Orders & Printing Queue</Text>
              <View
                style={[
                  styles.realtimePill,
                  realtimeConnected ? styles.realtimeOn : styles.realtimeOff,
                ]}
              >
                <View
                  style={[
                    styles.realtimeDot,
                    { backgroundColor: realtimeConnected ? COLORS.success : COLORS.textMuted },
                  ]}
                />
                <Text
                  style={[
                    styles.realtimeText,
                    { color: realtimeConnected ? COLORS.success : COLORS.textSecondary },
                  ]}
                >
                  {realtimeConnected ? 'Realtime Connected' : 'Manual Sync'}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={onRefresh}
              disabled={refreshing}
              style={styles.refreshBtn}
            >
              {refreshing ? (
                <ActivityIndicator size="small" color={COLORS.primary} />
              ) : (
                <>
                  <Ionicons name="refresh" size={16} color={COLORS.primary} />
                  <Text style={styles.refreshText}>Refresh</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tabsScroll}
          >
            {ORDER_TABS.map((tab) => {
              const active = activeTab === tab.key;
              const count = counts[tab.key] || 0;
              return (
                <TouchableOpacity
                  key={tab.key}
                  activeOpacity={0.8}
                  onPress={() => setActiveTab(tab.key)}
                  style={[styles.tabPill, active && styles.tabPillActive]}
                >
                  <Text style={[styles.tabText, active && styles.tabTextActive]}>
                    {tab.label}
                  </Text>
                  <View style={[styles.tabCount, active && styles.tabCountActive]}>
                    <Text
                      style={[
                        styles.tabCountText,
                        active && styles.tabCountTextActive,
                      ]}
                    >
                      {count}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </View>

      <ScrollView
        style={styles.listScroll}
        contentContainerStyle={[styles.listContent, isDesktop && styles.listContentDesktop]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
      >
        <View style={styles.listInner}>
          <ErrorNotice message={error} onDismiss={() => setError('')} style={styles.notice} />
          <ErrorNotice
            message={notice}
            type="success"
            onDismiss={() => setNotice('')}
            style={styles.notice}
          />

          {filteredOrders.length === 0 ? (
            <EmptyState
              icon="receipt-outline"
              title={
                orders.length === 0
                  ? 'No orders yet.'
                  : `No ${activeTab} orders`
              }
              message={
                orders.length === 0
                  ? 'Live customer orders for your store will appear here in real time.'
                  : 'Switch tabs or pull down to refresh your latest orders.'
              }
              actionLabel="Refresh Queue"
              onAction={onRefresh}
            />
          ) : (
            <View style={[styles.ordersGrid, isDesktop && styles.ordersGridDesktop]}>
              {filteredOrders.map((order) => {
                const statusMeta = getOrderStatusMeta(order.order_status);
                const rawStatus = String(order.order_status || '').toLowerCase();
                const isNew = ['new', 'pending', 'placed', 'confirmed'].includes(rawStatus);
                const isAccepted = rawStatus === 'accepted';
                const isPreparing = ['preparing', 'in_progress', 'packing'].includes(rawStatus);
                const isReady = ['ready', 'ready_for_pickup', 'dispatched', 'picked_up'].includes(rawStatus);
                const isCancelled = ['cancelled', 'canceled', 'rejected'].includes(rawStatus);
                const isPrinting = String(order.service_type || '').toLowerCase() === 'printing';
                const printReq = printingRequestsByOrder[order.id] || null;
                const items = Array.isArray(order.order_items) ? order.order_items : [];
                const isBusy = updatingOrderId === order.id;

                return (
                  <View
                    key={order.id}
                    style={[
                      styles.orderCard,
                      isDesktop && styles.orderCardDesktop,
                      SHADOWS.card,
                    ]}
                  >
                    {/* Header Row */}
                    <View style={styles.cardHeader}>
                      <View style={styles.cardHeaderLeft}>
                        <View style={styles.orderTitleRow}>
                          <Text style={styles.orderNumber}>
                            {order.order_number || String(order.id).slice(0, 8)}
                          </Text>
                          {isPrinting ? (
                            <StatusPill
                              label="Printing"
                              bg={COLORS.infoBg}
                              text={COLORS.info}
                              border={COLORS.infoBorder}
                              icon="print-outline"
                              compact
                            />
                          ) : order.service_type ? (
                            <StatusPill
                              label={String(order.service_type).replace(/_/g, ' ')}
                              bg={COLORS.surfaceAlt}
                              text={COLORS.textSecondary}
                              border={COLORS.borderStrong}
                              compact
                            />
                          ) : null}
                        </View>
                        <Text style={styles.timestamp}>
                          Placed {formatDateTime(order.created_at)}
                        </Text>
                      </View>
                      <StatusPill
                        label={statusMeta.label}
                        bg={statusMeta.bg}
                        text={statusMeta.text}
                        border={statusMeta.border}
                        icon={statusMeta.icon}
                      />
                    </View>

                    {/* Payment & Amount Summary */}
                    <View style={styles.summaryRow}>
                      <View style={styles.summaryCell}>
                        <Text style={styles.summaryLabel}>Total Amount</Text>
                        <Text style={styles.summaryAmount}>
                          {formatINR(order.total_amount)}
                        </Text>
                      </View>
                      <View style={styles.summaryCell}>
                        <Text style={styles.summaryLabel}>Payment Method</Text>
                        <Text style={styles.summaryValue}>
                          {order.payment_method
                            ? String(order.payment_method).toUpperCase()
                            : '—'}
                        </Text>
                      </View>
                      <View style={styles.summaryCell}>
                        <Text style={styles.summaryLabel}>Payment Status</Text>
                        <Text style={styles.summaryValue}>
                          {order.payment_status
                            ? String(order.payment_status).replace(/_/g, ' ').toUpperCase()
                            : '—'}
                        </Text>
                      </View>
                    </View>

                    {/* Address & Customer Note */}
                    {(order.delivery_address || order.customer_note) ? (
                      <View style={styles.metaBox}>
                        {order.delivery_address ? (
                          <View style={styles.metaRow}>
                            <Ionicons name="location-outline" size={15} color={COLORS.primary} />
                            <Text style={styles.metaText}>{order.delivery_address}</Text>
                          </View>
                        ) : null}
                        {order.customer_note ? (
                          <View style={styles.metaRow}>
                            <Ionicons name="chatbox-ellipses-outline" size={15} color={COLORS.warning} />
                            <Text style={styles.metaText}>Note: {order.customer_note}</Text>
                          </View>
                        ) : null}
                      </View>
                    ) : null}

                    {/* Linked Printing Request */}
                    {isPrinting ? (
                      <View style={styles.printBox}>
                        <View style={styles.printHeader}>
                          <Ionicons name="print" size={16} color={COLORS.info} />
                          <Text style={styles.printTitle}>Printing Job Details</Text>
                        </View>
                        {printReq ? (
                          <>
                            <View style={styles.printSpecsGrid}>
                              <View style={styles.specItem}>
                                <Text style={styles.specLabel}>Copies</Text>
                                <Text style={styles.specValue}>{printReq.copies ?? '—'}</Text>
                              </View>
                              <View style={styles.specItem}>
                                <Text style={styles.specLabel}>Mode</Text>
                                <Text style={styles.specValue}>{getPrintColorLabel(printReq)}</Text>
                              </View>
                              <View style={styles.specItem}>
                                <Text style={styles.specLabel}>Sides</Text>
                                <Text style={styles.specValue}>{getPrintSideLabel(printReq)}</Text>
                              </View>
                              <View style={styles.specItem}>
                                <Text style={styles.specLabel}>Paper Size</Text>
                                <Text style={styles.specValue}>
                                  {printReq.paper_size || '—'}
                                </Text>
                              </View>
                            </View>
                            <TouchableOpacity
                              activeOpacity={0.85}
                              disabled={downloadingId === order.id}
                              onPress={() => handleDownloadPdf(order.id, printReq)}
                              style={styles.pdfBtn}
                            >
                              {downloadingId === order.id ? (
                                <ActivityIndicator size="small" color={COLORS.textInverse} />
                              ) : (
                                <>
                                  <Ionicons name="document-outline" size={17} color={COLORS.accent} />
                                  <Text style={styles.pdfBtnText}>Download / Print PDF</Text>
                                </>
                              )}
                            </TouchableOpacity>
                          </>
                        ) : (
                          <Text style={styles.printMissing}>
                            No linked printing request details found for this order yet.
                          </Text>
                        )}
                      </View>
                    ) : null}

                    {/* Linked Order Items */}
                    {items.length > 0 ? (
                      <View style={styles.itemsBox}>
                        <Text style={styles.itemsHeading}>
                          Order Items ({items.length})
                        </Text>
                        {items.map((item, idx) => (
                          <View
                            key={item.id || `${order.id}-${idx}`}
                            style={[
                              styles.itemRow,
                              idx < items.length - 1 && styles.itemRowDivider,
                            ]}
                          >
                            <Text style={styles.itemQty}>{item.quantity ?? 1}×</Text>
                            <Text style={styles.itemName} numberOfLines={2}>
                              {item.product_name || item.name || item.title || 'Item'}
                            </Text>
                            <Text style={styles.itemPrice}>
                              {formatINR(
                                item.line_total ??
                                  item.total_price ??
                                  Number(item.unit_price ?? item.price ?? 0) *
                                    Number(item.quantity ?? 1)
                              )}
                            </Text>
                          </View>
                        ))}
                      </View>
                    ) : null}

                    {/* Cancellation Reason */}
                    {isCancelled && order.cancellation_reason ? (
                      <View style={styles.cancelBox}>
                        <Ionicons name="information-circle-outline" size={15} color={COLORS.danger} />
                        <Text style={styles.cancelText}>
                          Reason: {order.cancellation_reason}
                        </Text>
                      </View>
                    ) : null}

                    {/* Status Timestamps */}
                    {(order.accepted_at || order.prepared_at || order.ready_at) ? (
                      <View style={styles.timelineRow}>
                        {order.accepted_at ? (
                          <Text style={styles.timelineItem}>
                            Accepted: {formatDateTime(order.accepted_at)}
                          </Text>
                        ) : null}
                        {order.prepared_at ? (
                          <Text style={styles.timelineItem}>
                            Preparing: {formatDateTime(order.prepared_at)}
                          </Text>
                        ) : null}
                        {order.ready_at ? (
                          <Text style={styles.timelineItem}>
                            Ready: {formatDateTime(order.ready_at)}
                          </Text>
                        ) : null}
                      </View>
                    ) : null}

                    {/* Workflow Action Buttons */}
                    {(isNew || isAccepted || isPreparing || isReady) ? (
                      <View style={styles.actionsBar}>
                        {(isNew || isAccepted || isPreparing) ? (
                          <TouchableOpacity
                            activeOpacity={0.8}
                            disabled={isBusy}
                            onPress={() => setCancelTarget(order)}
                            style={styles.rejectBtn}
                          >
                            <Ionicons name="close-outline" size={17} color={COLORS.danger} />
                            <Text style={styles.rejectBtnText}>
                              {isNew ? 'Reject' : 'Cancel'}
                            </Text>
                          </TouchableOpacity>
                        ) : null}

                        {isNew ? (
                          <TouchableOpacity
                            activeOpacity={0.85}
                            disabled={isBusy}
                            onPress={() =>
                              handleStatusAction(order, 'accepted', {
                                accepted_at: new Date().toISOString(),
                              })
                            }
                            style={styles.workflowPrimaryBtn}
                          >
                            {isBusy ? (
                              <ActivityIndicator size="small" color={COLORS.textInverse} />
                            ) : (
                              <>
                                <Ionicons name="checkmark-circle-outline" size={17} color={COLORS.accent} />
                                <Text style={styles.workflowPrimaryText}>Accept Order</Text>
                              </>
                            )}
                          </TouchableOpacity>
                        ) : null}

                        {isAccepted ? (
                          <TouchableOpacity
                            activeOpacity={0.85}
                            disabled={isBusy}
                            onPress={() =>
                              handleStatusAction(order, 'preparing', {
                                prepared_at: new Date().toISOString(),
                              })
                            }
                            style={styles.workflowPrimaryBtn}
                          >
                            {isBusy ? (
                              <ActivityIndicator size="small" color={COLORS.textInverse} />
                            ) : (
                              <>
                                <Ionicons name="flame-outline" size={17} color={COLORS.accent} />
                                <Text style={styles.workflowPrimaryText}>Mark Preparing</Text>
                              </>
                            )}
                          </TouchableOpacity>
                        ) : null}

                        {isPreparing ? (
                          <TouchableOpacity
                            activeOpacity={0.85}
                            disabled={isBusy}
                            onPress={() =>
                              handleStatusAction(order, 'ready_for_pickup', {
                                ready_at: new Date().toISOString(),
                              })
                            }
                            style={styles.workflowAccentBtn}
                          >
                            {isBusy ? (
                              <ActivityIndicator size="small" color={COLORS.primary} />
                            ) : (
                              <>
                                <Ionicons name="bag-check-outline" size={17} color={COLORS.primary} />
                                <Text style={styles.workflowAccentText}>Ready for Pickup</Text>
                              </>
                            )}
                          </TouchableOpacity>
                        ) : null}

                        {isReady ? (
                          <View style={styles.awaitingRiderRow}>
                            <Ionicons name="bicycle-outline" size={17} color={COLORS.primary} />
                            <Text style={styles.awaitingRiderText}>
                              Awaiting rider pickup & delivery completion
                            </Text>
                          </View>
                        ) : null}
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>

      <CancelOrderModal
        visible={Boolean(cancelTarget)}
        orderNumber={cancelTarget?.order_number}
        loading={Boolean(cancelTarget && updatingOrderId === cancelTarget.id)}
        onConfirm={handleConfirmCancel}
        onClose={() => setCancelTarget(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },
  filterHeader: {
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingTop: 14,
  },
  filterInner: {
    width: '100%',
    maxWidth: 1180,
    alignSelf: 'center',
  },
  liveStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 12,
    gap: 10,
    flexWrap: 'wrap',
  },
  liveLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexWrap: 'wrap',
  },
  headerHeading: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  realtimePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADII.pill,
    borderWidth: 1,
  },
  realtimeOn: {
    backgroundColor: COLORS.successBg,
    borderColor: COLORS.successBorder,
  },
  realtimeOff: {
    backgroundColor: COLORS.neutralBg,
    borderColor: COLORS.neutralBorder,
  },
  realtimeDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  realtimeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADII.md,
    backgroundColor: COLORS.primarySoft,
    minHeight: 36,
  },
  refreshText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  tabsScroll: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 8,
  },
  tabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    minHeight: 40,
  },
  tabPillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  tabTextActive: {
    color: COLORS.textInverse,
  },
  tabCount: {
    backgroundColor: COLORS.card,
    borderRadius: RADII.pill,
    paddingHorizontal: 7,
    paddingVertical: 1,
    minWidth: 22,
    alignItems: 'center',
  },
  tabCountActive: {
    backgroundColor: COLORS.accent,
  },
  tabCountText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  tabCountTextActive: {
    color: COLORS.primary,
  },
  listScroll: {
    flex: 1,
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
  },
  listContentDesktop: {
    padding: 24,
  },
  listInner: {
    width: '100%',
    maxWidth: 1180,
    alignSelf: 'center',
  },
  notice: {
    marginBottom: 12,
  },
  ordersGrid: {
    gap: 14,
  },
  ordersGridDesktop: {
    gap: 16,
  },
  orderCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
  },
  orderCardDesktop: {
    padding: 20,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
  },
  cardHeaderLeft: {
    flex: 1,
    minWidth: 160,
  },
  orderTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  orderNumber: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  timestamp: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 3,
  },
  summaryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    marginTop: 14,
    padding: 12,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  summaryCell: {
    flex: 1,
    minWidth: 100,
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  summaryAmount: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.primary,
    marginTop: 2,
  },
  summaryValue: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 4,
  },
  metaBox: {
    marginTop: 12,
    gap: 6,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  metaText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 19,
  },
  printBox: {
    marginTop: 12,
    backgroundColor: COLORS.infoBg,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.infoBorder,
    padding: 12,
  },
  printHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  printTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.info,
  },
  printSpecsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 12,
  },
  specItem: {
    minWidth: 72,
    flex: 1,
  },
  specLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  specValue: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 2,
  },
  pdfBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    borderRadius: RADII.md,
    minHeight: 42,
    paddingHorizontal: 14,
  },
  pdfBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textInverse,
  },
  printMissing: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  itemsBox: {
    marginTop: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    padding: 12,
    backgroundColor: COLORS.card,
  },
  itemsHeading: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textSecondary,
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    gap: 8,
  },
  itemRowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  itemQty: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.primary,
    minWidth: 26,
  },
  itemName: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },
  itemPrice: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  cancelBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    padding: 10,
    backgroundColor: COLORS.dangerBg,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
  },
  cancelText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.danger,
  },
  timelineRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 10,
  },
  timelineItem: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  actionsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  rejectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    backgroundColor: COLORS.dangerBg,
    minHeight: 42,
  },
  rejectBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.danger,
  },
  workflowPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADII.md,
    backgroundColor: COLORS.primary,
    minHeight: 42,
    minWidth: 140,
    justifyContent: 'center',
  },
  workflowPrimaryText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textInverse,
  },
  workflowAccentBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADII.md,
    backgroundColor: COLORS.accent,
    minHeight: 42,
    minWidth: 150,
    justifyContent: 'center',
  },
  workflowAccentText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.primary,
  },
  awaitingRiderRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.primarySoft,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  awaitingRiderText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
});
