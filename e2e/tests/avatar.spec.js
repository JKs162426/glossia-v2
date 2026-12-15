import { test, expect } from "../fixtures.js";

// Account → Avatar: a preset avatar in place of the initial.

const saved = (page) =>
  page.waitForResponse(
    (r) => r.url().endsWith("/api/users/me") && r.request().method() === "PATCH" && r.ok(),
  );

test("a learner picks an avatar, keeps it after a reload and goes back to the initial", async ({
  page,
  user,
}) => {
  const picker = page.getByRole("group", { name: "Avatar" });
  const menuAvatar = page.locator(".sidebar-user .avatar");
  const initial = user.username.charAt(0).toUpperCase();

  await page.goto("/account");

  await test.step("new accounts show their initial", async () => {
    await expect(picker.getByRole("radio", { name: "Use my initial" })).toBeChecked();
    await expect(menuAvatar).toHaveText(initial);
  });

  await test.step("picking the comet shows it in the menu at once and saves it", async () => {
    const save = saved(page);
    await picker.getByRole("radio", { name: "Comet" }).check();
    await expect(menuAvatar.locator("svg")).toBeVisible();
    expect((await save).request().postDataJSON()).toEqual({ avatar: "comet" });
  });

  await test.step("the comet is still there after a reload", async () => {
    await page.reload();
    await expect(picker.getByRole("radio", { name: "Comet" })).toBeChecked();
    await expect(menuAvatar.locator("svg")).toBeVisible();
  });

  await test.step("arrow keys move through the avatars, and only the last one is saved", async () => {
    const requests = [];
    page.on(
      "request",
      (r) => r.url().endsWith("/api/users/me") && r.method() === "PATCH" && requests.push(r),
    );
    await picker.getByRole("radio", { name: "Comet" }).focus();
    const save = saved(page);
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect(picker.getByRole("radio", { name: "Use my initial" })).toBeChecked();
    expect((await save).request().postDataJSON()).toEqual({ avatar: null });
    expect(requests).toHaveLength(1);
  });

  await test.step("back to the initial after a reload", async () => {
    await page.reload();
    await expect(picker.getByRole("radio", { name: "Use my initial" })).toBeChecked();
    await expect(menuAvatar).toHaveText(initial);
  });
});
