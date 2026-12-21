import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { AuthProvider } from "./AuthContext";
import { useAuth } from "./auth-context";

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock("../services/api", () => ({ default: api, setUnauthorizedHandler: vi.fn() }));

const ana = { id: 7, username: "ana" };

// A request whose answer the test sends when it wants.
const pending = () => {
  let resolve;
  const promise = new Promise((r) => {
    resolve = r;
  });
  return { promise, resolve };
};

// Shows the session and changes it the way the app does: VerifyEmail calls
// setUser, the sidebar calls logout.
function Probe() {
  const { user, loading, setUser, logout } = useAuth();
  return (
    <>
      <p>{loading ? "loading" : user ? `signed in as ${user.username}` : "signed out"}</p>
      <button onClick={() => setUser(ana)}>Sign in</button>
      <button onClick={logout}>Log out</button>
    </>
  );
}

const renderProvider = () =>
  render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  );

beforeEach(() => {
  api.get.mockReset();
  api.post.mockReset();
});

describe("AuthProvider", () => {
  it("asks the server who is signed in when the app opens", async () => {
    api.get.mockResolvedValue({ data: { user: ana } });
    renderProvider();

    expect(screen.getByText("loading")).toBeInTheDocument();
    expect(await screen.findByText("signed in as ana")).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith("/auth/session");
  });

  it("keeps a sign-in that happens while that first answer is on its way", async () => {
    // The confirmation link signs the learner in (VerifyEmail) while the
    // session check, sent before the cookie existed, is still out.
    const session = pending();
    api.get.mockReturnValue(session.promise);
    renderProvider();

    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    await act(async () => session.resolve({ data: { user: null } }));

    expect(screen.getByText("signed in as ana")).toBeInTheDocument();
  });

  it("keeps a log-out that happens while that first answer is on its way", async () => {
    const session = pending();
    api.get.mockReturnValue(session.promise);
    api.post.mockResolvedValue({});
    renderProvider();

    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Log out" })));
    await act(async () => session.resolve({ data: { user: ana } }));

    expect(screen.getByText("signed out")).toBeInTheDocument();
  });
});
