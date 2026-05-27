const MAX_RETRIES = 3;
const BASE_DELAY_MS = 1000;

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const tokenProvider = async (retryCount = 0): Promise<string> => {
  const baseUrl = typeof window !== 'undefined'
    ? window.location.origin
    : (process.env.NEXT_PUBLIC_BASE_URL || '');

  if (!baseUrl) {
    throw new Error('Unable to determine base URL for token fetch');
  }

  try {
    const response = await fetch(`${baseUrl}/api/stream/token`);

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({ error: 'Unknown error' }));
      throw new Error(errorBody.error || 'Failed to fetch Stream token');
    }

    const data = await response.json();
    return data.token as string;
  } catch (error) {
    if (retryCount < MAX_RETRIES) {
      const retryDelay = BASE_DELAY_MS * Math.pow(2, retryCount);
      await delay(retryDelay);
      return tokenProvider(retryCount + 1);
    }
    throw error;
  }
};
