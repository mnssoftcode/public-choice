
import { Tabs, TabList, TabSlot, TabTrigger } from 'expo-router/ui';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FloatingTabButton } from '../../components/layout/FloatingTabButton';
import { useAppTheme } from '../../theme/ThemeProvider';

export default function TabLayout() {
  const { mode } = useAppTheme();
  const insets = useSafeAreaInsets();

  const dockBackground =
    mode === 'dark'
      ? 'rgba(38, 38, 38, 0.94)'
      : 'rgba(255, 255, 255, 0.92)';

  return (
    <Tabs style={styles.container}>
      <View style={styles.slot}>
        <TabSlot />
      </View>

      <TabList
        style={[
          styles.dock,
          {
            backgroundColor: dockBackground,
            bottom: Math.max(insets.bottom, 10) + 10,
            shadowColor: '#000000',
          },
        ]}
      >
        <TabTrigger name="home" href="/(tabs)" asChild>
          <FloatingTabButton
            icon="home-outline"
            activeIcon="home"
            label="Home"
          />
        </TabTrigger>

        <TabTrigger name="rankings" href="/(tabs)/rankings" asChild>
          <FloatingTabButton
            icon="trophy-outline"
            activeIcon="trophy"
            label="Rankings"
          />
        </TabTrigger>

        <TabTrigger name="propose" href="/(tabs)/propose" asChild>
          <FloatingTabButton
            icon="add-circle-outline"
            activeIcon="add-circle"
            label="Propose"
          />
        </TabTrigger>

        <TabTrigger name="search" href="/(tabs)/search" asChild>
          <FloatingTabButton
            icon="search-outline"
            activeIcon="search"
            label="Search"
          />
        </TabTrigger>

        <TabTrigger name="identity" href="/(tabs)/identity" asChild>
          <FloatingTabButton
            icon="person-circle-outline"
            activeIcon="person-circle"
            label="Identity"
          />
        </TabTrigger>
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  slot: {
    flex: 1,
    // paddingBottom: 96,
  },
  dock: {
    position: 'absolute',
    left: 16,
    right: 16,
    maxWidth: 370,
    alignSelf: 'center',
    minHeight: 60,
    borderRadius: 999,
    padding: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.12,
    shadowRadius: 22,
    elevation: 7,
  },
});
