import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Login from "./Login";

const auth = vi.hoisted(() => ({ login: vi.fn() }));
const api = vi.hoisted(() => ({ post: vi.fn() }));
vi.mock("../context/auth-context", () => ({ useAuth: () => auth }));
vi.mock("../services/api", () => ({ default: api, API_URL: "/api" }));

const rejectWith = (status, data) =>
  Object.assign(new Error("Request failed"), { response: { status, data } });

const logIn = () => {
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: "ana@example.com" } });
  fireEvent.change(screen.getByLabelText("Password", { exact: true }), {
    target: { value: "Password123" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Log in" }));
};

beforeEach(() => {
  auth.login.mockReset();
  api.post.mockReset();
  render(
    <MemoryRouter>
      <Login />
    </MemoryRouter>,
  );
});

describe("Login before the email is confirmed", () => {
  it("says so and sends a new link with the same email and password", async () => {
    auth.login.mockRejectedValue(
      rejectWith(403, { message: "Confirm your email to log in.", code: "email_not_confirmed" }),
    );
    api.post.mockResolvedValue({ data: { message: "We sent you a new link. Check your email." } });
    logIn();

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Confirm your email to log in.");
    fireEvent.click(within(alert).getByRole("button", { name: "Send a new link" }));

    expect(await screen.findByRole("status")).toHaveTextContent("We sent you a new link.");
    expect(api.post).toHaveBeenCalledWith("/auth/resend-confirmation", {
      email: "ana@example.com",
      password: "Password123",
    });
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("offers no new link for a wrong password", async () => {
    auth.login.mockRejectedValue(rejectWith(401, { message: "Invalid email or password" }));
    logIn();

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Invalid email or password");
    expect(within(alert).queryByRole("button")).toBeNull();
  });
});
