import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Register from "./Register";

const auth = vi.hoisted(() => ({ register: vi.fn() }));
vi.mock("../context/auth-context", () => ({ useAuth: () => auth }));

const fill = () => {
  fireEvent.change(screen.getByLabelText("Username"), { target: { value: "ana_92" } });
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: " ana@example.com " } });
  fireEvent.change(screen.getByLabelText("Password", { exact: true }), {
    target: { value: "Password123" },
  });
};

beforeEach(() => {
  auth.register.mockReset();
  render(
    <MemoryRouter>
      <Register />
    </MemoryRouter>,
  );
});

describe("Register", () => {
  it("asks the learner to check their email once the sign-up is sent", async () => {
    auth.register.mockResolvedValue({
      code: "signup_sent",
      message: "Check your email: we sent a link to finish creating your account.",
    });
    fill();
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    const status = await screen.findByRole("status");
    expect(status).toHaveTextContent("Check your email");
    expect(status).toHaveTextContent("We sent it to ana@example.com");
    expect(status).toHaveTextContent("24 hours");
    expect(auth.register).toHaveBeenCalledWith("ana_92", "ana@example.com", "Password123", "en");
    expect(screen.queryByRole("button", { name: "Create account" })).toBeNull();
  });

  it("keeps the form and shows the error when the username is taken", async () => {
    auth.register.mockRejectedValue(
      Object.assign(new Error("Request failed"), {
        response: { status: 409, data: { message: "Username already taken" } },
      }),
    );
    fill();
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Username already taken");
    expect(screen.getByRole("button", { name: "Create account" })).toBeEnabled();
  });
});
