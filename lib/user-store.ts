import { dbQuery } from "@/lib/db";

export type StoredUser = {
  id: string;
  username: string;
  email: string;
  passwordHash: string;
  passwordSalt: string;
  createdAt: string;
  updatedAt: string;
};

type UserRow = {
  id: string;
  username: string;
  email: string;
  password_hash: string;
  password_salt: string;
  created_at: Date;
  updated_at: Date;
};

type PgError = Error & { code?: string };

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function mapUserRow(row: UserRow): StoredUser {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    passwordHash: row.password_hash,
    passwordSalt: row.password_salt,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

function isPgError(error: unknown): error is PgError {
  return error instanceof Error;
}

export async function getUserByEmail(email: string): Promise<StoredUser | null> {
  const normalizedEmail = normalizeEmail(email);
  const result = await dbQuery<UserRow>(
    `SELECT id, username, email, password_hash, password_salt, created_at, updated_at
     FROM users
     WHERE email = $1
     LIMIT 1`,
    [normalizedEmail],
  );

  if (!result.rowCount) {
    return null;
  }

  return mapUserRow(result.rows[0]);
}

export async function createUser(input: {
  username: string;
  email: string;
  passwordHash: string;
  passwordSalt: string;
}): Promise<StoredUser> {
  const normalizedEmail = normalizeEmail(input.email);

  try {
    const result = await dbQuery<UserRow>(
      `INSERT INTO users (username, email, password_hash, password_salt)
       VALUES ($1, $2, $3, $4)
       RETURNING id, username, email, password_hash, password_salt, created_at, updated_at`,
      [input.username.trim(), normalizedEmail, input.passwordHash, input.passwordSalt],
    );

    return mapUserRow(result.rows[0]);
  } catch (error) {
    if (isPgError(error) && error.code === "23505") {
      throw new Error("USER_ALREADY_EXISTS");
    }
    throw error;
  }
}
