import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import VerifyEmail from "./VerifyEmail";

const api = vi.hoisted(() => ({ post: vi.fn() }));
const auth = vi.hoisted(() => ({ setUser: vi.fn() }));
vi.mock("../services/api", () => ({ default: api, API_URL: "/api" }));
vi.mock("../context/auth-context", () => ({ useAuth: () => auth }));

const user = { id: 7, username: "ana", email: "ana@example.com" };
const rejectWith = (status, message) =>
  Object.assign(new Error("Request failed"), { response: { status, data: { message } } });

// Each test uses its own token: the page sends one request per link.
let n = 0;
const nextToken = () => String(++n).padStart(43, "a");

// The component reads the token from the real address bar, as in the browser.
const openLink = (hash) => {
  window.history.replaceState(null, "", `/verify-email${hash}`);
  render(
    <MemoryRouter initialEntries={["/verify-email"]}>
      <Routes>
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/" element={<h1>Dashboard</h1>} />
      </Routes>
    </MemoryRouter>,
  );
};

beforeEach(() => {
  api.post.mockReset();
  auth.setUser.mockReset();
});

describe("VerifyEmail", () => {
  it("confirms the link once, signs the learner in and opens the dashboard", async () => {
    api.post.mockResolvedValue({ data: { user } });
    const token = nextToken();
    openLink(`#token=${token}`);

    // The token is out of the address bar as soon as the page reads it.
    expect(window.location.hash).toBe("");
    expect(await screen.findByRole("heading", { name: "Dashboard" })).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledTimes(1);
    expect(api.post).toHaveBeenCalledWith("/auth/verify-email", { token });
    expect(auth.setUser).toHaveBeenCalledWith(user);
  });

  it("shows the server's message when the link doesn't work, with a way to sign up again", async () => {
    api.post.mockRejectedValue(
      rejectWith(400, "This link is invalid or has expired. Sign up again to get a new one."),
    );
    openLink(`#token=${nextToken()}`);

    expect(await screen.findByRole("alert")).toHaveTextContent("invalid or has expired");
    expect(screen.getByRole("link", { name: "Sign up again" })).toHaveAttribute(
      "href",
      "/register",
    );
    expect(auth.setUser).not.toHaveBeenCalled();
  });

  it("says the link is incomplete without a token, and asks nothing", async () => {
    openLink("");
    expect(screen.getByRole("alert")).toHaveTextContent("This link is incomplete");
    await waitFor(() => expect(api.post).not.toHaveBeenCalled());
  });
});
