import test from "./next-fixture";
import { expect, webkit } from "@playwright/test";

test.describe("GIVEN default viewport", () => {

  const headingCases = [
    "start-code-end",
    "start---end",
    "start-_-end",
    "start-test-end",
    "start-exampleusername-private-end",
  ];

  const webkitSkippedIds = [
    "start-code-end",
    "start-_-end",
    "start-exampleusername-private-end",
  ];

  headingCases.forEach((id) => {
    test(`THEN should display heading anchor pleasantly: ${id}`, async ({ page, url, browserName }) => {
      test.skip(
        browserName === "webkit" && webkitSkippedIds.includes(id),
        "webkit tests are weird"
      );

      await page.goto(`${url}/notes/FSi3bKWQeQXYTjE1PoTB0`);

      const heading = page.locator(`#${id}`);
      await heading.hover();
      await expect(heading).toHaveScreenshot(["heading-anchor", `${id}.png`]);
    });
  });


  test("THEN check if `NEXT_PUBLIC_ASSET_PREFIX` gets considered", async ({
    page,
    url,
    options: { env },
  }) => {
    await page.goto(url);

    const faviconLinkLocator = page.locator(
      `link[rel='icon'][href^='${env.NEXT_PUBLIC_ASSET_PREFIX}']`
    );
    expect(await faviconLinkLocator.count()).toBe(1);

    const themeLinkLocator = page.locator(
      `link[type='text/css'][id*='theme'][href^='${env.NEXT_PUBLIC_ASSET_PREFIX}']`
    );
    expect(await themeLinkLocator.count()).toBe(4);
  });

  test.describe("WHEN displaying breadcrumbs", () => {
    test("THEN should display breadcrumbs", async ({ page, url }) => {
      await page.goto(`${url}/notes/ufzjlbxfti6endd1o6egr6r`);

      const breadcrumb = page.locator(".ant-breadcrumb");
      await expect(breadcrumb).toHaveScreenshot(["breadcrumb", "normal.png"]);
    });

    test.describe("AND parent has property `has_collection` set", () => {
      test("THEN should display breadcrumbs", async ({ page, url }) => {
        await page.goto(`${url}/notes/rxOL3iDLtytHxCAraYSlg`);

        const breadcrumb = page.locator(".ant-breadcrumb");
        await expect(breadcrumb).toHaveScreenshot([
          "breadcrumb",
          "parent-has_collection.png",
        ]);
      });
    });

    test.describe("AND parent has property `nav_exclude_children` set", () => {
      test("THEN should display breadcrumbs", async ({ page, url }) => {
        await page.goto(`${url}/notes/6ku8rrazosekbz0uv4me13z`);

        const breadcrumb = page.locator(".ant-breadcrumb");
        await expect(breadcrumb).toHaveScreenshot([
          "breadcrumb",
          "parent-nav_exclude_children.png",
        ]);
      });
    });

    test.describe("AND note has property `nav_exclude` set", () => {
      test("THEN should display breadcrumbs", async ({ page, url }) => {
        await page.goto(`${url}/notes/foo-two`);

        const breadcrumb = page.locator(".ant-breadcrumb");
        await expect(breadcrumb).toHaveScreenshot([
          "breadcrumb",
          "parent-nav_exclude.png",
        ]);
      });
    });
  });
});

//TODO: figure out why this fails only for mobile, and fix
test.describe.skip("GIVEN mobile viewport", () => {
  test.use({ viewport: { width: 400, height: 900 } });
  test("THEN layout should be safe", async ({ page, url }) => {
    await page.goto(`${url}/notes/ufzjlbxfti6endd1o6egr6r`);
    expect(await page.locator(".main-content").screenshot()).toMatchSnapshot([
      "layout",
      "safe-layout.png",
    ]);
  });
});
