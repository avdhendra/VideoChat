import Link from "next/link";
import { redirect } from "next/navigation";

import { getAuthenticatedUser } from "@/lib/session";

import { LoginForm } from "./login-form";

export default async function LoginPage() {
  const currentUser = await getAuthenticatedUser();

  if (currentUser) {
    redirect("/video-call");
  }

  return (
    <main className="flex min-h-full flex-1 items-center justify-center bg-slate-100 px-4 py-10">
      <section className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-slate-900">Login</h1>
          <p className="mt-2 text-sm text-slate-600">Sign in with your email and password.</p>
        </div>

        <LoginForm />

        <p className="mt-6 text-sm text-slate-600">
          Don&apos;t have an account?{" "}
          <Link className="font-semibold text-slate-900 underline" href="/signup">
            Create one
          </Link>
        </p>
      </section>
    </main>
  );
}
