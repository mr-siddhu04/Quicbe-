import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, DESKTOP_BREAKPOINT, RADII, SHADOWS } from '../theme/colors';
import {
  formatINR,
  isPrintingMerchant,
  isValidImageUrl,
} from '../utils/format';
import ConfirmModal from '../components/ConfirmModal';
import EmptyState from '../components/EmptyState';
import ErrorNotice from '../components/ErrorNotice';
import FormField from '../components/FormField';
import ProductModal from '../components/ProductModal';
import StatusPill from '../components/StatusPill';

export default function ProductsScreen({
  merchant,
  printingCentre,
  products = [],
  categories = [],
  requestedSubTab = 'products',
  onSubTabConsumed,
  openAddTrigger = 0,
  onAddTriggerConsumed,
  refreshing = false,
  onRefresh,
  onSaveProduct,
  onToggleAvailability,
  onAdjustStock,
  onDeleteProduct,
  onSavePrintRates,
}) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= DESKTOP_BREAKPOINT;

  const hasPrintRow = Boolean(printingCentre?.id);
  const showPrintTab = isPrintingMerchant(merchant, printingCentre);

  const [subTab, setSubTab] = useState('products'); // 'products' | 'print_rates'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('all');

  const [modalVisible, setModalVisible] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [savingProduct, setSavingProduct] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [busyProductId, setBusyProductId] = useState(null);

  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Print Rates state
  const [bwSingle, setBwSingle] = useState('');
  const [bwDuplex, setBwDuplex] = useState('');
  const [colorSingle, setColorSingle] = useState('');
  const [colorDuplex, setColorDuplex] = useState('');
  const [avgPrepMins, setAvgPrepMins] = useState('');
  const [printAccepting, setPrintAccepting] = useState(false);
  const [savingRates, setSavingRates] = useState(false);

  useEffect(() => {
    if (requestedSubTab === 'print_rates') {
      setSubTab('print_rates');
      if (onSubTabConsumed) onSubTabConsumed();
    }
  }, [requestedSubTab, onSubTabConsumed]);

  useEffect(() => {
    if (openAddTrigger > 0) {
      setSubTab('products');
      setEditingProduct(null);
      setModalVisible(true);
      if (onAddTriggerConsumed) onAddTriggerConsumed();
    }
  }, [openAddTrigger, onAddTriggerConsumed]);

  useEffect(() => {
    if (printingCentre) {
      setBwSingle(
        printingCentre.bw_single_rate_inr !== null &&
          printingCentre.bw_single_rate_inr !== undefined
          ? String(printingCentre.bw_single_rate_inr)
          : ''
      );
      setBwDuplex(
        printingCentre.bw_duplex_rate_inr !== null &&
          printingCentre.bw_duplex_rate_inr !== undefined
          ? String(printingCentre.bw_duplex_rate_inr)
          : ''
      );
      setColorSingle(
        printingCentre.color_single_rate_inr !== null &&
          printingCentre.color_single_rate_inr !== undefined
          ? String(printingCentre.color_single_rate_inr)
          : ''
      );
      setColorDuplex(
        printingCentre.color_duplex_rate_inr !== null &&
          printingCentre.color_duplex_rate_inr !== undefined
          ? String(printingCentre.color_duplex_rate_inr)
          : ''
      );
      setAvgPrepMins(
        printingCentre.avg_prep_mins !== null &&
          printingCentre.avg_prep_mins !== undefined
          ? String(printingCentre.avg_prep_mins)
          : ''
      );
      setPrintAccepting(Boolean(printingCentre.is_accepting_orders));
    }
  }, [printingCentre]);

  const categoryNameById = useMemo(() => {
    const map = {};
    categories.forEach((cat) => {
      map[cat.id] = cat.name || cat.category_name || 'Category';
    });
    return map;
  }, [categories]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((item) => {
      const matchesCat =
        selectedCategoryId === 'all' || item.category_id === selectedCategoryId;
      if (!matchesCat) return false;
      if (!q) return true;
      const nameMatch = String(item.product_name || '').toLowerCase().includes(q);
      const descMatch = String(item.description || '').toLowerCase().includes(q);
      return nameMatch || descMatch;
    });
  }, [products, searchQuery, selectedCategoryId]);

  const handleSave = async (payload) => {
    setSavingProduct(true);
    setError('');
    setNotice('');
    const result = await onSaveProduct(payload, editingProduct?.id || null);
    setSavingProduct(false);
    if (result?.error) {
      setError(result.error);
    } else {
      setModalVisible(false);
      setEditingProduct(null);
      setNotice(editingProduct ? 'Product updated.' : 'Product added to your catalogue.');
    }
  };

  const handleToggle = async (product, nextValue) => {
    setBusyProductId(product.id);
    setError('');
    const result = await onToggleAvailability(product.id, nextValue);
    setBusyProductId(null);
    if (result?.error) setError(result.error);
  };

  const handleStockStep = async (product, delta) => {
    const current = Number(product.stock) || 0;
    const nextStock = Math.max(0, current + delta);
    if (nextStock === current) return;
    setBusyProductId(product.id);
    setError('');
    const result = await onAdjustStock(product.id, nextStock);
    setBusyProductId(null);
    if (result?.error) setError(result.error);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    setNotice('');
    const result = await onDeleteProduct(deleteTarget.id);
    setDeleting(false);
    setDeleteTarget(null);
    if (result?.error) {
      setError(result.error);
    } else {
      setNotice('Product removed.');
    }
  };

  const handleSavePrintRatesSubmit = async () => {
    setError('');
    setNotice('');
    const fields = {
      bw_single_rate_inr: Number(bwSingle),
      bw_duplex_rate_inr: Number(bwDuplex),
      color_single_rate_inr: Number(colorSingle),
      color_duplex_rate_inr: Number(colorDuplex),
      avg_prep_mins: Number(avgPrepMins),
      is_accepting_orders: Boolean(printAccepting),
    };

    for (const key of [
      'bw_single_rate_inr',
      'bw_duplex_rate_inr',
      'color_single_rate_inr',
      'color_duplex_rate_inr',
      'avg_prep_mins',
    ]) {
      if (!Number.isFinite(fields[key]) || fields[key] < 0) {
        setError('All print rates and preparation time must be valid non-negative numbers.');
        return;
      }
    }

    setSavingRates(true);
    const result = await onSavePrintRates(fields);
    setSavingRates(false);
    if (result?.error) {
      setError(result.error);
    } else {
      setNotice('Print rates updated successfully.');
    }
  };

  return (
    <View style={styles.root}>
      {/* Sub-Header Controls */}
      <View style={styles.subHeader}>
        <View style={styles.subHeaderInner}>
          {showPrintTab || subTab === 'print_rates' ? (
            <View style={styles.subTabs}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setSubTab('products')}
                style={[styles.subTabBtn, subTab === 'products' && styles.subTabBtnActive]}
              >
                <Ionicons
                  name="pricetags-outline"
                  size={16}
                  color={subTab === 'products' ? COLORS.textInverse : COLORS.textSecondary}
                />
                <Text
                  style={[
                    styles.subTabText,
                    subTab === 'products' && styles.subTabTextActive,
                  ]}
                >
                  Products ({products.length})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setSubTab('print_rates')}
                style={[styles.subTabBtn, subTab === 'print_rates' && styles.subTabBtnActive]}
              >
                <Ionicons
                  name="print-outline"
                  size={16}
                  color={subTab === 'print_rates' ? COLORS.textInverse : COLORS.textSecondary}
                />
                <Text
                  style={[
                    styles.subTabText,
                    subTab === 'print_rates' && styles.subTabTextActive,
                  ]}
                >
                  Print Rates
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {subTab === 'products' ? (
            <View style={styles.toolbar}>
              <View style={styles.searchBox}>
                <Ionicons name="search-outline" size={18} color={COLORS.textMuted} />
                <TextInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder="Search products..."
                  placeholderTextColor={COLORS.textMuted}
                  style={[
                    styles.searchInput,
                    Platform.OS === 'web' && styles.webReset,
                  ]}
                />
                {searchQuery ? (
                  <TouchableOpacity onPress={() => setSearchQuery('')}>
                    <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
                  </TouchableOpacity>
                ) : null}
              </View>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => {
                  setEditingProduct(null);
                  setModalVisible(true);
                }}
                style={styles.addBtn}
              >
                <Ionicons name="add" size={20} color={COLORS.primary} />
                <Text style={styles.addBtnText}>Add Product</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {subTab === 'products' && categories.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.catScroll}
            >
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setSelectedCategoryId('all')}
                style={[
                  styles.catChip,
                  selectedCategoryId === 'all' && styles.catChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.catChipText,
                    selectedCategoryId === 'all' && styles.catChipTextActive,
                  ]}
                >
                  All
                </Text>
              </TouchableOpacity>
              {categories.map((cat) => {
                const active = selectedCategoryId === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    activeOpacity={0.8}
                    onPress={() => setSelectedCategoryId(cat.id)}
                    style={[styles.catChip, active && styles.catChipActive]}
                  >
                    <Text
                      style={[
                        styles.catChipText,
                        active && styles.catChipTextActive,
                      ]}
                    >
                      {cat.name || cat.category_name || 'Category'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          ) : null}
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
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
          <ErrorNotice message={error} onDismiss={() => setError('')} style={styles.notice} />
          <ErrorNotice
            message={notice}
            type="success"
            onDismiss={() => setNotice('')}
            style={styles.notice}
          />

          {subTab === 'products' ? (
            filteredProducts.length === 0 ? (
              <EmptyState
                icon="cube-outline"
                title={
                  products.length === 0
                    ? 'No products added yet.'
                    : 'No matching products'
                }
                message={
                  products.length === 0
                    ? 'Add your first product to make it available for QuicBe customers.'
                    : 'Try clearing your search or selecting another category.'
                }
                actionLabel={products.length === 0 ? '+ Add Product' : 'Clear Filters'}
                onAction={() => {
                  if (products.length === 0) {
                    setEditingProduct(null);
                    setModalVisible(true);
                  } else {
                    setSearchQuery('');
                    setSelectedCategoryId('all');
                  }
                }}
              />
            ) : isDesktop ? (
              // Wide Desktop Product Table
              <View style={[styles.tableCard, SHADOWS.card]}>
                <View style={styles.tableHeader}>
                  <Text style={[styles.th, { flex: 2.3 }]}>Product</Text>
                  <Text style={[styles.th, { flex: 1 }]}>Category</Text>
                  <Text style={[styles.th, { flex: 1 }]}>Price / MRP</Text>
                  <Text style={[styles.th, { flex: 1.2 }]}>Stock</Text>
                  <Text style={[styles.th, { flex: 0.9 }]}>Available</Text>
                  <Text style={[styles.th, { width: 92, textAlign: 'right' }]}>Actions</Text>
                </View>

                {filteredProducts.map((product, idx) => {
                  const catName = product.category_id
                    ? categoryNameById[product.category_id] || '—'
                    : '—';
                  const stockNum = Number(product.stock) || 0;
                  const lowStock = stockNum <= Number(product.low_stock_threshold ?? 5);
                  const isBusy = busyProductId === product.id;

                  return (
                    <View
                      key={product.id}
                      style={[
                        styles.tableRow,
                        idx < filteredProducts.length - 1 && styles.rowBorder,
                      ]}
                    >
                      <View style={[styles.cellProduct, { flex: 2.3 }]}>
                        {isValidImageUrl(product.image_url) ? (
                          <Image
                            source={{ uri: product.image_url.trim() }}
                            style={styles.thumb}
                            resizeMode="cover"
                          />
                        ) : (
                          <View style={styles.thumbPlaceholder}>
                            <Ionicons name="image-outline" size={18} color={COLORS.textMuted} />
                          </View>
                        )}
                        <View style={styles.productInfo}>
                          <Text style={styles.productName} numberOfLines={1}>
                            {product.product_name}
                          </Text>
                          <Text style={styles.productUnit} numberOfLines={1}>
                            {product.unit || 'piece'}
                            {product.gst_rate ? ` · GST ${product.gst_rate}%` : ''}
                          </Text>
                        </View>
                      </View>

                      <View style={{ flex: 1, paddingRight: 8 }}>
                        <Text style={styles.cellText} numberOfLines={1}>
                          {catName}
                        </Text>
                      </View>

                      <View style={{ flex: 1, paddingRight: 8 }}>
                        <Text style={styles.priceText}>{formatINR(product.selling_price)}</Text>
                        {product.mrp && Number(product.mrp) > Number(product.selling_price) ? (
                          <Text style={styles.mrpText}>{formatINR(product.mrp)}</Text>
                        ) : null}
                      </View>

                      <View style={[styles.stockControl, { flex: 1.2 }]}>
                        <TouchableOpacity
                          activeOpacity={0.75}
                          disabled={isBusy || stockNum <= 0}
                          onPress={() => handleStockStep(product, -1)}
                          style={styles.stepBtn}
                        >
                          <Ionicons name="remove" size={16} color={COLORS.primary} />
                        </TouchableOpacity>
                        <Text
                          style={[
                            styles.stockValue,
                            lowStock && styles.stockLow,
                          ]}
                        >
                          {stockNum}
                        </Text>
                        <TouchableOpacity
                          activeOpacity={0.75}
                          disabled={isBusy}
                          onPress={() => handleStockStep(product, 1)}
                          style={styles.stepBtn}
                        >
                          <Ionicons name="add" size={16} color={COLORS.primary} />
                        </TouchableOpacity>
                      </View>

                      <View style={{ flex: 0.9, alignItems: 'flex-start' }}>
                        <Switch
                          value={product.is_available !== false}
                          disabled={isBusy}
                          onValueChange={(val) => handleToggle(product, val)}
                          trackColor={{ false: COLORS.neutralBorder, true: COLORS.primaryMid }}
                          thumbColor={product.is_available !== false ? COLORS.accent : COLORS.card}
                        />
                      </View>

                      <View style={styles.rowActions}>
                        <TouchableOpacity
                          activeOpacity={0.75}
                          onPress={() => {
                            setEditingProduct(product);
                            setModalVisible(true);
                          }}
                          style={styles.iconActionBtn}
                          accessibilityLabel="Edit product"
                        >
                          <Ionicons name="create-outline" size={18} color={COLORS.primary} />
                        </TouchableOpacity>
                        <TouchableOpacity
                          activeOpacity={0.75}
                          onPress={() => setDeleteTarget(product)}
                          style={[styles.iconActionBtn, styles.iconActionDanger]}
                          accessibilityLabel="Delete product"
                        >
                          <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}
              </View>
            ) : (
              // Mobile Product Cards
              <View style={styles.cardList}>
                {filteredProducts.map((product) => {
                  const catName = product.category_id
                    ? categoryNameById[product.category_id] || ''
                    : '';
                  const stockNum = Number(product.stock) || 0;
                  const lowStock = stockNum <= Number(product.low_stock_threshold ?? 5);
                  const isBusy = busyProductId === product.id;

                  return (
                    <View key={product.id} style={[styles.productCard, SHADOWS.card]}>
                      <View style={styles.cardTop}>
                        {isValidImageUrl(product.image_url) ? (
                          <Image
                            source={{ uri: product.image_url.trim() }}
                            style={styles.thumbLg}
                            resizeMode="cover"
                          />
                        ) : (
                          <View style={styles.thumbLgPlaceholder}>
                            <Ionicons name="image-outline" size={22} color={COLORS.textMuted} />
                          </View>
                        )}
                        <View style={styles.cardMeta}>
                          <Text style={styles.productName} numberOfLines={2}>
                            {product.product_name}
                          </Text>
                          <View style={styles.pillRow}>
                            {catName ? (
                              <StatusPill
                                label={catName}
                                bg={COLORS.surfaceAlt}
                                text={COLORS.textSecondary}
                                border={COLORS.borderStrong}
                                compact
                              />
                            ) : null}
                            {lowStock ? (
                              <StatusPill
                                label={stockNum === 0 ? 'Out of Stock' : 'Low Stock'}
                                bg={stockNum === 0 ? COLORS.dangerBg : COLORS.warningBg}
                                text={stockNum === 0 ? COLORS.danger : COLORS.warning}
                                border={stockNum === 0 ? COLORS.dangerBorder : COLORS.warningBorder}
                                compact
                              />
                            ) : null}
                          </View>
                          <View style={styles.priceRow}>
                            <Text style={styles.priceText}>{formatINR(product.selling_price)}</Text>
                            {product.mrp && Number(product.mrp) > Number(product.selling_price) ? (
                              <Text style={styles.mrpText}>{formatINR(product.mrp)}</Text>
                            ) : null}
                            <Text style={styles.productUnit}>/ {product.unit || 'piece'}</Text>
                          </View>
                        </View>
                        <Switch
                          value={product.is_available !== false}
                          disabled={isBusy}
                          onValueChange={(val) => handleToggle(product, val)}
                          trackColor={{ false: COLORS.neutralBorder, true: COLORS.primaryMid }}
                          thumbColor={product.is_available !== false ? COLORS.accent : COLORS.card}
                        />
                      </View>

                      <View style={styles.cardBottom}>
                        <View style={styles.stockControl}>
                          <Text style={styles.stockLabel}>Stock</Text>
                          <TouchableOpacity
                            activeOpacity={0.75}
                            disabled={isBusy || stockNum <= 0}
                            onPress={() => handleStockStep(product, -1)}
                            style={styles.stepBtn}
                          >
                            <Ionicons name="remove" size={16} color={COLORS.primary} />
                          </TouchableOpacity>
                          <Text style={[styles.stockValue, lowStock && styles.stockLow]}>
                            {stockNum}
                          </Text>
                          <TouchableOpacity
                            activeOpacity={0.75}
                            disabled={isBusy}
                            onPress={() => handleStockStep(product, 1)}
                            style={styles.stepBtn}
                          >
                            <Ionicons name="add" size={16} color={COLORS.primary} />
                          </TouchableOpacity>
                        </View>

                        <View style={styles.rowActions}>
                          <TouchableOpacity
                            activeOpacity={0.75}
                            onPress={() => {
                              setEditingProduct(product);
                              setModalVisible(true);
                            }}
                            style={styles.iconActionBtn}
                          >
                            <Ionicons name="create-outline" size={18} color={COLORS.primary} />
                          </TouchableOpacity>
                          <TouchableOpacity
                            activeOpacity={0.75}
                            onPress={() => setDeleteTarget(product)}
                            style={[styles.iconActionBtn, styles.iconActionDanger]}
                          >
                            <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>
            )
          ) : !hasPrintRow ? (
            <EmptyState
              icon="print-outline"
              title="No printing centre profile configured"
              message="Once your store has an active entry in the printing centres table, you can configure your per-page B&W and colour rates here."
              actionLabel="Back to Products"
              onAction={() => setSubTab('products')}
            />
          ) : (
            // Print Rates Editor
            <View style={[styles.ratesCard, SHADOWS.card]}>
              <View style={styles.ratesHeader}>
                <View style={styles.ratesIconBox}>
                  <Ionicons name="print" size={22} color={COLORS.primary} />
                </View>
                <View style={styles.ratesTitleBlock}>
                  <Text style={styles.ratesTitle}>Printing Centre Rates</Text>
                  <Text style={styles.ratesSub}>
                    Rates are shown live to customers uploading PDF print jobs.
                  </Text>
                </View>
              </View>

              <View style={styles.acceptPrintRow}>
                <View style={styles.acceptPrintCopy}>
                  <Text style={styles.acceptPrintTitle}>Accepting Print Orders</Text>
                  <Text style={styles.acceptPrintSub}>
                    Pause incoming print jobs anytime for maintenance or paper refills.
                  </Text>
                </View>
                <Switch
                  value={printAccepting}
                  onValueChange={setPrintAccepting}
                  trackColor={{ false: COLORS.neutralBorder, true: COLORS.primaryMid }}
                  thumbColor={printAccepting ? COLORS.accent : COLORS.card}
                />
              </View>

              <View style={isDesktop ? styles.ratesGridRow : undefined}>
                <FormField
                  label="B&W Single-Sided (per page)"
                  prefix="₹"
                  keyboardType="decimal-pad"
                  value={bwSingle}
                  onChangeText={setBwSingle}
                  placeholder="0.00"
                  style={isDesktop ? styles.half : undefined}
                />
                <FormField
                  label="B&W Duplex (per page)"
                  prefix="₹"
                  keyboardType="decimal-pad"
                  value={bwDuplex}
                  onChangeText={setBwDuplex}
                  placeholder="0.00"
                  style={isDesktop ? styles.half : undefined}
                />
              </View>

              <View style={isDesktop ? styles.ratesGridRow : undefined}>
                <FormField
                  label="Colour Single-Sided (per page)"
                  prefix="₹"
                  keyboardType="decimal-pad"
                  value={colorSingle}
                  onChangeText={setColorSingle}
                  placeholder="0.00"
                  style={isDesktop ? styles.half : undefined}
                />
                <FormField
                  label="Colour Duplex (per page)"
                  prefix="₹"
                  keyboardType="decimal-pad"
                  value={colorDuplex}
                  onChangeText={setColorDuplex}
                  placeholder="0.00"
                  style={isDesktop ? styles.half : undefined}
                />
              </View>

              <FormField
                label="Average Prep Time (minutes)"
                keyboardType="number-pad"
                leftIcon="time-outline"
                value={avgPrepMins}
                onChangeText={(v) => setAvgPrepMins(v.replace(/[^0-9]/g, ''))}
                placeholder="e.g. 15"
              />

              <TouchableOpacity
                activeOpacity={0.85}
                disabled={savingRates}
                onPress={handleSavePrintRatesSubmit}
                style={styles.saveRatesBtn}
              >
                {savingRates ? (
                  <ActivityIndicator size="small" color={COLORS.textInverse} />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle-outline" size={18} color={COLORS.accent} />
                    <Text style={styles.saveRatesText}>Save Print Rates</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>

      <ProductModal
        visible={modalVisible}
        product={editingProduct}
        categories={categories}
        saving={savingProduct}
        onSave={handleSave}
        onClose={() => {
          setModalVisible(false);
          setEditingProduct(null);
        }}
      />

      <ConfirmModal
        visible={Boolean(deleteTarget)}
        title="Delete Product"
        message={`Remove "${deleteTarget?.product_name || 'this product'}" from your live catalogue?`}
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },
  subHeader: {
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingTop: 12,
    paddingBottom: 12,
  },
  subHeaderInner: {
    width: '100%',
    maxWidth: 1180,
    alignSelf: 'center',
  },
  subTabs: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  subTabBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    minHeight: 40,
  },
  subTabBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  subTabText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  subTabTextActive: {
    color: COLORS.textInverse,
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    borderRadius: RADII.md,
    paddingHorizontal: 12,
    minHeight: 44,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.text,
    paddingVertical: 8,
  },
  webReset: {
    outlineStyle: 'none',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.accent,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADII.md,
    minHeight: 44,
  },
  addBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.primary,
  },
  catScroll: {
    paddingHorizontal: 16,
    paddingTop: 10,
    gap: 8,
  },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  catChipActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  catChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  catChipTextActive: {
    color: COLORS.primary,
    fontWeight: '800',
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  contentDesktop: {
    padding: 24,
  },
  inner: {
    width: '100%',
    maxWidth: 1180,
    alignSelf: 'center',
  },
  notice: {
    marginBottom: 12,
  },

  // Desktop Table
  tableCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceAlt,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  th: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  cellProduct: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingRight: 10,
  },
  thumb: {
    width: 44,
    height: 44,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.surfaceAlt,
  },
  thumbPlaceholder: {
    width: 44,
    height: 44,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  productInfo: {
    flex: 1,
  },
  cellText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },

  // Mobile Cards
  cardList: {
    gap: 12,
  },
  productCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  thumbLg: {
    width: 58,
    height: 58,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceAlt,
  },
  thumbLgPlaceholder: {
    width: 58,
    height: 58,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardMeta: {
    flex: 1,
  },
  productName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 5,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginTop: 6,
  },
  priceText: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.primary,
  },
  mrpText: {
    fontSize: 12,
    color: COLORS.textMuted,
    textDecorationLine: 'line-through',
  },
  productUnit: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  cardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  stockControl: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stockLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginRight: 2,
  },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stockValue: {
    minWidth: 28,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
  },
  stockLow: {
    color: COLORS.danger,
  },
  rowActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    width: 92,
    justifyContent: 'flex-end',
  },
  iconActionBtn: {
    width: 38,
    height: 38,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconActionDanger: {
    backgroundColor: COLORS.dangerBg,
  },

  // Print Rates
  ratesCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADII.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
    maxWidth: 720,
  },
  ratesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  ratesIconBox: {
    width: 44,
    height: 44,
    borderRadius: RADII.md,
    backgroundColor: COLORS.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ratesTitleBlock: {
    flex: 1,
  },
  ratesTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  ratesSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  acceptPrintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    marginBottom: 16,
    gap: 12,
  },
  acceptPrintCopy: {
    flex: 1,
  },
  acceptPrintTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  acceptPrintSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  ratesGridRow: {
    flexDirection: 'row',
    gap: 12,
  },
  half: {
    flex: 1,
  },
  saveRatesBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    borderRadius: RADII.md,
    minHeight: 48,
    marginTop: 6,
  },
  saveRatesText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textInverse,
  },
});
