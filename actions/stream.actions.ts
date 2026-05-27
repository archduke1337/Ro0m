export const tokenProvider = async () => {
  const baseUrl = typeof window !== 'undefined'
    ? window.location.origin
    : (process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000');

  const response = await fetch(`${baseUrl}/api/stream/token`);

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(errorBody.error || 'Failed to fetch Stream token');
  }

  const data = await response.json();
  return data.token as string;
};
