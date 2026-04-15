import { getClerkToken, refreshClerkToken } from '@/lib/auth-bridge';
import axios from 'axios';
import {
  cacheDirectory,
  copyAsync,
  FileSystemUploadType,
  makeDirectoryAsync,
  uploadAsync,
} from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import { ALLOWED_EXTENSIONS } from './constants';
import type { Img } from './types';

const DEFAULT_UPLOAD_BASE_URL = 'https://www.catchersecurities.com';
const rawUploadBaseUrl =
  process.env.EXPO_PUBLIC_API_BASE_URL?.trim() ||
  process.env.EXPO_PUBLIC_UPLOAD_BASE_URL?.trim() ||
  DEFAULT_UPLOAD_BASE_URL;
const UPLOAD_BASE_URL = /^https:\/\/catchersecurities\.com$/i.test(rawUploadBaseUrl)
  ? 'https://www.catchersecurities.com'
  : rawUploadBaseUrl;
const UPLOAD_ENDPOINT = `${UPLOAD_BASE_URL.replace(/\/+$/, '')}/api/upload`;

const getExtension = (uri: string, filename?: string | null) => {
  const candidate = (filename || uri).split('?')[0].split('.').pop()?.toLowerCase();
  if (candidate && ALLOWED_EXTENSIONS.includes(candidate as typeof ALLOWED_EXTENSIONS[number])) {
    return candidate;
  }
  return 'jpg';
};

const getContentType = (extension: string) => {
  switch (extension) {
    case 'png':
      return 'image/png';
    case 'webp':
      return 'image/webp';
    case 'heic':
    case 'heif':
      return 'image/heic';
    case 'jpeg':
    case 'jpg':
    default:
      return 'image/jpeg';
  }
};

const createStoragePath = (extension: string) => {
  const random = Math.random().toString(36).slice(2, 10);
  return `items/${Date.now()}-${random}.${extension}`;
};

const toUploadFilename = (image: Img, extension: string) => {
  const filename = image.filename?.trim();

  if (filename) {
    return filename;
  }

  const localName = image.uri.split('/').pop()?.split('?')[0]?.trim();
  if (localName) {
    return localName;
  }

  return createStoragePath(extension).split('/').pop() || `image.${extension}`;
};

const toPropertyId = (image: Img) => {
  const sanitized = image.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
  return sanitized || 'general';
};

const toUploadUri = async (image: Img, filename: string) => {
  if (Platform.OS !== 'android' || !image.uri.startsWith('content://')) {
    return image.uri;
  }

  const cacheDir = `${cacheDirectory ?? ''}uploads/`;
  const targetPath = `${cacheDir}${Date.now()}-${filename.replace(/[^a-zA-Z0-9._-]/g, '')}`;

  await makeDirectoryAsync(cacheDir, { intermediates: true }).catch(() => {});
  await copyAsync({
    from: image.uri,
    to: targetPath,
  });

  return targetPath;
};

export const uploadLocalImage = async (image: Img, providedToken?: string | null) => {
  const token = providedToken ?? (await refreshClerkToken()) ?? (await getClerkToken());
  if (!token) {
    throw new Error('Please sign in again before uploading images.');
  }

  const extension = getExtension(image.uri, image.filename);
  const contentType = getContentType(extension);
  const filename = toUploadFilename(image, extension);
  const uploadUri = await toUploadUri(image, filename);

  if (!uploadUri) {
    throw new Error('Unable to read selected image. Please re-select the image.');
  }

  const uploadWithAxios = async () => {
    const formData = new FormData();
    formData.append('propertyId', toPropertyId(image));
    formData.append('sessionToken', token);
    formData.append('file', {
      uri: uploadUri,
      name: filename,
      type: contentType,
    } as any);

    try {
      const response = await axios.post<{ url?: string; error?: string }>(UPLOAD_ENDPOINT, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
          Accept: 'application/json',
        },
        timeout: 60_000,
      });
      if (!response.data?.url) {
        throw new Error(response.data?.error || 'Unable to upload image right now.');
      }
      return response.data.url;
    } catch (error) {
      if (Platform.OS === 'web') {
        const message =
          error instanceof Error && error.message
            ? error.message
            : 'Unable to reach the upload service.';
        throw new Error(`${message} Upload endpoint: ${UPLOAD_ENDPOINT}`);
      }
      throw error;
    }
  };

  try {
    return await uploadWithAxios();
  } catch (axiosError) {
    if (Platform.OS === 'web') {
      throw axiosError;
    }

    try {
      const response = await uploadAsync(UPLOAD_ENDPOINT, uploadUri, {
        fieldName: 'file',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
        httpMethod: 'POST',
        mimeType: contentType,
        parameters: {
          propertyId: toPropertyId(image),
          sessionToken: token,
        },
        uploadType: FileSystemUploadType.MULTIPART,
      });

      const result = JSON.parse(response.body || '{}') as { url?: string; error?: string };

      if (response.status < 200 || response.status >= 300 || !result?.url) {
        throw new Error(result?.error || 'Unable to upload image right now.');
      }

      return result.url;
    } catch (error) {
    const message =
      error instanceof Error && error.message
        ? error.message
        : 'Unable to reach the upload service.';
    throw new Error(`${message} Upload endpoint: ${UPLOAD_ENDPOINT}`);
    }
  }
};

export const uploadLocalImages = async (images: Img[], providedToken?: string | null) => {
  const updated = await Promise.all(
    images.map(async image => {
      if (image.kind === 'file') {
        const remoteUrl = await uploadLocalImage(image, providedToken);
        return { ...image, uri: remoteUrl, kind: 'url', base64: null } as Img;
      }
      return image;
    })
  );

  return updated;
};
