import { COLORS } from '../theme/colors';

export const BUSINESS_TYPES = [
  { value: 'grocery', label: 'Grocery', icon: 'basket-outline', description: 'Daily essentials, dairy, fresh produce & packaged goods' },
  { value: 'stationery', label: 'Stationery', icon: 'pencil-outline', description: 'Books, notebooks, office & school supplies' },
  { value: 'printing_centre', label: 'Printing Centre', icon: 'print-outline', description: 'B&W, colour printing, binding & document services' },
  { value: 'pharmacy', label: 'Pharmacy', icon: 'medkit-outline', description: 'Medicines, wellness & healthcare essentials' },
  { value: 'general', label: 'General', icon: 'storefront-outline', description: 'Multi-category neighbourhood retail store' },
];

export const UNIT_OPTIONS = [
  { value: 'piece', label: 'Piece' },
  { value: 'pack', label: 'Pack' },
  { value: 'kg', label: 'Kilogram (kg)' },
  { value: 'g', label: 'Gram (g)' },
  { value: 'L', label: 'Litre (L)' },
  { value: 'ml', label: 'Millilitre (ml)' },
  { value: 'box', label: 'Box' },
  { value: 'dozen', label: 'Dozen' },
  { value: 'sheet', label: 'Sheet' },
  { value: 'copy', label: 'Copy' },
];

export const ORDER_TABS = [
  { key: 'new', label: 'New' },
  { key: 'preparing', label: 'Preparing' },
  { key: 'ready', label: 'Ready' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
];

export function formatINR(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '₹0.00';
  const abs = Math.abs(num);
  const formatted = abs.toLocaleString('en-IN', {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return num < 0 ? `-₹${formatted}` : `₹${formatted}`;
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatBusinessType(value) {
  if (!value) return 'Store';
  const lower = String(value).toLowerCase();
  const match = BUSINESS_TYPES.find((item) => item.value === lower);
  if (match) return match.label;
  return String(value)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function getOrderBucket(status) {
  const s = String(status || '').toLowerCase().trim();
  if (['new', 'pending', 'placed', 'confirmed'].includes(s)) return 'new';
  if (['accepted', 'preparing', 'in_progress', 'packing'].includes(s)) return 'preparing';
  if (['ready', 'ready_for_pickup', 'dispatched', 'picked_up'].includes(s)) return 'ready';
  if (['completed', 'delivered'].includes(s)) return 'completed';
  if (['cancelled', 'canceled', 'rejected'].includes(s)) return 'cancelled';
  return 'new';
}

export function getOrderStatusMeta(status) {
  const s = String(status || '').toLowerCase().trim();
  switch (s) {
    case 'new':
    case 'pending':
    case 'placed':
    case 'confirmed':
      return {
        label: 'New Order',
        bg: COLORS.accentSoft,
        text: COLORS.accentText,
        border: COLORS.warningBorder,
        icon: 'notifications-outline',
      };
    case 'accepted':
      return {
        label: 'Accepted',
        bg: COLORS.infoBg,
        text: COLORS.info,
        border: COLORS.infoBorder,
        icon: 'checkmark-circle-outline',
      };
    case 'preparing':
    case 'in_progress':
    case 'packing':
      return {
        label: 'Preparing',
        bg: COLORS.warningBg,
        text: COLORS.warning,
        border: COLORS.warningBorder,
        icon: 'flame-outline',
      };
    case 'ready':
    case 'ready_for_pickup':
      return {
        label: 'Ready for Pickup',
        bg: COLORS.primarySoft,
        text: COLORS.primary,
        border: COLORS.successBorder,
        icon: 'bag-check-outline',
      };
    case 'picked_up':
    case 'dispatched':
      return {
        label: 'Picked Up',
        bg: COLORS.infoBg,
        text: COLORS.info,
        border: COLORS.infoBorder,
        icon: 'bicycle-outline',
      };
    case 'completed':
    case 'delivered':
      return {
        label: 'Completed',
        bg: COLORS.successBg,
        text: COLORS.success,
        border: COLORS.successBorder,
        icon: 'checkmark-done-outline',
      };
    case 'cancelled':
    case 'canceled':
    case 'rejected':
      return {
        label: s === 'rejected' ? 'Rejected' : 'Cancelled',
        bg: COLORS.dangerBg,
        text: COLORS.danger,
        border: COLORS.dangerBorder,
        icon: 'close-circle-outline',
      };
    default:
      return {
        label: status ? String(status).replace(/_/g, ' ') : 'Pending',
        bg: COLORS.neutralBg,
        text: COLORS.neutral,
        border: COLORS.neutralBorder,
        icon: 'ellipse-outline',
      };
  }
}

export function getVerificationMeta(merchant) {
  if (!merchant) {
    return {
      label: 'Not Set Up',
      bg: COLORS.neutralBg,
      text: COLORS.neutral,
      border: COLORS.neutralBorder,
      icon: 'alert-circle-outline',
    };
  }
  const status = String(merchant.verification_status || '').toLowerCase();
  if (merchant.is_verified === true || status === 'approved' || status === 'verified') {
    return {
      label: 'Verified',
      bg: COLORS.successBg,
      text: COLORS.success,
      border: COLORS.successBorder,
      icon: 'shield-checkmark-outline',
    };
  }
  if (status === 'rejected') {
    return {
      label: 'Action Required',
      bg: COLORS.dangerBg,
      text: COLORS.danger,
      border: COLORS.dangerBorder,
      icon: 'alert-circle-outline',
    };
  }
  return {
    label: 'Verification Pending',
    bg: COLORS.accentSoft,
    text: COLORS.accentText,
    border: COLORS.warningBorder,
    icon: 'time-outline',
  };
}

export function getPayoutStatusMeta(status) {
  const s = String(status || '').toLowerCase();
  if (['paid', 'processed', 'completed', 'settled'].includes(s)) {
    return {
      label: status ? String(status).replace(/_/g, ' ') : 'Paid',
      bg: COLORS.successBg,
      text: COLORS.success,
      border: COLORS.successBorder,
      icon: 'checkmark-circle-outline',
    };
  }
  if (['failed', 'rejected', 'reversed'].includes(s)) {
    return {
      label: status ? String(status).replace(/_/g, ' ') : 'Failed',
      bg: COLORS.dangerBg,
      text: COLORS.danger,
      border: COLORS.dangerBorder,
      icon: 'close-circle-outline',
    };
  }
  return {
    label: status ? String(status).replace(/_/g, ' ') : 'Pending',
    bg: COLORS.warningBg,
    text: COLORS.warning,
    border: COLORS.warningBorder,
    icon: 'time-outline',
  };
}

export function isValidImageUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  return trimmed.startsWith('https://') || trimmed.startsWith('http://');
}

export function toNullableNumber(val) {
  if (val === null || val === undefined || String(val).trim() === '') return null;
  const n = Number(String(val).trim());
  return Number.isFinite(n) ? n : null;
}

export function toNullableText(val) {
  if (val === null || val === undefined) return null;
  const s = String(val).trim();
  return s.length > 0 ? s : null;
}

export function isPrintingMerchant(merchant, printingCentre) {
  if (printingCentre) return true;
  const type = String(merchant?.business_type || '').toLowerCase();
  return type === 'printing_centre' || type === 'printing';
}
