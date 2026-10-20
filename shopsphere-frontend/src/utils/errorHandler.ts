// utils/errorHandler.ts
import toast from 'react-hot-toast';

export const handleApiError = (error: any): void => {
  console.error(error);
  
  // Get error data from response
  const status = error?.response?.status;
  const errorData = error.response?.data || error;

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
  toast.error(error.message || 'Something went wrong');
};