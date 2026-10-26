import axios from 'axios';
import { getClerkToken, refreshClerkToken } from '@/lib/auth-bridge';
import { ACTIVE_ACCOUNT_HEADER, getActiveAccountKey } from '@/lib/active-account';

const DEFAULT_SHARED_BACKEND_URL = 'https://www.catchersecurities.com';

function normalizeBaseUrl(value: string) {
  const trimmed = value.replace(/\/+$/, '');

  if (/^https:\/\/catchersecurities\.com$/i.test(trimmed)) {
    return 'https://www.catchersecurities.com';
  }

  return trimmed;
}

function createAuthedClient(baseURL: string) {
  const client = axios.create({
    baseURL,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  client.interceptors.request.use(
    async (config) => {
      const token = await getClerkToken();

      if (token) {
        config.headers['Authorization'] = `Bearer ${token}`;
      }

      config.headers[ACTIVE_ACCOUNT_HEADER] = getActiveAccountKey();

      return config;
    },
    (error) => Promise.reject(error)
  );

  client.interceptors.response.use(
    (response) => response,
    async (error) => {
      const originalRequest = error.config;

      if (error.response?.status === 401 && !originalRequest?._retry) {
        originalRequest._retry = true;

        try {
          const freshToken = await refreshClerkToken();

          if (freshToken) {
            originalRequest.headers = originalRequest.headers ?? {};
            originalRequest.headers.Authorization = `Bearer ${freshToken}`;
          }

          return client(originalRequest);
        } catch (err) {
          return Promise.reject(err);
        }
      }

      return Promise.reject(error);
    }
  );

  client.defaults.xsrfHeaderName = 'x-csrftoken';
  client.defaults.xsrfCookieName = 'csrftoken';
  client.defaults.withCredentials = true;

  return client;
}

const SHARED_BACKEND_BASE_URL = normalizeBaseUrl(
  process.env.EXPO_PUBLIC_API_BASE_URL?.trim() ||
    process.env.EXPO_PUBLIC_UPLOAD_BASE_URL?.trim() ||
    DEFAULT_SHARED_BACKEND_URL
);

export const sharedBackend = createAuthedClient(`${SHARED_BACKEND_BASE_URL}/api`);
