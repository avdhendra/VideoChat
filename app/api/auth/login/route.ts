import { NextResponse } from "next/server";

import {
  AUTH_COOKIE_NAME,
  createAuthToken,
  getAuthCookieOptions,
  validateEmail,
  validatePassword,
  verifyPassword,
} from "@/lib/auth";
import { getUserByEmail } from "@/lib/user-store";

type LoginRequestBody = {
  email?: string;
  password?: string;
};

const INVALID_CREDENTIALS_ERROR = "Invalid email or password.";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let requestBody: LoginRequestBody;

  try {
    requestBody = (await request.json()) as LoginRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const email = requestBody.email?.trim().toLowerCase() ?? "";
  const password = requestBody.password ?? "";

  const emailError = validateEmail(email);
  if (emailError) {
    return NextResponse.json({ error: emailError }, { status: 400 });
  }

  const passwordError = validatePassword(password);
  if (passwordError) {
    return NextResponse.json({ error: passwordError }, { status: 400 });
  }

  const user = await getUserByEmail(email);
  if (!user) {
    return NextResponse.json({ error: INVALID_CREDENTIALS_ERROR }, { status: 401 });
  }

  const isPasswordValid = await verifyPassword(password, user.passwordSalt, user.passwordHash);
  if (!isPasswordValid) {
    return NextResponse.json({ error: INVALID_CREDENTIALS_ERROR }, { status: 401 });
  }

  const token = createAuthToken({
    email: user.email,
    sub: user.id,
    username: user.username,
  });

  const response = NextResponse.json(
    {
      user: {
        email: user.email,
        id: user.id,
        username: user.username,
      },
    },
    { status: 200 },
  );

  response.cookies.set(AUTH_COOKIE_NAME, token, getAuthCookieOptions());

  return response;
}
