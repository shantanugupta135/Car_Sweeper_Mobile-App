import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback } from 'react';
import { Alert, Pressable, StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LANGUAGE_KEY } from '@/services/i18n';
import { Screen } from '@/components/Screen';
import { AppHeader } from '@/components/AppHeader';
import { Card } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { SecondaryButton } from '@/components/SecondaryButton';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/context/AuthContext';
import { subscriptionService, vehicleService } from '@/services';
import { typeIcons } from '@/components/VehicleSwitcher';
import { colors, fonts, radius } from '@/constants/theme';

export default function Profile() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { user, logout } = useAuth();
  const vehicles = useApi(() => vehicleService.list());
  const subscription = useApi(() => subscriptionService.getCurrent());

  useFocusEffect(
    useCallback(() => {
      vehicles.refetch();
      subscription.refetch();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
  );

  const removeVehicle = (vehicleId: string, name: string) => {
    Alert.alert('Remove vehicle?', `${name} will be removed from your garage.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          await vehicleService.remove(vehicleId);
          vehicles.refetch();
        },
      },
    ]);
  };

  const confirmLogout = () => {
    Alert.alert(t('ownerProfile.logout') + '?', 'You can log back in any time.', [
      { text: 'Cancel', style: 'cancel' },
      { 
        text: t('ownerProfile.logout'), 
        style: 'destructive', 
        onPress: async () => {
          await logout();
          router.replace('/(auth)/login');
        } 
      },
    ]);
  };

  return (
    <Screen tabBarClearance>
      <AppHeader title={t('ownerProfile.title')} backable={false} />

      {/* Identity card */}
      <Card style={styles.identity}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{user?.avatarInitials ?? '?'}</Text>
        </View>
        <View style={styles.identityBody}>
          <Text style={styles.name}>{user?.name}</Text>
          <Text style={styles.detail}>{user?.email}</Text>
          <Text style={styles.detail}>{user?.phone}</Text>
        </View>
      </Card>

      {/* Subscription summary */}
      <Text style={styles.sectionTitle}>Subscription</Text>
      <Card onPress={() => router.push('/(tabs)/plans')} accessibilityLabel="View subscription plans" style={styles.subCard}>
        {subscription.data ? (
          <>
            <MaterialCommunityIcons name="shield-star" size={24} color={colors.primary} />
            <View style={styles.subBody}>
              <Text style={styles.subName}>{subscription.data.planName}</Text>
              <Text style={styles.detail}>
                ₹{subscription.data.pricePerMonthInr}/month · {subscription.data.daysRemaining} days left
              </Text>
            </View>
            <Badge label="Active" tone="success" icon="check" />
          </>
        ) : (
          <>
            <MaterialCommunityIcons name="shield-off-outline" size={24} color={colors.textMuted} />
            <View style={styles.subBody}>
              <Text style={styles.subName}>No active plan</Text>
              <Text style={styles.detail}>Choose a plan to start daily cleaning</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textMuted} />
          </>
        )}
      </Card>

      {/* Vehicles */}
      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>My Vehicles</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Add vehicle" onPress={() => router.push('/(tabs)/add-car')} hitSlop={8}>
          <Text style={styles.sectionLink}>+ Add</Text>
        </Pressable>
      </View>
      {(vehicles.data ?? []).map((v) => (
        <Card key={v.id} style={styles.vehicleRow}>
          <View style={styles.vehicleIcon}>
            <MaterialCommunityIcons name={typeIcons[v.type]} size={22} color={colors.accent} />
          </View>
          <View style={styles.vehicleBody}>
            <Text style={styles.vehicleName}>{v.name}</Text>
            <Text style={styles.detail}>
              {v.registrationNumber} · {v.societyName} · {v.parkingSlot}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Remove ${v.name}`}
            onPress={() => removeVehicle(v.id, v.name)}
            hitSlop={8}
          >
            <MaterialCommunityIcons name="trash-can-outline" size={20} color={colors.danger} />
          </Pressable>
        </Card>
      ))}

      {/* Menu */}
      <Text style={styles.sectionTitle}>Settings</Text>
      <Card onPress={() => router.push('/schedule')} accessibilityLabel="Schedule and pause" style={styles.menuRow}>
        <MaterialCommunityIcons name="calendar-clock" size={22} color={colors.accent} />
        <Text style={styles.menuText}>Schedule & Pause</Text>
        <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textMuted} />
      </Card>
      <Card onPress={() => router.push('/complaint')} accessibilityLabel="Report an issue" style={styles.menuRow}>
        <MaterialCommunityIcons name="shield-alert-outline" size={22} color={colors.warning} />
        <Text style={styles.menuText}>Report an Issue</Text>
        <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textMuted} />
      </Card>
      <Card style={styles.menuRow}>
        <MaterialCommunityIcons name="help-circle-outline" size={22} color={colors.textMuted} />
        <Text style={styles.menuText}>Help & Support</Text>
        <Text style={styles.soon}>Coming soon</Text>
      </Card>
      <Card style={styles.menuRow}>
        <MaterialCommunityIcons name="information-outline" size={22} color={colors.textMuted} />
        <Text style={styles.menuText}>About CarsGlow</Text>
        <Text style={styles.soon}>v1.0.0</Text>
      </Card>

      <Text style={styles.sectionTitle}>{t('ownerProfile.languageLabel')}</Text>
      <View style={styles.langSelectorGrid}>
        <TouchableOpacity
          style={[styles.langCard, i18n.language === 'en' && styles.langCardActive]}
          onPress={async () => {
            await AsyncStorage.setItem(LANGUAGE_KEY, 'en');
            i18n.changeLanguage('en');
          }}
        >
          <Text style={[styles.langText, i18n.language === 'en' && styles.langTextActive]}>English</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.langCard, i18n.language === 'hi' && styles.langCardActive]}
          onPress={async () => {
            await AsyncStorage.setItem(LANGUAGE_KEY, 'hi');
            i18n.changeLanguage('hi');
          }}
        >
          <Text style={[styles.langText, i18n.language === 'hi' && styles.langTextActive]}>हिंदी</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.logoutWrap}>
        <SecondaryButton title={t('ownerProfile.logout')} onPress={confirmLogout} tone="danger" icon="logout" />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  identity: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 24 },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontFamily: fonts.extraBold, fontSize: 20, color: colors.onPrimary },
  identityBody: { flex: 1 },
  name: { fontFamily: fonts.bold, fontSize: 18, color: colors.text },
  detail: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, marginTop: 1 },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 14, color: colors.text, marginBottom: 10 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 24 },
  sectionLink: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.primary },
  subCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  subBody: { flex: 1 },
  subName: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  vehicleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  vehicleIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vehicleBody: { flex: 1 },
  vehicleName: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.text },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  menuText: { flex: 1, fontFamily: fonts.semiBold, fontSize: 14, color: colors.text },
  soon: { fontFamily: fonts.regular, fontSize: 11, color: colors.textMuted },
  logoutWrap: { marginTop: 24 },
  langSelectorGrid: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  langCard: { 
    flex: 1, 
    height: 48,
    borderRadius: radius.md, 
    backgroundColor: colors.surface, 
    borderWidth: 1.5,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center'
  },
  langCardActive: {
    borderColor: colors.primary,
    backgroundColor: 'rgba(46,158,68,0.06)'
  },
  langText: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.textMuted },
  langTextActive: { color: colors.primary, fontFamily: fonts.bold },
});
