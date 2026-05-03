"use client";

import { useEffect, useState } from "react";
import { AlertCircleIcon, RefreshCcwIcon } from "lucide-react";

import { customFetch } from "@api";
import { Button } from "@ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@ui/components/card";
import LoadingSkeleton from "@ui/components/loading-skeleton";

import CallRoom from "./CallRoom";

type Props = {
  id: string;
};

type StreamSessionResponse = {
  apiKey: string;
  token: string;
  user: {
    id: string;
    name: string;
    image?: string;
  };
};

type ApiErrorResponse = {
  error?: string;
};

function normalizeRoomId(rawId: string): string {
  return rawId.trim();
}

const RoomComponent = ({ id }: Props) => {
  const [streamSession, setStreamSession] = useState<StreamSessionResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadStreamSession() {
      setIsLoading(true);
      setErrorMessage(null);

      try {
        const response = await customFetch("/api/stream/token", {
          method: "POST",
          signal: controller.signal,
        });

        const payload = (await response.json().catch(() => ({}))) as
          | StreamSessionResponse
          | ApiErrorResponse;

        if (!response.ok) {
          const fallbackError =
            response.status === 401
              ? "Your session expired. Please login again."
              : "Unable to initialize call session.";
          const apiError =
            typeof payload === "object" &&
            payload !== null &&
            "error" in payload &&
            typeof payload.error === "string"
              ? payload.error
              : undefined;
          throw new Error(apiError ?? fallbackError);
        }

        setStreamSession(payload as StreamSessionResponse);
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }
        setStreamSession(null);
        setErrorMessage(error instanceof Error ? error.message : "Unknown Stream setup error.");
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadStreamSession();
    return () => controller.abort();
  }, [retryCount]);

  if (isLoading) {
    return <LoadingSkeleton className="p-0" />;
  }

  if (!streamSession || errorMessage) {
    return (
      <Card className="border-red-900/50 bg-slate-900 text-white">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-red-200">
            <AlertCircleIcon className="h-5 w-5" />
            Unable To Join Room
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-slate-300">
          <p>{errorMessage ?? "Call session could not be initialized."}</p>
          <Button onClick={() => setRetryCount((current) => current + 1)} type="button">
            <RefreshCcwIcon className="mr-2 h-4 w-4" />
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <CallRoom
      apiKey={streamSession.apiKey}
      callId={normalizeRoomId(id)}
      user={streamSession.user}
      userToken={streamSession.token}
    />
  );
};

export default RoomComponent;
