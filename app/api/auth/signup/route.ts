import { NextResponse } from "next/server";

import {
  AUTH_COOKIE_NAME,
  createAuthToken,
  getAuthCookieOptions,
  hashPassword,
  validateEmail,
  validatePassword,
  validateUsername,
} from "@/lib/auth";
import { createUser, getUserByEmail } from "@/lib/user-store";

type SignupRequestBody = {
  username?: string;
  email?: string;
  password?: string;
};

export const runtime = "nodejs";

export async function POST(request: Request) {
  let requestBody: SignupRequestBody;

  try {
    requestBody = (await request.json()) as SignupRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const username = requestBody.username?.trim() ?? "";
  const email = requestBody.email?.trim().toLowerCase() ?? "";
  const password = requestBody.password ?? "";

  const usernameError = validateUsername(username);
  if (usernameError) {
    return NextResponse.json({ error: usernameError }, { status: 400 });
  }

  const emailError = validateEmail(email);
  if (emailError) {
    return NextResponse.json({ error: emailError }, { status: 400 });
  }

  const passwordError = validatePassword(password);
  if (passwordError) {
    return NextResponse.json({ error: passwordError }, { status: 400 });
  }

  const existingUser = await getUserByEmail(email);
  if (existingUser) {
    return NextResponse.json(
      { error: "An account with this email already exists." },
      { status: 409 },
    );
  }

  const { hash, salt } = await hashPassword(password);

  let createdUser;
  try {
    createdUser = await createUser({
      email,
      passwordHash: hash,
      passwordSalt: salt,
      username,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "USER_ALREADY_EXISTS") {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 },
      );
    }

    throw error;
  }

  const token = createAuthToken({
    email: createdUser.email,
    sub: createdUser.id,
    username: createdUser.username,
  });

  const response = NextResponse.json(
    {
      user: {
        email: createdUser.email,
        id: createdUser.id,
        username: createdUser.username,
      },
    },
    { status: 201 },
  );

  response.cookies.set(AUTH_COOKIE_NAME, token, getAuthCookieOptions());

  return response;
}
