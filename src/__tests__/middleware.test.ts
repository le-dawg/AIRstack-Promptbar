import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { middleware } from "@/middleware";

vi.mock("next-auth/jwt", () => ({
  getToken: vi.fn(),
}));

describe("middleware auth gate", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("redirects unauthenticated users to /login", async () => {
    vi.mocked(getToken).mockResolvedValue(null);

    const request = new NextRequest("http://localhost:3000/feed");
    const response = await middleware(request);

    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toContain("/login");
  });

  it("allows authenticated users even when orgMember is missing", async () => {
    vi.mocked(getToken).mockResolvedValue({
      id: "user-1",
      email: "existing@example.com",
      role: "USER",
      username: "existing",
      locale: "en",
    } as never);

    const request = new NextRequest("http://localhost:3000/feed");
    const response = await middleware(request);

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
  });
});
