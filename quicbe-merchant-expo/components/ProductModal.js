import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADII, SHADOWS } from '../theme/colors';
import { UNIT_OPTIONS, isValidImageUrl } from '../utils/format';
import ErrorNotice from './ErrorNotice';
import FormField from './FormField';
import OptionPicker from './OptionPicker';

const EMPTY_FORM = {
  product_name: '',
  description: '',
  category_id: '',
  mrp: '',
  selling_price: '',
  stock: '0',
  unit: 'piece',
  gst_rate: '0',
  image_url: '',
  is_available: true,
};

export default function ProductModal({
  visible,
  product,
  categories = [],
  saving = false,
  onSave,
  onClose,
}) {
  const isEditing = Boolean(product?.id);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');

  useEffect(() => {
    if (visible) {
      setError('');
      if (product) {
        setForm({
          product_name: product.product_name || '',
          description: product.description || '',
          category_id: product.category_id || '',
          mrp: product.mrp !== null && product.mrp !== undefined ? String(product.mrp) : '',
          selling_price:
            product.selling_price !== null && product.selling_price !== undefined
              ? String(product.selling_price)
              : '',
          stock:
            product.stock !== null && product.stock !== undefined
              ? String(product.stock)
              : '0',
          unit: product.unit || 'piece',
          gst_rate:
            product.gst_rate !== null && product.gst_rate !== undefined
              ? String(product.gst_rate)
              : '0',
          image_url: product.image_url || '',
          is_available: product.is_available !== false,
        });
      } else {
        setForm(EMPTY_FORM);
      }
    }
  }, [visible, product]);

  const setField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (error) setError('');
  };

  const categoryOptions = categories.map((cat) => ({
    value: cat.id,
    label: cat.name || cat.category_name || 'Category',
  }));

  const handleSave = () => {
    const name = form.product_name.trim();
    const mrp = Number(form.mrp);
    const sellingPrice = Number(form.selling_price);
    const stock = Number(form.stock);
    const gstRate = form.gst_rate.trim() === '' ? 0 : Number(form.gst_rate);

    if (!name) {
      setError('Product name is required.');
      return;
    }
    if (!Number.isFinite(sellingPrice) || sellingPrice <= 0) {
      setError('Please enter a valid selling price greater than 0.');
      return;
    }
    if (form.mrp.trim() !== '' && (!Number.isFinite(mrp) || mrp < sellingPrice)) {
      setError('MRP should be equal to or greater than the selling price.');
      return;
    }
    if (!Number.isFinite(stock) || stock < 0 || !Number.isInteger(stock)) {
      setError('Stock must be a whole number (0 or higher).');
      return;
    }
    if (!Number.isFinite(gstRate) || gstRate < 0 || gstRate > 100) {
      setError('GST rate must be between 0 and 100.');
      return;
    }
    if (form.image_url.trim() && !isValidImageUrl(form.image_url.trim())) {
      setError('Image URL must start with https:// or http://');
      return;
    }

    onSave({
      product_name: name,
      description: form.description.trim() || null,
      category_id: form.category_id || null,
      mrp: form.mrp.trim() === '' ? sellingPrice : mrp,
      selling_price: sellingPrice,
      stock,
      unit: form.unit || 'piece',
      gst_rate: gstRate,
      image_url: form.image_url.trim() || null,
      is_available: Boolean(form.is_available),
    });
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={styles.backdrop} onPress={saving ? undefined : onClose}>
          <Pressable style={[styles.sheet, SHADOWS.elevated]} onPress={(e) => e.stopPropagation()}>
            <View style={styles.header}>
              <View>
                <Text style={styles.title}>{isEditing ? 'Edit Product' : 'Add New Product'}</Text>
                <Text style={styles.subtitle}>
                  Saved directly to your live Supabase catalogue
                </Text>
              </View>
              <TouchableOpacity
                onPress={onClose}
                disabled={saving}
                style={styles.closeBtn}
                accessibilityLabel="Close product form"
              >
                <Ionicons name="close" size={20} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
              <ErrorNotice message={error} onDismiss={() => setError('')} style={styles.notice} />

              <FormField
                label="Product Name"
                required
                value={form.product_name}
                onChangeText={(v) => setField('product_name', v)}
                placeholder="Enter product name"
              />

              <FormField
                label="Description"
                optional
                multiline
                numberOfLines={3}
                value={form.description}
                onChangeText={(v) => setField('description', v)}
                placeholder="Brief details about pack size, brand, or specs"
              />

              <View style={styles.rowTwo}>
                <OptionPicker
                  label="Category"
                  optional
                  value={form.category_id}
                  options={categoryOptions}
                  onSelect={(v) => setField('category_id', v)}
                  placeholder="Select category"
                  emptyText="No categories found in Supabase."
                  style={styles.half}
                />
                <OptionPicker
                  label="Unit"
                  value={form.unit}
                  options={UNIT_OPTIONS}
                  onSelect={(v) => setField('unit', v)}
                  placeholder="Unit"
                  style={styles.half}
                />
              </View>

              <View style={styles.rowTwo}>
                <FormField
                  label="MRP"
                  prefix="₹"
                  keyboardType="decimal-pad"
                  value={form.mrp}
                  onChangeText={(v) => setField('mrp', v)}
                  placeholder="0.00"
                  style={styles.half}
                />
                <FormField
                  label="Selling Price"
                  required
                  prefix="₹"
                  keyboardType="decimal-pad"
                  value={form.selling_price}
                  onChangeText={(v) => setField('selling_price', v)}
                  placeholder="0.00"
                  style={styles.half}
                />
              </View>

              <View style={styles.rowTwo}>
                <FormField
                  label="Stock Quantity"
                  required
                  keyboardType="number-pad"
                  value={form.stock}
                  onChangeText={(v) => setField('stock', v.replace(/[^0-9]/g, ''))}
                  placeholder="0"
                  style={styles.half}
                />
                <FormField
                  label="GST Rate (%)"
                  optional
                  keyboardType="decimal-pad"
                  value={form.gst_rate}
                  onChangeText={(v) => setField('gst_rate', v)}
                  placeholder="0"
                  style={styles.half}
                />
              </View>

              <FormField
                label="Product Image URL"
                optional
                autoCapitalize="none"
                keyboardType="url"
                value={form.image_url}
                onChangeText={(v) => setField('image_url', v)}
                placeholder="https://..."
                helper="Paste a public HTTPS image link (optional)."
              />

              {isValidImageUrl(form.image_url) ? (
                <View style={styles.previewWrap}>
                  <Image
                    source={{ uri: form.image_url.trim() }}
                    style={styles.previewImg}
                    resizeMode="cover"
                  />
                  <Text style={styles.previewLabel}>Image Preview</Text>
                </View>
              ) : null}

              <View style={styles.toggleRow}>
                <View style={styles.toggleText}>
                  <Text style={styles.toggleTitle}>Available for Orders</Text>
                  <Text style={styles.toggleSub}>
                    Customers can order this item when toggled on
                  </Text>
                </View>
                <Switch
                  value={Boolean(form.is_available)}
                  onValueChange={(v) => setField('is_available', v)}
                  trackColor={{ false: COLORS.neutralBorder, true: COLORS.primaryMid }}
                  thumbColor={form.is_available ? COLORS.accent : COLORS.card}
                />
              </View>
            </ScrollView>

            <View style={styles.footer}>
              <TouchableOpacity
                activeOpacity={0.8}
                disabled={saving}
                onPress={onClose}
                style={styles.cancelBtn}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.85}
                disabled={saving}
                onPress={handleSave}
                style={styles.saveBtn}
              >
                {saving ? (
                  <ActivityIndicator size="small" color={COLORS.textInverse} />
                ) : (
                  <Text style={styles.saveText}>
                    {isEditing ? 'Save Changes' : 'Add Product'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  backdrop: {
    flex: 1,
    backgroundColor: COLORS.backdrop,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  sheet: {
    width: '100%',
    maxWidth: 560,
    maxHeight: '90%',
    backgroundColor: COLORS.card,
    borderRadius: RADII.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  notice: {
    marginBottom: 14,
  },
  rowTwo: {
    flexDirection: 'row',
    gap: 12,
  },
  half: {
    flex: 1,
  },
  previewWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
    gap: 12,
  },
  previewImg: {
    width: 56,
    height: 56,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.surfaceAlt,
  },
  previewLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
  },
  toggleText: {
    flex: 1,
    marginRight: 12,
  },
  toggleTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  toggleSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  cancelBtn: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    backgroundColor: COLORS.card,
    minHeight: 46,
    justifyContent: 'center',
  },
  cancelText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  saveBtn: {
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: RADII.md,
    backgroundColor: COLORS.primary,
    minHeight: 46,
    minWidth: 130,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textInverse,
  },
});
