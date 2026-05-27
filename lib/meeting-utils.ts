export const getMeetingLink = (id: string) => {
  if (typeof window === 'undefined') {
    return `/meeting/${id}`;
  }

  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;
  if (baseUrl) {
    try {
      const parsed = new URL(baseUrl);
      if (parsed.hostname !== 'localhost' && parsed.hostname !== '127.0.0.1') {
        return `${baseUrl.replace(/\/$/, '')}/meeting/${id}`;
      }
    } catch {
      // Invalid URL, fall through to window.location.origin
    }
  }

  return `${window.location.origin}/meeting/${id}`;
};

export const getCallType = () =>
  process.env.NEXT_PUBLIC_STREAM_CALL_TYPE?.trim() || 'default';
