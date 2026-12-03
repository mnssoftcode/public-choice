import * as SecureStore from 'expo-secure-store';

import { apiRequest } from '../api/client';
import type { DeviceRegistrationIdentity } from './deviceIdentity';

const ACCESS_TOKEN_KEY = 'public_choice.access_token';

export interface AnonymousUser {
  id: string;
  countryCode: string;
  status: string;
  createdAt?: string;
}

export interface AnonymousAuthResponse {
  user: AnonymousUser;
  accessToken: string;
  tokenType: 'Bearer';
  restored: boolean;
}

export interface CurrentUserResponse {
  user: {
    id: string;
    countryCode: string;
    status: string;
  };
}

export const authService = {
  async registerOrRestore(
    identity: DeviceRegistrationIdentity,
  ): Promise<AnonymousAuthResponse> {
    const response = await apiRequest<AnonymousAuthResponse>(
      '/auth/anonymous',
      {
        method: 'POST',
        body: identity,
      },
    );

    await SecureStore.setItemAsync(
      ACCESS_TOKEN_KEY,
      response.accessToken,
    );

    return response;
  },

  async getAccessToken(): Promise<string | null> {
    return SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
  },

  async getCurrentUser(): Promise<CurrentUserResponse> {
    const token = await this.getAccessToken();

    if (!token) {
      throw new Error('No saved access token.');
    }

    return apiRequest<CurrentUserResponse>('/auth/me', {
      token,
    });
  },

  async updateCountryCode(countryCode: string): Promise<CurrentUserResponse> {
    const token = await this.getAccessToken();

    if (!token) {
      throw new Error('Your anonymous session is unavailable.');
    }

    return apiRequest<CurrentUserResponse>('/auth/me/preferences', {
      method: 'PATCH',
      token,
      body: { countryCode },
    });
  },

  async clearSession(): Promise<void> {
    await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY);
  },
};
