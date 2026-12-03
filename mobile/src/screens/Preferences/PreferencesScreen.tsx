import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { Ionicons } from '@react-native-vector-icons/ionicons';

import { AppScreen } from '../../components/ui/AppScreen';
import { AppText } from '../../components/ui/AppText';
import { AppCard } from '../../components/ui/AppCard';
import { AppInput } from '../../components/ui/AppInput';
import { AppBadge } from '../../components/ui/AppBadge';
import { AppButton } from '../../components/ui/AppButton';
import { EmptyState } from '../../components/ui/EmptyState';
import { useAppTheme } from '../../theme/ThemeProvider';
import { useGoBack } from '../../navigation/useGoBack';
import { authService } from '../../services/auth/authService';
import { appPreferences, type LanguageCode } from '../../services/preferences/appPreferences';
import { COUNTRIES, type CountryOption } from '../../data/countries';

const LANGUAGES: { code: LanguageCode; name: string; nativeName: string }[] = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు' },
];

export function PreferencesScreen() {
  const goBack = useGoBack('/(tabs)/identity');
  const { colors } = useAppTheme();
  const [countryCode, setCountryCode] = useState('IN');
  const [language, setLanguage] = useState<LanguageCode>('en');
  const [loading, setLoading] = useState(true);
  const [savingCountry, setSavingCountry] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [countryModalVisible, setCountryModalVisible] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');

  const selectedCountry = useMemo(
    () => COUNTRIES.find((country) => country.code === countryCode) ?? { code: countryCode, name: countryCode },
    [countryCode],
  );

  const filteredCountries = useMemo(() => {
    const query = countrySearch.trim().toLowerCase();
    if (!query) return COUNTRIES;
    return COUNTRIES.filter((country) =>
      country.name.toLowerCase().includes(query) || country.code.toLowerCase().includes(query),
    );
  }, [countrySearch]);

  const loadPreferences = useCallback(async () => {
    try {
      const [userResponse, savedLanguage] = await Promise.all([
        authService.getCurrentUser(),
        appPreferences.getLanguage(),
      ]);
      setCountryCode(userResponse.user.countryCode);
      setLanguage(savedLanguage);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'We couldn’t load your preferences.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => void loadPreferences(), 0);
    return () => clearTimeout(timer);
  }, [loadPreferences]);

  const saveCountry = async (country: CountryOption) => {
    setSavingCountry(true);
    try {
      const response = await authService.updateCountryCode(country.code);
      setCountryCode(response.user.countryCode);
      setCountryModalVisible(false);
      setCountrySearch('');
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'We couldn’t update your country. Please try again.');
    } finally {
      setSavingCountry(false);
    }
  };

  const saveLanguage = async (code: LanguageCode) => {
    try {
      await appPreferences.setLanguage(code);
      setLanguage(code);
    } catch {
      setError('We couldn’t save your preferred language on this device.');
    }
  };

  if (loading) {
    return (
      <AppScreen scroll={false} contentContainerStyle={styles.loadingContainer}>
        <ActivityIndicator color={colors.primary} />
        <AppText variant="bodySmall" tone="secondary">Loading your preferences...</AppText>
      </AppScreen>
    );
  }

  return (
    <AppScreen>
      <View style={styles.container}>
        <Pressable onPress={() => goBack()} style={styles.back}>
          <Ionicons name="arrow-back" size={19} color={colors.textSecondary} />
          <AppText variant="bodySmall" tone="secondary">Back to settings</AppText>
        </Pressable>

        <View style={styles.heading}>
          <AppText variant="display">Language & Country</AppText>
          <AppText variant="bodySmall" tone="secondary">
            Choose your preferred language and the country linked to your account.
          </AppText>
        </View>

        {error ? <AppText variant="bodySmall" style={{ color: colors.dangerText }}>{error}</AppText> : null}

        <AppCard padding={18} style={styles.card}>
          <View style={styles.sectionHeading}>
            <View style={[styles.iconWrap, { backgroundColor: colors.inset }]}><Ionicons name="language-outline" size={21} color={colors.textPrimary} /></View>
            <View style={styles.sectionCopy}>
              <AppText variant="subheading">Preferred language</AppText>
              <AppText variant="caption" tone="secondary">Choose the language you would prefer to use.</AppText>
            </View>
          </View>

          <View style={styles.languageList}>
            {LANGUAGES.map((item) => {
              const selected = language === item.code;
              return (
                <Pressable
                  key={item.code}
                  onPress={() => void saveLanguage(item.code)}
                  style={[styles.languageRow, { backgroundColor: selected ? colors.surfaceMuted : colors.surfaceElevated, borderColor: selected ? colors.borderStrong : colors.border }]}
                >
                  <View style={styles.languageCopy}>
                    <AppText variant="bodyMedium">{item.nativeName}</AppText>
                    <AppText variant="caption" tone="muted">{item.name}</AppText>
                  </View>
                  {selected ? <Ionicons name="checkmark-circle" size={21} color={colors.textPrimary} /> : <Ionicons name="ellipse-outline" size={20} color={colors.textMuted} />}
                </Pressable>
              );
            })}
          </View>

          <AppText variant="caption" tone="muted" style={styles.note}>
            Your preferred language is saved on this device. The app currently displays in English; translations will be enabled as they are added.
          </AppText>
          <AppBadge label="English interface currently available" />
        </AppCard>

        <AppCard padding={18} style={styles.card}>
          <View style={styles.sectionHeading}>
            <View style={[styles.iconWrap, { backgroundColor: colors.inset }]}><Ionicons name="globe-outline" size={21} color={colors.textPrimary} /></View>
            <View style={styles.sectionCopy}>
              <AppText variant="subheading">Your country</AppText>
              <AppText variant="caption" tone="secondary">This country is saved with your anonymous account.</AppText>
            </View>
          </View>

          <Pressable
            onPress={() => setCountryModalVisible(true)}
            disabled={savingCountry}
            style={[styles.countryButton, { backgroundColor: colors.surfaceMuted }]}
          >
            <View style={styles.countryCopy}>
              <AppText variant="bodyMedium">{selectedCountry.name}</AppText>
              <AppText variant="caption" tone="muted">{selectedCountry.code}</AppText>
            </View>
            {savingCountry ? <ActivityIndicator color={colors.primary} /> : <Ionicons name="chevron-forward" size={19} color={colors.textMuted} />}
          </Pressable>
          <AppText variant="caption" tone="muted">
            Changing your country updates your account preference. It does not change your existing votes or voting history.
          </AppText>
        </AppCard>
      </View>

      <Modal
        visible={countryModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setCountryModalVisible(false)}
      >
        <View style={[styles.modal, { backgroundColor: colors.background }]}>
          <View style={styles.modalHeader}>
            <View style={styles.sectionCopy}>
              <AppText variant="title">Choose your country</AppText>
              <AppText variant="caption" tone="secondary">Search by country name or code.</AppText>
            </View>
            <Pressable onPress={() => setCountryModalVisible(false)} accessibilityRole="button" accessibilityLabel="Close country selection">
              <Ionicons name="close-circle" size={28} color={colors.textMuted} />
            </Pressable>
          </View>
          <AppInput value={countrySearch} onChangeText={setCountrySearch} placeholder="Search countries..." autoCapitalize="none" />
          {filteredCountries.length > 0 ? (
            <FlatList
              data={filteredCountries}
              keyExtractor={(item) => item.code}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => {
                const selected = item.code === countryCode;
                return (
                  <Pressable
                    onPress={() => void saveCountry(item)}
                    disabled={savingCountry}
                    style={[styles.countryOption, { borderBottomColor: colors.border }]}
                  >
                    <View style={styles.countryCopy}>
                      <AppText variant="bodyMedium">{item.name}</AppText>
                      <AppText variant="caption" tone="muted">{item.code}</AppText>
                    </View>
                    {selected ? <Ionicons name="checkmark-circle" size={21} color={colors.textPrimary} /> : null}
                  </Pressable>
                );
              }}
            />
          ) : (
            <EmptyState title="No country found" description="Try another country name or two-letter code." />
          )}
          {savingCountry ? <View style={styles.savingRow}><ActivityIndicator color={colors.primary} /><AppText variant="caption" tone="secondary">Saving country...</AppText></View> : null}
          <AppButton title="Done" variant="secondary" fullWidth onPress={() => setCountryModalVisible(false)} />
        </View>
      </Modal>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  container: { gap: 16, paddingBottom: 48 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 7, alignSelf: 'flex-start', paddingVertical: 5 },
  heading: { gap: 6, marginBottom: 3 },
  card: { gap: 15, borderRadius: 22 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconWrap: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  sectionCopy: { flex: 1, gap: 3 },
  languageList: { gap: 8 },
  languageRow: { minHeight: 58, borderWidth: 1, borderRadius: 15, paddingHorizontal: 13, paddingVertical: 9, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  languageCopy: { gap: 2 },
  note: { lineHeight: 19 },
  countryButton: { minHeight: 62, borderRadius: 16, paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  countryCopy: { flex: 1, gap: 3 },
  modal: { flex: 1, paddingHorizontal: 20, paddingTop: 22, paddingBottom: 24, gap: 14 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  countryOption: { minHeight: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: StyleSheet.hairlineWidth, paddingHorizontal: 3 },
  savingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
});
