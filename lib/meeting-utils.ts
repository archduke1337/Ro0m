export const getMeetingLink = (id: string, origin?: string) => {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL?.trim();
  if (baseUrl) {
    try {
      const parsed = new URL(baseUrl);
      if (parsed.hostname !== 'localhost' && parsed.hostname !== '127.0.0.1') {
        return `${baseUrl.replace(/\/$/, '')}/meeting/${id}`;
      }
    } catch {
      // Invalid URL, fall through to origin/relative path
    }
  }

  if (origin) {
    return `${origin.replace(/\/$/, '')}/meeting/${id}`;
  }

  return `/meeting/${id}`;
};

export const getCallType = () =>
  process.env.NEXT_PUBLIC_STREAM_CALL_TYPE?.trim() || 'default';
