import Link from "next/link";
import { redirect } from "next/navigation";

import { getAuthenticatedUser } from "@/lib/session";

import { SignupForm } from "./signup-form";

export default async function SignupPage() {
  const currentUser = await getAuthenticatedUser();

  if (currentUser) {
    redirect("/video-call");
  }

  return (
    <main className="flex min-h-full flex-1 items-center justify-center bg-slate-100 px-4 py-10">
      <section className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-slate-900">Sign Up</h1>
          <p className="mt-2 text-sm text-slate-600">Create an account to start video calling.</p>
        </div>

        <SignupForm />

        <p className="mt-6 text-sm text-slate-600">
          Already have an account?{" "}
          <Link className="font-semibold text-slate-900 underline" href="/login">
            Login
          </Link>
        </p>
      </section>
    </main>
  );
}
