import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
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
import BrandLogo from '../components/BrandLogo';
import ErrorNotice from '../components/ErrorNotice';
import FormField from '../components/FormField';

const HIGHLIGHTS = [
  {
    icon: 'flash-outline',
    title: 'Real-Time Order Queue',
    subtitle: 'Receive, accept, and track live orders and printing jobs instantly.',
  },
  {
    icon: 'pricetags-outline',
    title: 'Catalogue & Print Rates',
    subtitle: 'Manage pricing, stock availability, and per-page printing rates.',
  },
  {
    icon: 'wallet-outline',
    title: 'Transparent Payouts',
    subtitle: 'Track daily sales, earnings, and settlement history securely.',
  },
];

export default function LoginScreen() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= DESKTOP_BREAKPOINT;

  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setNotice('');
  };

  const handleSubmit = async () => {
    setError('');
    setNotice('');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (mode === 'signup' && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signin') {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (signInError) {
          setError(signInError.message || 'Unable to sign in. Please check your credentials.');
        }
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: { role: 'merchant' },
          },
        });
        if (signUpError) {
          setError(signUpError.message || 'Unable to create your account.');
        } else if (!data?.session) {
          setNotice(
            'Account created. Please check your email inbox to confirm your address, then sign in.'
          );
          setMode('signin');
          setPassword('');
          setConfirmPassword('');
        }
      }
    } catch (err) {
      setError(err?.message || 'Unexpected error communicating with Supabase.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setError('');
    setNotice('');
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Enter your registered email address first to reset your password.');
      return;
    }

    setResetLoading(true);
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(cleanEmail);
      if (resetError) {
        setError(resetError.message || 'Could not send reset email.');
      } else {
        setNotice('Password reset instructions have been sent to your email.');
      }
    } catch (err) {
      setError(err?.message || 'Failed to request password reset.');
    } finally {
      setResetLoading(false);
    }
  };

  const authCard = (
    <View style={[styles.card, SHADOWS.elevated]}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>
          {mode === 'signin' ? 'Merchant Sign In' : 'Create Merchant Account'}
        </Text>
        <Text style={styles.cardSubtitle}>
          {mode === 'signin'
            ? 'Access your QuicBe store dashboard, live orders, and payouts.'
            : 'Register your account to start your 3-step shop onboarding.'}
        </Text>
      </View>

      <View style={styles.segmented}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => switchMode('signin')}
          style={[styles.segBtn, mode === 'signin' && styles.segBtnActive]}
        >
          <Text style={[styles.segText, mode === 'signin' && styles.segTextActive]}>
            Sign In
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => switchMode('signup')}
          style={[styles.segBtn, mode === 'signup' && styles.segBtnActive]}
        >
          <Text style={[styles.segText, mode === 'signup' && styles.segTextActive]}>
            Sign Up
          </Text>
        </TouchableOpacity>
      </View>

      <ErrorNotice message={error} onDismiss={() => setError('')} style={styles.notice} />
      <ErrorNotice
        message={notice}
        type="success"
        onDismiss={() => setNotice('')}
        style={styles.notice}
      />

      <FormField
        label="Email Address"
        required
        leftIcon="mail-outline"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={(v) => {
          setEmail(v);
          if (error) setError('');
        }}
        placeholder="merchant@domain.com"
      />

      <FormField
        label="Password"
        required
        leftIcon="lock-closed-outline"
        secureTextEntry
        autoCapitalize="none"
        value={password}
        onChangeText={(v) => {
          setPassword(v);
          if (error) setError('');
        }}
        placeholder="Minimum 6 characters"
      />

      {mode === 'signup' ? (
        <FormField
          label="Confirm Password"
          required
          leftIcon="shield-checkmark-outline"
          secureTextEntry
          autoCapitalize="none"
          value={confirmPassword}
          onChangeText={(v) => {
            setConfirmPassword(v);
            if (error) setError('');
          }}
          placeholder="Re-enter password"
        />
      ) : (
        <TouchableOpacity
          activeOpacity={0.75}
          disabled={resetLoading}
          onPress={handleForgotPassword}
          style={styles.forgotBtn}
        >
          <Text style={styles.forgotText}>
            {resetLoading ? 'Sending reset link...' : 'Forgot password?'}
          </Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity
        activeOpacity={0.88}
        disabled={loading}
        onPress={handleSubmit}
        style={styles.primaryBtn}
      >
        {loading ? (
          <ActivityIndicator size="small" color={COLORS.textInverse} />
        ) : (
          <View style={styles.primaryBtnInner}>
            <Text style={styles.primaryBtnText}>
              {mode === 'signin' ? 'Sign In to Dashboard' : 'Create Account'}
            </Text>
            <Ionicons name="arrow-forward" size={18} color={COLORS.accent} />
          </View>
        )}
      </TouchableOpacity>

      <View style={styles.securityNote}>
        <Ionicons name="lock-closed" size={13} color={COLORS.primary} />
        <Text style={styles.securityText}>
          Secured by Supabase Authentication & Row Level Security
        </Text>
      </View>
    </View>
  );

  if (isDesktop) {
    return (
      <View style={styles.splitRoot}>
        <View style={styles.heroPanel}>
          <BrandLogo size={54} showWordmark dark subtitle="MERCHANT PORTAL" />

          <View style={styles.heroCopy}>
            <View style={styles.accentRule} />
            <Text style={styles.heroHeading}>
              Run your store at{'\n'}
              <Text style={styles.heroHeadingGold}>QuicBe speed.</Text>
            </Text>
            <Text style={styles.heroBody}>
              Manage incoming orders, live inventory, printing centre queues, and verified payouts from one fast workspace across web, Android, and iOS.
            </Text>
          </View>

          <View style={styles.highlightsList}>
            {HIGHLIGHTS.map((item) => (
              <View key={item.title} style={styles.highlightRow}>
                <View style={styles.highlightIcon}>
                  <Ionicons name={item.icon} size={20} color={COLORS.accent} />
                </View>
                <View style={styles.highlightCopy}>
                  <Text style={styles.highlightTitle}>{item.title}</Text>
                  <Text style={styles.highlightSub}>{item.subtitle}</Text>
                </View>
              </View>
            ))}
          </View>

          <Text style={styles.heroFooter}>QuicBe Merchant · com.quicbe.merchant</Text>
        </View>

        <KeyboardAvoidingView
          style={styles.formPanel}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.formPanelScroll}
            keyboardShouldPersistTaps="handled"
          >
            {authCard}
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.mobileRoot}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.mobileScroll}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.mobileHero}>
            <BrandLogo size={56} showWordmark dark subtitle="MERCHANT PORTAL" />
            <View style={styles.accentRuleMobile} />
            <Text style={styles.mobileHeroText}>
              Fast order fulfilment, live stock control, and printing queue tools for QuicBe partners.
            </Text>
          </View>
          <View style={styles.mobileCardWrap}>{authCard}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },

  // Desktop Split
  splitRoot: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
  },
  heroPanel: {
    flex: 1.05,
    maxWidth: 560,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 44,
    paddingVertical: 40,
    justifyContent: 'space-between',
  },
  heroCopy: {
    marginVertical: 24,
  },
  accentRule: {
    width: 48,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.accent,
    marginBottom: 18,
  },
  heroHeading: {
    fontSize: 36,
    fontWeight: '800',
    color: COLORS.textInverse,
    lineHeight: 44,
    letterSpacing: -0.8,
  },
  heroHeadingGold: {
    color: COLORS.accent,
  },
  heroBody: {
    fontSize: 15,
    color: COLORS.whiteAlpha70,
    lineHeight: 23,
    marginTop: 14,
    maxWidth: 420,
  },
  highlightsList: {
    gap: 16,
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADII.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.whiteAlpha16,
  },
  highlightIcon: {
    width: 40,
    height: 40,
    borderRadius: RADII.md,
    backgroundColor: COLORS.whiteAlpha10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  highlightCopy: {
    flex: 1,
  },
  highlightTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textInverse,
  },
  highlightSub: {
    fontSize: 12,
    color: COLORS.whiteAlpha70,
    marginTop: 2,
    lineHeight: 17,
  },
  heroFooter: {
    fontSize: 12,
    color: COLORS.whiteAlpha70,
    marginTop: 24,
  },
  formPanel: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },
  formPanelScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },

  // Mobile
  mobileRoot: {
    flex: 1,
    backgroundColor: COLORS.primary,
  },
  mobileScroll: {
    flexGrow: 1,
    backgroundColor: COLORS.surface,
  },
  mobileHero: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 44,
  },
  accentRuleMobile: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.accent,
    marginTop: 18,
    marginBottom: 10,
  },
  mobileHeroText: {
    fontSize: 13,
    color: COLORS.whiteAlpha70,
    lineHeight: 19,
  },
  mobileCardWrap: {
    paddingHorizontal: 16,
    marginTop: -24,
    paddingBottom: 28,
  },

  // Shared Auth Card
  card: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: COLORS.card,
    borderRadius: RADII.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 24,
  },
  cardHeader: {
    marginBottom: 18,
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: -0.3,
  },
  cardSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 5,
    lineHeight: 19,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 16,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: RADII.sm,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 40,
  },
  segBtnActive: {
    backgroundColor: COLORS.primary,
  },
  segText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  segTextActive: {
    color: COLORS.textInverse,
  },
  notice: {
    marginBottom: 14,
  },
  forgotBtn: {
    alignSelf: 'flex-end',
    marginTop: -6,
    marginBottom: 16,
    paddingVertical: 4,
  },
  forgotText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  primaryBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADII.md,
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    marginTop: 4,
  },
  primaryBtnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textInverse,
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  securityText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
});
