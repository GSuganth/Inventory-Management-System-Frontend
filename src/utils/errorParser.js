export function parseApiError(error, fallbackMessage = 'Something went wrong. Please try again.') {
  const data = error?.response?.data;
  if (data && typeof data === 'object') {
    return {
      message: data.message || fallbackMessage,
      fieldErrors: data.fieldErrors || {},
      status: data.status || error?.response?.status,
    };
  }
  if (error?.message === 'Network Error') {
    return {
      message: 'Unable to reach the server. Please verify the backend is running.',
      fieldErrors: {},
      status: 0,
    };
  }
  return {
    message: error?.message || fallbackMessage,
    fieldErrors: {},
    status: error?.response?.status || 0,
  };
}
