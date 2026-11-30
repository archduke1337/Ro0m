import { useEffect, useState } from 'react';
import { Call, useStreamVideoClient } from '@stream-io/video-react-sdk';
import { getCallType } from '@/lib/meeting-utils';

const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 1500;

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const useGetCallById = (id?: string | string[] | null) => {
  const [result, setResult] = useState<{ call?: Call; resolvedKey: string | null }>({
    resolvedKey: null,
  });

  const client = useStreamVideoClient();
  const callId = Array.isArray(id) ? id[0] : id;
  const preferredCallType = getCallType();
  const activeKey =
    client && callId && callId.trim() !== '' ? `${preferredCallType}:${callId}` : null;

  useEffect(() => {
    if (!client || !callId || callId.trim() === '' || !activeKey) {
      return;
    }

    let isCancelled = false;

    const loadCall = async (retryCount = 0) => {
      try {
        // https://getstream.io/video/docs/react/guides/querying-calls/#filters
        const { calls } = await client.queryCalls({ filter_conditions: { id: callId } });

        if (isCancelled) return;

        if (calls.length > 0) {
          const matchingCall = calls.find((candidate) => candidate.type === preferredCallType);
          setResult({ call: matchingCall || calls[0], resolvedKey: activeKey });
        } else if (retryCount < MAX_RETRIES) {
          // Call may not be queryable immediately after creation
          await delay(RETRY_DELAY_MS);
          if (!isCancelled) {
            await loadCall(retryCount + 1);
          }
        } else {
          setResult({ call: undefined, resolvedKey: activeKey });
        }
      } catch (error) {
        if (isCancelled) return;

        console.error(error);
        setResult({ call: undefined, resolvedKey: activeKey });
      }
    };

    loadCall();

    return () => {
      isCancelled = true;
    };
  }, [client, callId, preferredCallType, activeKey]);

  const call = activeKey && result.resolvedKey === activeKey ? result.call : undefined;
  const isCallLoading = Boolean(activeKey && result.resolvedKey !== activeKey);

  return { call, isCallLoading };
};
