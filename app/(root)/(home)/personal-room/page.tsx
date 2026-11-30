"use client";

import { useUser } from "@clerk/nextjs";
import { useStreamVideoClient } from "@stream-io/video-react-sdk";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import Image from "next/image";

import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { getCallType, getMeetingLink } from "@/lib/meeting-utils";
import { copyToClipboard } from "@/lib/utils";

const emptySubscribe = () => () => {};
const getClientOrigin = () => window.location.origin;
const getServerOrigin = () => "";

const InfoRow = ({
  label,
  value,
}: {
  label: string;
  value: string;
}) => {
  return (
    <div className="flex flex-col gap-1.5 py-4 border-b border-border-subtle last:border-b-0">
      <span className="text-sm text-fg-tertiary uppercase tracking-wide">
        {label}
      </span>
      <span className="text-base font-medium text-fg-primary truncate">
        {value}
      </span>
    </div>
  );
};

const PersonalRoom = () => {
  const router = useRouter();
  const { user } = useUser();
  const client = useStreamVideoClient();
  const { toast } = useToast();
  const [isStartingRoom, setIsStartingRoom] = useState(false);
  const origin = useSyncExternalStore(
    emptySubscribe,
    getClientOrigin,
    getServerOrigin,
  );

  const meetingId = user?.id;
  const ownerName = user?.username || user?.firstName || user?.fullName;
  const roomTopic = ownerName
    ? `${ownerName}'s Meeting Room`
    : "Personal Meeting Room";

  const startRoom = async () => {
    if (!client || !user || !meetingId) return;

    setIsStartingRoom(true);

    try {
      const personalRoomCall = client.call(getCallType(), meetingId);

      await personalRoomCall.getOrCreate({
        data: {
          starts_at: new Date().toISOString(),
          custom: {
            description: roomTopic,
          },
        },
      });

      router.push(`/meeting/${meetingId}?personal=true`);
    } catch (error) {
      console.error("Failed to start personal room:", error);

      const errorMessage =
        error instanceof Error && error.message
          ? error.message
          : "Please verify Stream credentials and permissions.";

      toast({
        title: "Unable to start personal room",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsStartingRoom(false);
    }
  };

  const meetingLink = meetingId
    ? `${getMeetingLink(meetingId, origin)}?personal=true`
    : "";

  return (
    <section className="flex size-full flex-col gap-8 text-fg-primary">
      {/* Header */}
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight lg:text-3xl">Personal Room</h1>
        <p className="text-fg-secondary text-sm">Your permanent meeting space</p>
      </div>
      
      {/* Info Card */}
      <div className="rounded-swift-lg border border-border-subtle bg-bg-elevated p-6 xl:max-w-[600px]">
        <InfoRow label="Topic" value={roomTopic} />
        <InfoRow label="Meeting ID" value={meetingId || ''} />
        <InfoRow label="Invite Link" value={meetingLink} />
      </div>
      
      {/* Actions */}
      <div className="flex gap-3">
        <Button 
          className="rounded-swift bg-fg-primary px-6 py-2.5 text-sm font-medium text-bg-primary hover:opacity-90 transition-opacity" 
          disabled={!meetingId || isStartingRoom}
          onClick={startRoom}
        >
          {isStartingRoom ? "Starting..." : "Start Meeting"}
        </Button>
        <Button
          className="rounded-swift bg-accent-muted border border-border-subtle px-6 py-2.5 text-sm font-medium text-fg-primary hover:bg-accent-hover transition-colors flex items-center gap-2"
          disabled={!meetingId}
          onClick={async () => {
            const inviteText = `Join my meeting room!\n\nTopic: ${roomTopic}\nMeeting ID: ${meetingId}\nJoin Link: ${meetingLink}`;
            const copied = await copyToClipboard(inviteText);
            toast(
              copied
                ? { title: "Copied", description: "Meeting invitation copied to clipboard" }
                : { title: "Error", description: "Failed to copy invitation", variant: "destructive" },
            );
          }}
        >
          <Image
            src="/icons/copy.svg"
            alt=""
            width={16}
            height={16}
            className="opacity-70"
          />
          Copy Invitation
        </Button>
      </div>
    </section>
  );
};

export default PersonalRoom;
