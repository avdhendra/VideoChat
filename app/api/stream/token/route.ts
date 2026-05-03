import { NextResponse } from "next/server";

import { getAuthenticatedUser } from "@/lib/session";
import { issueStreamSession } from "@/lib/stream-server";

export const runtime = "nodejs";

export async function POST() {
  const currentUser = await getAuthenticatedUser();

  if (!currentUser) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const streamUser = {
      id: currentUser.sub,
      image: `https://getstream.io/random_svg/?id=${encodeURIComponent(currentUser.sub)}&name=${encodeURIComponent(currentUser.username)}`,
      name: currentUser.username,
    };

    const session = await issueStreamSession(streamUser);
    return NextResponse.json(session, { status: 200 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to prepare Stream session.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

