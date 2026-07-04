import { db } from "@/lib/db";

export type GithubAccessMatch = "account" | "githubUsername" | "email" | "none";

export interface GithubAccessInput {
  providerAccountId?: string | null;
  githubUsername?: string | null;
  email?: string | null;
}

export interface GithubAccessDecision {
  allowed: boolean;
  match: GithubAccessMatch;
  userId: string | null;
  needsLinkingWarning: boolean;
}

/**
 * Existing app users may still pass GitHub sign-in through the email fallback
 * even when they do not yet have a linked Account row or stored githubUsername.
 * Keep this behavior intentional, log it loudly during sign-in, and backfill the
 * GitHub linkage when you can.
 */
export async function resolveExistingGithubUserAccess({
  providerAccountId,
  githubUsername,
  email,
}: GithubAccessInput): Promise<GithubAccessDecision> {
  if (providerAccountId) {
    const linkedAccount = await db.account.findUnique({
      where: {
        provider_providerAccountId: {
          provider: "github",
          providerAccountId,
        },
      },
      select: { userId: true },
    });

    if (linkedAccount) {
      return {
        allowed: true,
        match: "account",
        userId: linkedAccount.userId,
        needsLinkingWarning: false,
      };
    }
  }

  if (githubUsername) {
    const githubUser = await db.user.findFirst({
      where: {
        githubUsername: {
          equals: githubUsername,
          mode: "insensitive",
        },
      },
      select: { id: true },
    });

    if (githubUser) {
      return {
        allowed: true,
        match: "githubUsername",
        userId: githubUser.id,
        needsLinkingWarning: false,
      };
    }
  }

  if (email) {
    const emailUser = await db.user.findFirst({
      where: {
        email: {
          equals: email,
          mode: "insensitive",
        },
      },
      select: { id: true },
    });

    if (emailUser) {
      return {
        allowed: true,
        match: "email",
        userId: emailUser.id,
        needsLinkingWarning: true,
      };
    }
  }

  return {
    allowed: false,
    match: "none",
    userId: null,
    needsLinkingWarning: false,
  };
}
