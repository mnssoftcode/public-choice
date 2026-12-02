import { Platform } from 'react-native';
import * as Application from 'expo-application';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

export type DevicePlatform = 'android' | 'ios';

export interface DeviceRegistrationIdentity {
  installationId: string;
  platform: DevicePlatform;
  deviceIdentity: string;
}

const INSTALLATION_ID_KEY = 'public_choice.installation_id';

async function getInstallationId(): Promise<string> {
  const storedId = await SecureStore.getItemAsync(INSTALLATION_ID_KEY);

  if (storedId) {
    return storedId;
  }

  const newId = Crypto.randomUUID();

  await SecureStore.setItemAsync(INSTALLATION_ID_KEY, newId);

  return newId;
}

async function getPlatformIdentity(): Promise<{
  platform: DevicePlatform;
  deviceIdentity: string;
}> {
  if (Platform.OS === 'android') {
    return {
      platform: 'android',
      deviceIdentity: Application.getAndroidId(),
    };
  }

  if (Platform.OS === 'ios') {
    const iosId = await Application.getIosIdForVendorAsync();

    if (!iosId) {
      throw new Error('Unable to retrieve the iOS vendor identifier.');
    }

    return {
      platform: 'ios',
      deviceIdentity: iosId,
    };
  }

  throw new Error('Public Choice supports Android and iOS only.');
}

export async function getDeviceRegistrationIdentity(): Promise<DeviceRegistrationIdentity> {
  const [installationId, platformIdentity] = await Promise.all([
    getInstallationId(),
    getPlatformIdentity(),
  ]);

  return {
    installationId,
    ...platformIdentity,
  };
}
