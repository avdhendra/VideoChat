import { NextResponse } from "next/server";

import { getAuthenticatedUser } from "@/lib/session";
import { getStreamServerClient, toStreamChatChannelId } from "@/lib/stream-server";

type EnsureChatChannelBody = {
  roomId?: string;
};

type StreamApiError = Error & {
  code?: number;
};

function isAlreadyMemberError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  const maybeStreamError = error as StreamApiError;
  const message = error.message.toLowerCase();
  return (
    maybeStreamError.code === 4 ||
    message.includes("already member") ||
    message.includes("member already exists")
  );
}

export const runtime = "nodejs";

export async function POST(request: Request) {
  const currentUser = await getAuthenticatedUser();
  if (!currentUser) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  let body: EnsureChatChannelBody;
  try {
    body = (await request.json()) as EnsureChatChannelBody;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const roomId = body.roomId?.trim() ?? "";
  if (!roomId) {
    return NextResponse.json({ error: "roomId is required." }, { status: 400 });
  }

  const channelId = toStreamChatChannelId(roomId);

  try {
    const streamClient = getStreamServerClient();
    const channel = streamClient.channel("messaging", channelId, {
      created_by_id: currentUser.sub,
      members: [currentUser.sub],
    });

    await channel.create();

    try {
      await channel.addMembers([currentUser.sub]);
    } catch (error) {
      if (!isAlreadyMemberError(error)) {
        throw error;
      }
    }

    return NextResponse.json({ channelId }, { status: 200 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to initialize chat channel.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

