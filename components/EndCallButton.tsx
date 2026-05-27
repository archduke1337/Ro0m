'use client';

import { useCall, useCallStateHooks } from '@stream-io/video-react-sdk';
import { PhoneOff } from 'lucide-react';
import { useRouter } from 'next/navigation';

const EndCallButton = () => {
  const call = useCall();
  const router = useRouter();

  const { useLocalParticipant } = useCallStateHooks();
  const localParticipant = useLocalParticipant();

  if (!call) return null;

  const isMeetingOwner =
    localParticipant &&
    call.state.createdBy &&
    localParticipant.userId === call.state.createdBy.id;

  if (!isMeetingOwner) return null;

  const endCall = async () => {
    await call.endCall();
    router.push('/');
  };

  return (
    <button
      type="button"
      onClick={endCall}
      className="flex size-11 items-center justify-center rounded-full border border-transparent bg-system-error hover:bg-red-500 transition-colors text-white ml-1"
      title="End Call"
      aria-label="End call"
    >
      <PhoneOff size={18} />
    </button>
  );
};

export default EndCallButton;
