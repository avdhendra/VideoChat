"use client";

import { CSSProperties, FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Call,
  CallControls,
  DefaultParticipantViewUI,
  SpeakerLayout,
  StreamCall,
  StreamTheme,
  StreamVideo,
  StreamVideoClient,
  User,
  useCallStateHooks,
  useParticipantViewContext,
} from "@stream-io/video-react-sdk";
import { StreamChat, Channel } from "stream-chat";
import {
  AlertTriangleIcon,
  Maximize2Icon,
  Minimize2Icon,
  ZoomInIcon,
  ZoomOutIcon,
} from "lucide-react";

import { customFetch } from "@api";
import { Button } from "@ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@ui/components/card";

import "@stream-io/video-react-sdk/dist/css/styles.css";

type Props = {
  apiKey: string;
  userToken: string;
  user: {
    id: string;
    name: string;
    image?: string;
  };
  callId: string;
};

type RoomMessage = {
  createdAt: string;
  id: string;
  text: string;
  userId: string;
  userName: string;
};

type EnsureChannelResponse = {
  channelId: string;
  error?: string;
};

function getDuplicateUserIds(participants: Array<{ userId: string }>): string[] {
  const counts = new Map<string, number>();
  for (const participant of participants) {
    counts.set(participant.userId, (counts.get(participant.userId) ?? 0) + 1);
  }

  return [...counts.entries()]
    .filter(([, count]) => count > 1)
    .map(([userId]) => userId);
}

function SpotlightParticipantViewUI() {
  const { participant, trackType } = useParticipantViewContext();

  if (participant.isLocalParticipant && trackType === "screenShareTrack") {
    return null;
  }

  return <DefaultParticipantViewUI showMenuButton={false} />;
}

