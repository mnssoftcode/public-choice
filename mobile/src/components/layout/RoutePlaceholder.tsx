import { StyleSheet, Text, View } from 'react-native';

type Props = {
  title: string;
  subtitle: string;
};

export default function RoutePlaceholder({ title, subtitle }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    color: '#171717',
    fontSize: 24,
    fontWeight: '700',
  },
  subtitle: {
    color: '#737373',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
});
