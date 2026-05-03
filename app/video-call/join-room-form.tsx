"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@ui/components/button";

function parseRoomId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) {
    return null;
  }

  let candidate = trimmed;

  try {
    const asUrl = new URL(trimmed);
    const parts = asUrl.pathname.split("/").filter(Boolean);
    const roomIndex = parts.findIndex((part) => part === "video-call");
    if (roomIndex >= 0 && parts[roomIndex + 1]) {
      candidate = parts[roomIndex + 1];
    }
  } catch {
    const parts = trimmed.split("/").filter(Boolean);
    const roomIndex = parts.findIndex((part) => part === "video-call");
    if (roomIndex >= 0 && parts[roomIndex + 1]) {
      candidate = parts[roomIndex + 1];
    }
  }

  const normalized = decodeURIComponent(candidate)
    .trim()
    .replace(/\s+/g, "-")
    .replace(/^\/+|\/+$/g, "");

  if (!normalized) {
    return null;
  }

  return normalized;
}

export function JoinRoomForm() {
  const router = useRouter();
  const [roomInput, setRoomInput] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const roomId = parseRoomId(roomInput);
    if (!roomId) {
      setErrorMessage("Enter a valid room ID or meeting link.");
      return;
    }

    setIsSubmitting(true);
    router.push(`/video-call/${encodeURIComponent(roomId)}`);
  }

  return (
    <form
      className="mt-4 rounded-xl border border-slate-700 bg-slate-800 p-4"
      onSubmit={handleSubmit}
    >
      <label className="mb-2 block text-sm font-medium text-slate-200" htmlFor="join-room-id">
        Join Existing Room
      </label>
      <p className="mb-3 text-xs text-slate-400">
        Paste room ID or full meeting link (for example: `abc-123` or `/video-call/abc-123`).
      </p>

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          autoComplete="off"
          className="h-10 w-full rounded-md border border-slate-600 bg-slate-900 px-3 text-sm text-white outline-none ring-slate-500 transition focus:ring-2"
          id="join-room-id"
          onChange={(event) => setRoomInput(event.target.value)}
          placeholder="Enter room ID"
          type="text"
          value={roomInput}
        />
        <Button className="sm:w-auto" disabled={isSubmitting} type="submit">
          {isSubmitting ? "Joining..." : "Join Room"}
        </Button>
      </div>

      {errorMessage ? <p className="mt-2 text-xs text-red-300">{errorMessage}</p> : null}
    </form>
  );
}