function InCallLayout({ onLeave }: { onLeave: () => void }) {
  const { useHasOngoingScreenShare, useParticipants } = useCallStateHooks();
  const hasOngoingScreenShare = useHasOngoingScreenShare();
  const participants = useParticipants();

  const [zoomLevel, setZoomLevel] = useState(1);
  const [isScreenPaneExpanded, setIsScreenPaneExpanded] = useState(false);

  const duplicateUserIds = useMemo(() => getDuplicateUserIds(participants), [participants]);
  const effectiveZoom = hasOngoingScreenShare ? zoomLevel : 1;
  const isScreenShareFocusMode = hasOngoingScreenShare && isScreenPaneExpanded;
  const screenShareZoomStyle = hasOngoingScreenShare
    ? ({ "--screen-share-zoom": effectiveZoom } as CSSProperties)
    : undefined;

  useEffect(() => {
    if (hasOngoingScreenShare) {
      return;
    }

    if (zoomLevel === 1 && !isScreenPaneExpanded) {
      return;
    }

    const timer = window.setTimeout(() => {
      setZoomLevel(1);
      setIsScreenPaneExpanded(false);
    }, 0);

    return () => window.clearTimeout(timer);
  }, [hasOngoingScreenShare, isScreenPaneExpanded, zoomLevel]);

  return (
    <div
      className={`relative flex min-h-[420px] flex-col ${
        isScreenShareFocusMode ? "screen-share-focus-mode" : "h-full"
      }`}
    >
      {duplicateUserIds.length > 0 ? (
        <div className="mx-2 mt-2 rounded-md border border-amber-700 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          <p className="flex items-center gap-2 font-medium">
            <AlertTriangleIcon className="h-4 w-4" />
            Multiple sessions detected for same user.
          </p>
          <p className="mt-1 text-amber-100/90">
            This can cause echo. Close extra tab/window for this room on the same user account.
          </p>
        </div>
      ) : null}

      {hasOngoingScreenShare ? (
        <div
          className={`mx-2 mt-2 flex items-center justify-end gap-2 ${
            isScreenShareFocusMode ? "screen-share-focus-toolbar" : ""
          }`}
        >
          <button
            className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-200 transition hover:border-slate-500 disabled:opacity-50"
            disabled={effectiveZoom <= 1}
            onClick={() => setZoomLevel((current) => Math.max(1, Number((current - 0.1).toFixed(2))))}
            type="button"
          >
            <span className="flex items-center gap-1">
              <ZoomOutIcon className="h-3.5 w-3.5" />
              Zoom Out
            </span>
          </button>

          <span className="min-w-14 text-center text-xs text-slate-300">
            {Math.round(effectiveZoom * 100)}%
          </span>

          <button
            className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-200 transition hover:border-slate-500 disabled:opacity-50"
            disabled={effectiveZoom >= 2.5}
            onClick={() => setZoomLevel((current) => Math.min(2.5, Number((current + 0.1).toFixed(2))))}
            type="button"
          >
            <span className="flex items-center gap-1">
              <ZoomInIcon className="h-3.5 w-3.5" />
              Zoom In
            </span>
          </button>

          <button
            aria-pressed={isScreenShareFocusMode}
            className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-200 transition hover:border-slate-500"
            onClick={() => setIsScreenPaneExpanded((current) => !current)}
            type="button"
          >
            <span className="flex items-center gap-1">
              {isScreenShareFocusMode ? (
                <Minimize2Icon className="h-3.5 w-3.5" />
              ) : (
                <Maximize2Icon className="h-3.5 w-3.5" />
              )}
              {isScreenShareFocusMode ? "Exit Share Focus" : "Focus Shared Screen"}
            </span>
          </button>
        </div>
      ) : null}

      <div
        className={`min-h-0 flex-1 overflow-hidden p-2 ${
          hasOngoingScreenShare ? "screen-share-zoom-active" : ""
        } ${isScreenShareFocusMode ? "screen-share-focus-stage" : ""}`}
        style={screenShareZoomStyle}
      >
        <SpeakerLayout
          ParticipantViewUISpotlight={SpotlightParticipantViewUI}
          participantsBarPosition={isScreenShareFocusMode ? null : "bottom"}
        />
      </div>

      <div
        className={`border-t border-slate-800 p-2 ${
          isScreenShareFocusMode ? "screen-share-focus-controls" : ""
        }`}
      >
        <CallControls onLeave={onLeave} />
      </div>

      <style jsx global>{`
        .screen-share-zoom-active .str-video__speaker-layout__spotlight {
          overflow: hidden;
        }

        .screen-share-zoom-active
          .str-video__speaker-layout__spotlight
          .str-video__video--screen-share {
          transform: scale(var(--screen-share-zoom, 1));
          transform-origin: center center;
          transition: transform 150ms ease;
        }

        .screen-share-focus-mode {
          position: fixed;
          inset: 0.75rem;
          z-index: 80;
          min-height: calc(100dvh - 1.5rem);
          height: calc(100dvh - 1.5rem);
          border-radius: 0.75rem;
          border: 1px solid rgb(30 41 59 / 0.9);
          background: rgb(2 6 23 / 0.98);
          box-shadow: 0 20px 60px rgb(2 6 23 / 0.7);
        }

        .screen-share-focus-toolbar,
        .screen-share-focus-controls {
          position: relative;
          z-index: 2;
        }

        .screen-share-focus-stage {
          min-height: 0;
        }

        .screen-share-focus-mode .str-video__speaker-layout .str-video__speaker-layout__spotlight {
          height: 100%;
        }

        .screen-share-focus-mode
          .str-video__speaker-layout
          .str-video__speaker-layout__spotlight
          .str-video__participant-view {
          max-width: 100%;
          width: 100%;
          height: 100%;
        }

        .screen-share-focus-mode
          .str-video__speaker-layout__spotlight
          .str-video__video--screen-share {
          object-fit: contain;
        }

        .screen-share-focus-mode .str-video__screen-share-overlay {
          display: none;
        }
      `}</style>
    </div>
  );
}

