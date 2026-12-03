import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@react-native-vector-icons/ionicons';

import { AppScreen } from '../../components/ui/AppScreen';
import { AppText } from '../../components/ui/AppText';
import { AppCard } from '../../components/ui/AppCard';
import { AppBadge } from '../../components/ui/AppBadge';
import { useAppTheme } from '../../theme/ThemeProvider';
import { useGoBack } from '../../navigation/useGoBack';

type Section = { title: string; body: string };

function LegalDocument({ title, subtitle, sections }: { title: string; subtitle: string; sections: Section[] }) {
  const goBack = useGoBack('/(tabs)/identity');
  const { colors } = useAppTheme();

  return (
    <AppScreen>
      <View style={styles.container}>
        <Pressable onPress={() => goBack()} style={styles.back}>
          <Ionicons name="arrow-back" size={19} color={colors.textSecondary} />
          <AppText variant="bodySmall" tone="secondary">Back to settings</AppText>
        </Pressable>
        <View style={styles.heading}>
          <AppText variant="display">{title}</AppText>
          <AppText variant="bodySmall" tone="secondary">{subtitle}</AppText>
          <AppBadge label="DRAFT · REVIEW BEFORE RELEASE" tone="warning" />
          <AppText variant="caption" tone="muted">These pages describe the current app behaviour and need owner and legal review before public release.</AppText>
        </View>
        {sections.map((section, index) => (
          <AppCard key={section.title} padding={17} style={styles.section}>
            <AppText variant="subheading">{index + 1}. {section.title}</AppText>
            <AppText variant="bodySmall" tone="secondary" style={styles.body}>{section.body}</AppText>
          </AppCard>
        ))}
      </View>
    </AppScreen>
  );
}

export function TermsScreen() {
  return (
    <LegalDocument
      title="Terms & Conditions"
      subtitle="The basic rules for using Public Choice."
      sections={[
        { title: 'Using Public Choice', body: 'Public Choice lets people explore categories, view people, suggest new people or categories, support suggestions, and vote. By using the app, you agree to use these features lawfully and respectfully.' },
        { title: 'Suggestions and community support', body: 'Suggestions should be relevant to the selected category and should contain accurate, respectful information. Community support helps eligible suggestions reach the publication requirements shown in the app. Support is not the same as a vote in a category.' },
        { title: 'Voting and category locks', body: 'An account can have one active vote in each category. After casting or changing a vote, that category has a seven-day change lock. The lock applies separately to each category. You may continue exploring and voting in other eligible categories.' },
        { title: 'Rankings', body: 'Public Choice rankings are calculated from votes recorded in the app. Rankings represent community voting activity; they are not a statement of a person’s overall worth, ability, or public popularity outside Public Choice.' },
        { title: 'Respectful use', body: 'Do not submit unlawful, abusive, discriminatory, misleading, or impersonating content. Do not attempt to manipulate support counts, interfere with voting, or disrupt the service.' },
        { title: 'Public information', body: 'Some profile biographies and images may be obtained from public sources, including Wikimedia projects. Available source and attribution details are stored with enriched images where provided. External information may be incomplete or change over time.' },
        { title: 'Availability and changes', body: 'We may update app features, content, and these terms as Public Choice develops. We aim to keep the service available, but uninterrupted access cannot be guaranteed.' },
      ]}
    />
  );
}

export function PrivacyScreen() {
  return (
    <LegalDocument
      title="Privacy Policy"
      subtitle="What information Public Choice uses and why."
      sections={[
        { title: 'Anonymous account', body: 'Public Choice creates an anonymous account using identifiers associated with your app installation and device. You do not need to provide an email address or phone number to use the current app. The server stores hashed versions of the installation and device identifiers, along with an anonymous account record.' },
        { title: 'Information stored', body: 'The service stores your anonymous account identifier and country code, the votes you cast and change, vote history, suggestions you submit, and support you give to suggestions. These records are needed to operate accounts, voting locks, community suggestions, and rankings.' },
        { title: 'Information on your device', body: 'The app stores its access token and installation identifier in the device’s secure storage. The server stores a hash of the access token rather than the raw token.' },
        { title: 'Public profile information', body: 'Person profiles may include biographies and images retrieved from public Wikimedia sources. The enrichment service searches using a person’s name and category. This profile information is separate from your private account credentials.' },
        { title: 'How information is used', body: 'Information is used to authenticate your anonymous account, save and display votes, enforce the seven-day category change lock, maintain vote history, operate suggestions and support, and calculate community rankings.' },
        { title: 'Country and language preferences', body: 'Your selected country code is stored with your anonymous account. Your preferred language selection is stored locally on your device. The current app interface is presented in English while additional translations are prepared.' },
        { title: 'Account recovery and deletion', body: 'Account recovery depends on the device and installation identifiers remaining available. The current app does not provide an in-app account deletion control. Removing the app should not be assumed to delete records already stored on the server.' },
        { title: 'Security and updates', body: 'The app uses secure device storage for its access token and the backend stores hashed authentication identifiers. No storage method or online service can be guaranteed to be completely secure. This policy may be updated as the service changes.' },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  container: { gap: 14, paddingBottom: 48 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 7, alignSelf: 'flex-start', paddingVertical: 5 },
  heading: { gap: 7, marginBottom: 4 },
  section: { gap: 9, borderRadius: 20 },
  body: { lineHeight: 22 },
});
