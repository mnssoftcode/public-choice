import { ApiError } from '../api/client';
import {
  authService,
  type CurrentUserResponse,
} from './authService';
import { getDeviceRegistrationIdentity } from './deviceIdentity';

export interface AuthInitializationResult {
  user: CurrentUserResponse['user'];
  restored: boolean;
  sessionReused: boolean;
}

export async function initializeAuth(): Promise<AuthInitializationResult> {
  const existingToken = await authService.getAccessToken();

  // Reuse the current session when its token is still valid.
  if (existingToken) {
    try {
      const response = await authService.getCurrentUser();

      return {
        user: response.user,
        restored: false,
        sessionReused: true,
      };
    } catch (error) {
      // Only an unauthorized response should trigger token replacement.
      // Network errors must not destroy a potentially valid session.
      if (!(error instanceof ApiError) || error.status !== 401) {
        throw error;
      }

      await authService.clearSession();
    }
  }

  // No valid session: create or restore using device identity.
  const identity = await getDeviceRegistrationIdentity();
  const response = await authService.registerOrRestore(identity);

  return {
    user: response.user,
    restored: response.restored,
    sessionReused: false,
  };
}
