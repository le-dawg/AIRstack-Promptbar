import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db";
import { resolveExistingGithubUserAccess } from "@/lib/auth/github-access";

vi.mock("@/lib/db", () => ({
  db: {
    account: {
      findUnique: vi.fn(),
    },
    user: {
      findFirst: vi.fn(),
    },
  },
}));

describe("resolveExistingGithubUserAccess", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(db.account.findUnique).mockResolvedValue(null);
    vi.mocked(db.user.findFirst).mockResolvedValue(null);
  });

  it("allows a GitHub account already linked in Account", async () => {
    vi.mocked(db.account.findUnique).mockResolvedValue({ userId: "user-account" } as never);

    const result = await resolveExistingGithubUserAccess({
      providerAccountId: "12345",
      githubUsername: "le-dawg",
      email: "dawid@ai-raadgivning.dk",
    });

    expect(result).toEqual({
      allowed: true,
      match: "account",
      userId: "user-account",
      needsLinkingWarning: false,
    });
  });

  it("allows an existing user matched by githubUsername", async () => {
    vi.mocked(db.user.findFirst).mockResolvedValueOnce({ id: "user-gh" } as never);

    const result = await resolveExistingGithubUserAccess({
      providerAccountId: null,
      githubUsername: "le-dawg",
      email: "other@example.com",
    });

    expect(result).toEqual({
      allowed: true,
      match: "githubUsername",
      userId: "user-gh",
      needsLinkingWarning: false,
    });
  });

  it("allows an existing user matched only by email and flags the fallback", async () => {
    vi.mocked(db.user.findFirst)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: "user-email" } as never);

    const result = await resolveExistingGithubUserAccess({
      providerAccountId: null,
      githubUsername: "new-github-login",
      email: "existing@example.com",
    });

    expect(result).toEqual({
      allowed: true,
      match: "email",
      userId: "user-email",
      needsLinkingWarning: true,
    });
  });

  it("denies a GitHub login that does not match any existing app user", async () => {
    const result = await resolveExistingGithubUserAccess({
      providerAccountId: null,
      githubUsername: "unknown-user",
      email: "unknown@example.com",
    });

    expect(result).toEqual({
      allowed: false,
      match: "none",
      userId: null,
      needsLinkingWarning: false,
    });
  });
});
