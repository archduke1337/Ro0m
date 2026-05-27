'use client';
import { useState, useCallback, useEffect, useRef } from 'react';
import {
  CallControls,
  CallParticipantsList,
  CallingState,
  PaginatedGridLayout,
  SpeakerLayout,
  useCall,
  useCallStateHooks,
} from '@stream-io/video-react-sdk';
import { useRouter, useSearchParams } from 'next/navigation';
import { Users, LayoutList, Hand, Mic, MicOff, Video, VideoOff, Activity, Palette, Focus } from 'lucide-react';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu';
import Loader from './Loader';
import EndCallButton from './EndCallButton';
import MeetingReactions from './MeetingReactions';
import KeyboardHUD from './KeyboardHUD';
import MeetingStatsHUD from './MeetingStatsHUD';
import AudioVisualizer from './AudioVisualizer';
import DynamicIsland from './DynamicIsland';
import { cn } from '@/lib/utils';
import { useSounds } from '@/hooks/useSounds';
import { usePaletteSync } from '@/hooks/usePaletteSync';

type CallLayoutType = 'grid' | 'speaker-left' | 'speaker-right';
type ParticipantWithHandState = {
  isHandRaised?: boolean;
};

const MeetingRoom = () => {
  const searchParams = useSearchParams();
  const isPersonalRoom = !!searchParams?.get('personal');
  const router = useRouter();
  const call = useCall();
  const [layout, setLayout] = useState<CallLayoutType>('speaker-left');
  const [showParticipants, setShowParticipants] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [isPaletteSyncEnabled, setIsPaletteSyncEnabled] = useState(false);
  const [isFocusModeEnabled, setIsFocusModeEnabled] = useState(false);
  
  // Refs for values used in keyboard handlers to avoid stale closures
  const isPaletteSyncEnabledRef = useRef(isPaletteSyncEnabled);
  const isFocusModeEnabledRef = useRef(isFocusModeEnabled);
  isPaletteSyncEnabledRef.current = isPaletteSyncEnabled;
  isFocusModeEnabledRef.current = isFocusModeEnabled;
  
  const { 
    useCallCallingState, 
    useLocalParticipant,
    useMicrophoneState,
    useCameraState 
  } = useCallStateHooks();
  const { playSound } = useSounds();
  
  // Activate Palette Sync
  usePaletteSync(isPaletteSyncEnabled);

  const localParticipant = useLocalParticipant();
  const isHandRaised = Boolean(
    (localParticipant as ParticipantWithHandState | undefined)?.isHandRaised,
  );
  const { microphone, isMute } = useMicrophoneState();
  const { camera, isMute: isCameraMute } = useCameraState();

  const callingState = useCallCallingState();

  // Refs for values used in promise callbacks to avoid stale closures
  const isMuteRef = useRef(isMute);
  const isCameraMuteRef = useRef(isCameraMute);
  isMuteRef.current = isMute;
  isCameraMuteRef.current = isCameraMute;

  // Handle participant join/leave sounds & Dynamic Island
  useEffect(() => {
    if (!call) return;

    const unsubscribe = call.on('call.session_participant_joined', (event) => {
      // Don't play for local participant
      if (event.participant.user.id !== localParticipant?.userId) {
        playSound('join');
        window.dispatchEvent(new CustomEvent('dynamic-island', {
          detail: { 
            label: `${event.participant.user.name || 'someone'} joined`, 
            icon: Users,
            type: 'info'
          }
        }));
      }
    });

    const unsubscribeLeave = call.on('call.session_participant_left', (event) => {
      playSound('leave');
      window.dispatchEvent(new CustomEvent('dynamic-island', {
        detail: { 
          label: `${event.participant.user.name || 'Someone'} left`, 
          icon: Users,
          type: 'info'
        }
      }));
    });

    const unsubscribeRecording = call.on('call.recording_started', () => {
      window.dispatchEvent(new CustomEvent('dynamic-island', {
        detail: { 
          label: 'Recording started', 
          type: 'recording',
          duration: 5000
        }
      }));
    });

    return () => {
      unsubscribe();
      unsubscribeLeave();
      unsubscribeRecording();
    };
  }, [call, localParticipant?.userId, playSound]);

  const toggleHand = useCallback(async () => {
    if (!call) return;
    const raiseHand = (call as any).raiseHand;
    const lowerHand = (call as any).lowerHand;
    if (typeof raiseHand !== 'function' || typeof lowerHand !== 'function') {
      console.warn('Hand raise/lower methods not available in this SDK version');
      return;
    }

    try {
      if (isHandRaised) {
        await lowerHand.call(call);
        playSound('click');
        window.dispatchEvent(new CustomEvent('show-hud', { 
          detail: { label: 'Hand Lowered', icon: Hand, active: false } 
        }));
      } else {
        await raiseHand.call(call);
        playSound('hand');
        window.dispatchEvent(new CustomEvent('show-hud', { 
          detail: { label: 'Hand Raised', icon: Hand, active: true } 
        }));
      }
    } catch (error) {
      console.error('Failed to toggle hand:', error);
    }
  }, [call, isHandRaised, playSound]);

  // Keyboard shortcuts for the meeting room
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if typing in an input
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;

      switch (e.key.toLowerCase()) {
        case 'm':
          e.preventDefault();
          microphone.toggle().then(() => {
            // Toggle just ran, so invert the current ref value to get the new state
            const isNowMuted = !isMuteRef.current;
            playSound(isNowMuted ? 'click' : 'pop');
            window.dispatchEvent(new CustomEvent('show-hud', { 
              detail: { 
                label: isNowMuted ? 'Microphone Off' : 'Microphone On', 
                icon: isNowMuted ? MicOff : Mic,
                active: !isNowMuted
              } 
            }));
          });
          break;
        case 'v':
          e.preventDefault();
          camera.toggle().then(() => {
            // Toggle just ran, so invert the current ref value to get the new state
            const isNowCameraMuted = !isCameraMuteRef.current;
            playSound(isNowCameraMuted ? 'click' : 'pop');
            window.dispatchEvent(new CustomEvent('show-hud', { 
              detail: { 
                label: isNowCameraMuted ? 'Camera Off' : 'Camera On', 
                icon: isNowCameraMuted ? VideoOff : Video,
                active: !isNowCameraMuted
              } 
            }));
          });
          break;
        case 'h':
          e.preventDefault();
          toggleHand();
          break;
        case 'i':
          e.preventDefault();
          setShowStats(prev => !prev);
          playSound('ping');
          break;
        case 'p':
          e.preventDefault();
          setIsPaletteSyncEnabled(prev => {
            const next = !prev;
            playSound('click');
            window.dispatchEvent(new CustomEvent('dynamic-island', {
              detail: { 
                label: next ? 'Palette Sync On' : 'Palette Sync Off', 
                icon: Palette,
                type: 'info'
              }
            }));
            return next;
          });
          break;
        case 'f':
          e.preventDefault();
          setIsFocusModeEnabled(prev => {
            const next = !prev;
            playSound('click');
            window.dispatchEvent(new CustomEvent('dynamic-island', {
              detail: { 
                label: next ? 'Focus Mode On' : 'Focus Mode Off', 
                icon: Focus,
                type: 'info'
              }
            }));
            return next;
          });
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [microphone, camera, isMute, isCameraMute, toggleHand, playSound]);

  if (callingState === CallingState.LEFT) {
    return (
      <div className="flex-center h-screen w-full bg-bg-primary text-fg-primary">
        <div className="max-w-md text-center">
          <h2 className="text-xl font-semibold mb-2">You left the meeting</h2>
          <p className="text-fg-secondary mb-4">You have been disconnected from this call.</p>
          <button
            type="button"
            onClick={() => router.push('/')}
            className="rounded-swift bg-fg-primary px-6 py-2.5 text-sm font-medium text-bg-primary hover:opacity-90 transition-opacity"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  if (callingState !== CallingState.JOINED) return <Loader />;

  return (
    <section className={cn(
      "relative h-screen w-full overflow-hidden bg-bg-primary pt-4 text-fg-primary transition-colors duration-1000",
      isFocusModeEnabled && "focus-mode-active"
    )}>
      {/* Dynamic Island Morphing Notification */}
      <DynamicIsland />

      {/* Keyboard HUD Confirmation */}
      <KeyboardHUD />

      {/* Connection Stats HUD */}
      <MeetingStatsHUD isOpen={showStats} onClose={() => setShowStats(false)} />

      <div className="relative flex size-full items-center justify-center">
        {/* Audio Visualizer floating in center-top */}
        <div className="absolute top-24 left-1/2 -translate-x-1/2 z-10 pointer-events-none">
          <AudioVisualizer />
        </div>

        <div className="flex size-full max-w-[1000px] items-center">
          <CallLayout layout={layout} />
        </div>
        <div
          className={cn('h-[calc(100vh-86px)] hidden ml-2', {
            'show-block': showParticipants,
          })}
        >
          <CallParticipantsList onClose={() => setShowParticipants(false)} />
        </div>
      </div>
      
      {/* Video layout and call controls */}
      <div className="fixed bottom-0 flex w-full items-center justify-center gap-1.5 pb-5 px-4 sm:gap-2">
        <CallControls onLeave={() => router.push(`/`)} />

        {/* Reactions */}
        <MeetingReactions />

        {/* Raise Hand */}
        <button
          type="button"
          onClick={toggleHand}
          className={cn(
            'flex size-11 items-center justify-center rounded-full border transition-all duration-200',
            isHandRaised 
              ? 'bg-system-warning border-system-warning text-black shadow-[0_0_15px_rgba(255,214,10,0.3)]' 
              : 'bg-bg-tertiary border-white/[0.08] hover:bg-accent-muted text-fg-primary'
          )}
          title={isHandRaised ? 'Lower Hand' : 'Raise Hand'}
          aria-label={isHandRaised ? 'Lower hand' : 'Raise hand'}
          aria-pressed={isHandRaised}
        >
          <Hand 
            size={18} 
            className={cn(isHandRaised && 'fill-current animate-bounce-subtle')} 
          />
        </button>

        <DropdownMenu>
          <div className="flex items-center">
            <DropdownMenuTrigger
              className="flex size-11 cursor-pointer items-center justify-center rounded-full border bg-bg-tertiary border-white/[0.08] hover:bg-accent-muted transition-colors"
              aria-label="Change call layout"
              title="Change call layout"
            >
              <LayoutList size={18} className="text-fg-primary" />
            </DropdownMenuTrigger>
          </div>
          <DropdownMenuContent className="border-border-subtle bg-bg-elevated text-fg-primary rounded-swift">
            {['Grid', 'Speaker-Left', 'Speaker-Right'].map((item, index) => (
              <div key={index}>
                <DropdownMenuItem
                  className="cursor-pointer hover:bg-accent-muted rounded-swift text-sm"
                  onClick={() =>
                    setLayout(item.toLowerCase() as CallLayoutType)
                  }
                >
                  {item}
                </DropdownMenuItem>
                {index < 2 && <DropdownMenuSeparator className="bg-border-subtle" />}
              </div>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        
        {/* Toggle Stats Sidebar */}
        <button 
          type="button"
          onClick={() => {
            setShowStats(!showStats);
            playSound('ping');
          }}
          className={cn(
            'flex size-11 items-center justify-center rounded-full border transition-colors',
            showStats 
              ? 'bg-fg-primary text-bg-primary border-fg-primary' 
              : 'bg-bg-tertiary border-white/[0.08] hover:bg-accent-muted text-fg-primary'
          )}
          title="System Stats (I)"
          aria-label={showStats ? 'Hide system stats' : 'Show system stats'}
          aria-pressed={showStats}
        >
          <Activity size={18} />
        </button>
        
        <button 
          type="button"
          onClick={() => setShowParticipants((prev) => !prev)}
          className={cn(
            'flex size-11 items-center justify-center rounded-full border transition-colors',
            showParticipants 
              ? 'bg-fg-primary text-bg-primary border-fg-primary' 
              : 'bg-bg-tertiary border-white/[0.08] hover:bg-accent-muted text-fg-primary'
          )}
          aria-label={showParticipants ? 'Hide participants' : 'Show participants'}
          aria-pressed={showParticipants}
        >
          <Users size={18} />
        </button>
        
        <EndCallButton />
      </div>
    </section>
  );
};

const CallLayout = ({ layout }: { layout: CallLayoutType }) => {
  switch (layout) {
    case 'grid':
      return <PaginatedGridLayout />;
    case 'speaker-right':
      return <SpeakerLayout participantsBarPosition="left" />;
    default:
      return <SpeakerLayout participantsBarPosition="right" />;
  }
};

export default MeetingRoom;


