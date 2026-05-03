import { cn } from "@ui/lib/utils";

type LoadingSkeletonProps = {
  className?: string;
};

export default function LoadingSkeleton({ className }: LoadingSkeletonProps) {
  return (
    <div className={cn("w-full p-4", className)}>
      <div className="mx-auto w-full max-w-4xl rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="animate-pulse space-y-5">
          <div className="h-6 w-40 rounded-md bg-slate-200" />
          <div className="h-4 w-64 rounded-md bg-slate-200" />

          <div className="grid gap-4 md:grid-cols-2">
            <div className="h-56 rounded-xl bg-slate-200" />
            <div className="h-56 rounded-xl bg-slate-200" />
          </div>

          <div className="h-10 w-32 rounded-lg bg-slate-200" />
        </div>
      </div>
    </div>
  );
}
