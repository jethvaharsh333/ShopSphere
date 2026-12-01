// utils/errorHandler.ts
import toast from 'react-hot-toast';

interface ApiError {
  code?: string;
  name?: string;
  message?: string;
  response?: {
    status?: number;
    data?: unknown;
  };
  config?: {
    signal?: {
      aborted?: boolean;
    };
  };
}

export const handleApiError = (error: unknown): void => {
  const err = error as ApiError;
  const isCanceled =
    err?.code === 'ERR_CANCELED' ||
    err?.name === 'CanceledError' ||
    err?.name === 'AbortError' ||
    err?.config?.signal?.aborted === true;

  // Aborted requests are expected during debounced searches and navigation.
  if (isCanceled) return;

  console.error(error);
  
  // Get error data from response
  const status = err?.response?.status;
  const errorData = err.response?.data || err;

  if (status === 401) {
    toast.error('Unauthorized: Please log in again.');
    return;
  }
  // Case 1: It's a simple string
  if (typeof errorData === 'string' && errorData.trim().startsWith('<!doctype html')) {
    toast.error('Unexpected server response: received HTML instead of JSON.');
    return;
  }

  // Case: simple string
  if (typeof errorData === 'string') {
    toast.error(errorData);
    return;
  }
  
  // Case 2: It's an array of strings
  if (Array.isArray(errorData)) {
    errorData.forEach(msg => toast.error(msg));
    return;
  }
  
  // Case 3: It's an object - get all values
  if (typeof errorData === 'object' && errorData !== null) {
    // Get all values from the object
    const allValues = Object.values(errorData);
    
    // Flatten any arrays inside
    const flatMessages = allValues.flat(Infinity);
    
    // Show each message
    flatMessages.forEach(msg => {
      if (typeof msg === 'string') {
        toast.error(msg);
      }
    });
    
    return;
  }
  
  // Case 4: Fallback
  toast.error(err.message || 'Something went wrong');
};