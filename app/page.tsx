import { redirect } from "next/navigation";

import { getAuthenticatedUser } from "@/lib/session";

export default async function Home() {
  const currentUser = await getAuthenticatedUser();

  if (currentUser) {
    redirect("/video-call");
  }

  redirect("/login");
}
