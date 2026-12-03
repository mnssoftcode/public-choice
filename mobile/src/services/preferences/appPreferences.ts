import * as SecureStore from 'expo-secure-store';

export type LanguageCode = 'en' | 'hi' | 'bn' | 'pa' | 'ta' | 'te';

const LANGUAGE_KEY = 'public-choice.preferred-language';

const SUPPORTED_PREFERENCE_CODES: LanguageCode[] = [
  'en',
  'hi',
  'bn',
  'pa',
  'ta',
  'te',
];

export const appPreferences = {
  async getLanguage(): Promise<LanguageCode> {
    const saved = await SecureStore.getItemAsync(LANGUAGE_KEY);

    return SUPPORTED_PREFERENCE_CODES.includes(saved as LanguageCode)
      ? (saved as LanguageCode)
      : 'en';
  },

  async setLanguage(language: LanguageCode): Promise<void> {
    await SecureStore.setItemAsync(LANGUAGE_KEY, language);
  },
};
