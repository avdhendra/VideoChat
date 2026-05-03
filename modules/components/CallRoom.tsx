"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Call,
  CallControls,
  SpeakerLayout,
  StreamCall,
  StreamTheme,
  StreamVideo,
  StreamVideoClient,
  User,
} from "@stream-io/video-react-sdk";
import { StreamChat, Channel } from "stream-chat";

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

        const nextVideoClient = new StreamVideoClient(apiKey);
        localVideoClient = nextVideoClient;
        await nextVideoClient.connectUser(streamUser, userToken);

        const nextCall = nextVideoClient.call("default", callId, { reuseInstance: true });
        localCall = nextCall;

        await nextCall.join({ create: true });

        const nextChatClient = new StreamChat(apiKey);
        localChatClient = nextChatClient;
        await nextChatClient.connectUser(
          {
            id: user.id,
            image: user.image,
            name: user.name,
          },
          userToken,
        );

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
                <div className="flex h-full min-h-[420px] flex-col">
                  <div className="min-h-0 flex-1 p-2">
                    <SpeakerLayout participantsBarPosition="bottom" />
                  </div>
                  <div className="border-t border-slate-800 p-2">
                    <CallControls onLeave={handleLeaveCall} />
                  </div>
                </div>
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
