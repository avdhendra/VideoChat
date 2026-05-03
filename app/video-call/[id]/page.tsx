import Link from "next/link";
import { redirect } from "next/navigation";

import RoomComponent from "@/modules/components/RoomComponents";
import { getAuthenticatedUser } from "@/lib/session";

type MeetingPageProps = {
  params: Promise<{ id: string }>;
};

export default async function MeetingPage({ params }: MeetingPageProps) {
  const currentUser = await getAuthenticatedUser();

  if (!currentUser) {
    redirect("/login");
  }

  const { id } = await params;

  return (
    <main className="flex min-h-full flex-1 items-center justify-center bg-slate-950 px-4 py-10 text-white">
      <section className="w-full max-w-7xl space-y-4">
        <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900 px-4 py-3">
          <div>
            <p className="text-sm text-slate-300">Meeting ID: {id}</p>
            <p className="text-xs text-slate-400">
              Signed in as {currentUser.username} ({currentUser.email})
            </p>
          </div>
          <Link
            className="rounded-lg border border-slate-600 px-4 py-2 text-sm font-medium text-slate-100 transition hover:bg-slate-800"
            href="/video-call"
          >
            Back
          </Link>
        </div>

        <RoomComponent id={id} />
      </section>
    </main>
  );
}