function mapChatMessages(channel: Channel): RoomMessage[] {
  return channel.state.messages
    .filter((message) => typeof message.text === "string" && message.text.trim().length > 0)
    .map((message) => ({
      createdAt: message.created_at
        ? new Date(message.created_at).toISOString()
        : new Date().toISOString(),
      id:
        message.id ??
        `${message.user?.id ?? "unknown"}-${message.created_at ?? Date.now()}-${message.text ?? ""}`,
      text: message.text ?? "",
      userId: message.user?.id ?? "unknown",
      userName: message.user?.name ?? message.user?.id ?? "Unknown",
    }));
}

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

const CallRoom = ({ apiKey, userToken, user, callId }: Props) => {
  const router = useRouter();

  const [videoClient, setVideoClient] = useState<StreamVideoClient | null>(null);
  const [call, setCall] = useState<Call | null>(null);
  const [chatChannel, setChatChannel] = useState<Channel | null>(null);
  const [messages, setMessages] = useState<RoomMessage[]>([]);
  const [messageText, setMessageText] = useState("");
  const [roomError, setRoomError] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isSendingMessage, setIsSendingMessage] = useState(false);

  useEffect(() => {
    let isCancelled = false;
    let localVideoClient: StreamVideoClient | null = null;
    let localCall: Call | null = null;
    let localChatClient: StreamChat | null = null;
    let unsubscribeChannelEvents: (() => void) | undefined;

    async function setupRoom() {
      setIsInitializing(true);
      setRoomError(null);

      try {
        const streamUser: User = {
          id: user.id,
          image: user.image,
          name: user.name,
        };

        const nextVideoClient = StreamVideoClient.getOrCreateInstance({
          apiKey,
          token: userToken,
          user: streamUser,
        });
        localVideoClient = nextVideoClient;
        await nextVideoClient.connectUser(streamUser, userToken);

        const nextCall = nextVideoClient.call("default", callId, { reuseInstance: true });
        localCall = nextCall;

        // Keep screen-share requests simple and video-only for Electron compatibility.
        nextCall.screenShare.setDefaultConstraints({
          audio: false,
          video: true,
        });
        await nextCall.screenShare.disableScreenShareAudio();

        await nextCall.join({ create: true });

        const nextChatClient = StreamChat.getInstance(apiKey);
        localChatClient = nextChatClient;
        if (nextChatClient.userID && nextChatClient.userID !== user.id) {
          await nextChatClient.disconnectUser();
        }

        if (nextChatClient.userID !== user.id) {
          await nextChatClient.connectUser(
            {
              id: user.id,
              image: user.image,
              name: user.name,
            },
            userToken,
          );
        }

        const ensureChannelResponse = await customFetch("/api/stream/chat-channel", {
          body: { roomId: callId },
          method: "POST",
        });
        const ensureChannelPayload = (await ensureChannelResponse.json().catch(() => ({}))) as EnsureChannelResponse;

        if (!ensureChannelResponse.ok || !ensureChannelPayload.channelId) {
          throw new Error(ensureChannelPayload.error ?? "Unable to initialize room chat channel.");
        }

        const nextChannel = nextChatClient.channel("messaging", ensureChannelPayload.channelId);

        await nextChannel.watch();

        unsubscribeChannelEvents = nextChannel.on(() => {
          if (!isCancelled) {
            setMessages(mapChatMessages(nextChannel));
          }
        }).unsubscribe;

        if (isCancelled) {
          return;
        }

        setVideoClient(nextVideoClient);
        setCall(nextCall);
        setChatChannel(nextChannel);
        setMessages(mapChatMessages(nextChannel));
      } catch (error) {
        if (isCancelled) {
          return;
        }

        setRoomError(
          error instanceof Error ? error.message : "Failed to initialize Stream video room.",
        );
      } finally {
        if (!isCancelled) {
          setIsInitializing(false);
        }
      }
    }

    void setupRoom();

    return () => {
      isCancelled = true;

      if (unsubscribeChannelEvents) {
        unsubscribeChannelEvents();
      }

      const cleanup = async () => {
        if (localCall) {
          await localCall.leave().catch(() => undefined);
        }

        if (localVideoClient) {
          await localVideoClient.disconnectUser().catch(() => undefined);
        }

        if (localChatClient) {
          await localChatClient.disconnectUser().catch(() => undefined);
        }
      };

      void cleanup();
    };
  }, [apiKey, callId, user.id, user.image, user.name, userToken]);

  async function handleLeaveCall() {
    if (call) {
      await call.leave().catch(() => undefined);
    }

    router.push("/video-call");
    router.refresh();
  }

  async function handleSendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!chatChannel) {
      return;
    }

    const trimmedMessage = messageText.trim();
    if (!trimmedMessage) {
      return;
    }

    setIsSendingMessage(true);

    try {
      await chatChannel.sendMessage({ text: trimmedMessage });
      setMessageText("");
    } catch (error) {
      setRoomError(error instanceof Error ? error.message : "Unable to send chat message.");
    } finally {
      setIsSendingMessage(false);
    }
  }

  if (isInitializing) {
    return (
      <Card className="border-slate-800 bg-slate-900 text-white">
        <CardContent className="p-6 text-sm text-slate-300">Connecting to Stream room...</CardContent>
      </Card>
    );
  }

  if (roomError || !videoClient || !call || !chatChannel) {
    return (
      <Card className="border-red-900/50 bg-slate-900 text-white">
        <CardHeader>
          <CardTitle className="text-red-200">Room Setup Failed</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-slate-300">
          <p>{roomError ?? "Could not initialize call room."}</p>
          <Button onClick={() => router.refresh()} type="button" variant="outline">
            Reload Page
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <StreamTheme className="str-video h-full">
      <Card className="border-slate-800 bg-slate-900 text-white shadow-2xl">
        <CardHeader className="border-b border-slate-800">
          <CardTitle className="text-xl text-white">Room: {callId}</CardTitle>
          <p className="text-sm text-slate-300">
            Signed in as {user.name} ({user.id})
          </p>
        </CardHeader>
        <CardContent className="grid gap-4 p-4 lg:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
          <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
            <StreamVideo client={videoClient}>
              <StreamCall call={call}>
                <InCallLayout onLeave={handleLeaveCall} />
              </StreamCall>
            </StreamVideo>
          </div>

          <aside className="flex min-h-[420px] flex-col rounded-xl border border-slate-800 bg-slate-950">
            <div className="border-b border-slate-800 px-4 py-3">
              <h2 className="text-sm font-semibold tracking-wide text-white">Room Chat</h2>
              <p className="text-xs text-slate-400">Realtime messages for this meeting room.</p>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
              {messages.length === 0 ? (
                <p className="text-sm text-slate-400">No messages yet. Start the conversation.</p>
              ) : (
                messages.map((message) => (
                  <article
                    className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-2"
                    key={message.id}
                  >
                    <div className="mb-1 flex items-center justify-between gap-3 text-xs text-slate-400">
                      <span className="font-medium text-slate-200">{message.userName}</span>
                      <span>{formatTimestamp(message.createdAt)}</span>
                    </div>
                    <p className="text-sm text-slate-100">{message.text}</p>
                  </article>
                ))
              )}
            </div>

            <form className="flex gap-2 border-t border-slate-800 p-3" onSubmit={handleSendMessage}>
              <input
                className="h-10 w-full rounded-md border border-slate-700 bg-slate-900 px-3 text-sm text-white outline-none ring-slate-500 transition focus:ring-2"
                disabled={isSendingMessage}
                onChange={(event) => setMessageText(event.target.value)}
                placeholder="Write a message"
                type="text"
                value={messageText}
              />
              <Button disabled={isSendingMessage || !messageText.trim()} type="submit">
                {isSendingMessage ? "Sending..." : "Send"}
              </Button>
            </form>
          </aside>
        </CardContent>
      </Card>
    </StreamTheme>
  );
};

export default CallRoom;
