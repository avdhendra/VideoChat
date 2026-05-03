import { randomUUID } from "node:crypto";
import Link from "next/link";
import { redirect } from "next/navigation";

import { getAuthenticatedUser } from "@/lib/session";

import { JoinRoomForm } from "./join-room-form";
import { LogoutButton } from "./logout-button";

export default async function VideoCallPage() {
  const currentUser = await getAuthenticatedUser();

  if (!currentUser) {
    redirect("/login");
  }

  const meetingId = randomUUID();

  return (
    <main className="flex min-h-full flex-1 items-center justify-center bg-slate-950 px-4 py-10 text-white">
      <section className="w-full max-w-5xl rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl">
        <div className="mb-6 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm text-slate-300">Signed in as {currentUser.username}</p>
            <p className="text-xs text-slate-400">{currentUser.email}</p>
          </div>
          <LogoutButton />
        </div>

        <h1 className="text-3xl font-bold tracking-tight">Video Calling</h1>
        <p className="mt-2 text-sm text-slate-300">
          You are authenticated. This is your protected video calling page.
        </p>

        <Link
          className="mt-8 block rounded-xl border border-slate-700 bg-slate-800 p-6 transition hover:border-slate-500 hover:bg-slate-700"
          href={`/video-call/${meetingId}`}
        >
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold text-white">New Meeting Room</h2>
              <p className="mt-2 text-sm text-slate-300">
                Click this card or use the button to join a new meet.
              </p>
            </div>
            <span className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950">
              Join Meet
            </span>
          </div>
        </Link>
        <JoinRoomForm />

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="flex h-56 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-sm text-slate-300">
            Local video preview
          </div>
          <div className="flex h-56 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-sm text-slate-300">
            Remote participant video
          </div>
        </div>
      </section>
    </main>
  );
}
