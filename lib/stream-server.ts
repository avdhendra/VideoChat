import { StreamChat } from "stream-chat";

type StreamUserIdentity = {
  id: string;
  name: string;
  image?: string;
};

declare global {
  var __videoCallingStreamServerClient: StreamChat | undefined;
}

function requireEnv(value: string | undefined, name: string): string {
  const trimmed = value?.trim();
  if (!trimmed) {
    throw new Error(`${name} is required.`);
  }
  return trimmed;
}

export function getStreamApiKey(): string {
  return requireEnv(process.env.NEXT_PUBLIC_STREAM_API_KEY, "NEXT_PUBLIC_STREAM_API_KEY");
}

function getStreamSecretKey(): string {
  return requireEnv(process.env.STREAM_SECRET_KEY, "STREAM_SECRET_KEY");
}

export function getStreamServerClient(): StreamChat {
  if (!globalThis.__videoCallingStreamServerClient) {
    globalThis.__videoCallingStreamServerClient = StreamChat.getInstance(
      getStreamApiKey(),
      getStreamSecretKey(),
    );
  }

  return globalThis.__videoCallingStreamServerClient;
}

export function toStreamChatChannelId(roomId: string): string {
  const normalized = roomId.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "-");
  const compact = normalized.replace(/-+/g, "-").replace(/^-|-$/g, "");
  return compact || "default-room";
}

export async function issueStreamSession(identity: StreamUserIdentity): Promise<{
  apiKey: string;
  token: string;
  user: StreamUserIdentity;
}> {
  const streamClient = getStreamServerClient();

  await streamClient.upsertUser({
    id: identity.id,
    image: identity.image,
    name: identity.name,
  });

  return {
    apiKey: getStreamApiKey(),
    token: streamClient.createToken(identity.id),
    user: identity,
  };
}
