import { expect, test, type Page } from "@playwright/test";

const routePlan = {
  origin: "RIX",
  destinationAirports: ["NCE", "MRS"],
  transferAirports: ["MXP", "BER"],
  arrivalDateStart: "2026-07-21",
  arrivalDateEnd: "2026-07-24",
  latestReturnDate: "2026-08-01",
  minTripDays: 6,
  minSelfTransferHours: 3,
  maxTransferHours: 36,
  reasoningSummary: "MXP and BER are plausible European low-cost transfer hubs for this destination area."
};

type SearchRequestPayload = {
  useTransferWhitelist?: boolean;
  plan?: {
    transferAirports?: string[];
  };
};

function candidate(id: string, kind: "direct" | "self-transfer", side: "outbound" | "return", origin: string, destination: string, price: number) {
  const firstLeg = {
    id: `${id}-leg`,
    provider: "mock",
    origin,
    destination,
    departureAt: side === "outbound" ? "2026-07-22T07:00:00.000Z" : "2026-07-30T12:00:00.000Z",
    arrivalAt: side === "outbound" ? "2026-07-22T10:00:00.000Z" : "2026-07-30T16:00:00.000Z",
    priceAmount: price,
    currency: "EUR",
    carrier: "BT",
    flightNumber: "BT100",
    stops: 0,
    bookingUrl: "https://example.com/book"
  };

  if (kind === "direct") {
    return {
      id,
      side,
      kind,
      legs: [firstLeg],
      origin,
      destination,
      departureAt: firstLeg.departureAt,
      arrivalAt: firstLeg.arrivalAt,
      priceAmount: price,
      currency: "EUR",
      transferAirports: [],
      providers: ["mock"]
    };
  }

  const transfer = side === "outbound" ? "MXP" : "BER";
  const secondLeg = {
    ...firstLeg,
    id: `${id}-leg-2`,
    origin: transfer,
    destination,
    departureAt: side === "outbound" ? "2026-07-22T08:00:00.000Z" : "2026-07-30T17:00:00.000Z",
    arrivalAt: side === "outbound" ? "2026-07-22T10:00:00.000Z" : "2026-07-30T20:00:00.000Z",
    priceAmount: Math.round(price / 2)
  };

  return {
    id,
    side,
    kind,
    legs: [
      { ...firstLeg, destination: transfer, priceAmount: price - secondLeg.priceAmount },
      secondLeg
    ],
    origin,
    destination,
    departureAt: firstLeg.departureAt,
    arrivalAt: secondLeg.arrivalAt,
    priceAmount: price,
    currency: "EUR",
    transferAirports: [transfer],
    providers: ["mock"]
  };
}

function trip(rank: number, totalPrice: number, routeType: "direct" | "open-jaw" | "self-transfer" | "self-transfer open-jaw") {
  const hasSelfTransfer = routeType.includes("self-transfer");
  const isOpenJaw = routeType.includes("open-jaw");
  const outbound = candidate(`out-${rank}`, hasSelfTransfer ? "self-transfer" : "direct", "outbound", "RIX", "NCE", Math.round(totalPrice / 2));
  const returnAirport = isOpenJaw ? "MRS" : "NCE";
  const returnCandidate = candidate(`ret-${rank}`, hasSelfTransfer ? "self-transfer" : "direct", "return", returnAirport, "RIX", totalPrice - outbound.priceAmount);

  return {
    id: `trip-${rank}`,
    rank,
    totalPrice,
    currency: "EUR",
    routeType,
    outbound,
    return: returnCandidate,
    arrivalAirport: "NCE",
    returnAirport,
    tripLengthDays: 8,
    totalLegs: outbound.legs.length + returnCandidate.legs.length,
    providers: ["mock"],
    hasSelfTransfer,
    isOpenJaw,
    savingVsBenchmark: hasSelfTransfer ? 70 : undefined
  };
}

async function mockPlan(page: Page) {
  await page.route("**/api/plan-routes", async (route) => {
    await route.fulfill({ json: { plan: routePlan } });
  });
}

async function mockSearch(page: Page, results = [trip(1, 220, "self-transfer open-jaw"), trip(2, 300, "direct")]) {
  await page.route("**/api/search-flights", async (route) => {
    await route.fulfill({
      json: {
        results,
        benchmark: results.find((result) => !result.hasSelfTransfer),
        cheapestSelfTransferSaving: 80,
        searchedLegs: 42,
        warnings: []
      }
    });
  });
}

async function planAndSearch(page: Page) {
  await page.goto("/");
  await page.getByLabel("Origin airport").fill("RIX");
  await page.getByLabel("Destination airports").fill("NCE, MRS");
  await page.getByRole("button", { name: "Plan routes with GPT" }).click();
  await expect(page.getByTestId("reasoning-summary")).toContainText("plausible");
  await page.getByRole("button", { name: "Search cheapest flights" }).click();
}

test("user can fill search form", async ({ page }) => {
  await mockPlan(page);
  await page.goto("/");
  await page.getByLabel("Origin airport").fill("RIX");
  await page.getByLabel("Destination airports").fill("NCE, MRS, TLS");
  await page.getByLabel("Minimum trip length").fill("7");
  await expect(page.getByLabel("Destination airports")).toHaveValue("NCE, MRS, TLS");
});

test("user can call GPT route planning using mocked API response", async ({ page }) => {
  await mockPlan(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Plan routes with GPT" }).click();
  await expect(page.getByTestId("transfer-chip-list")).toContainText("MXP");
});

test("user can edit transfer airport chips", async ({ page }) => {
  await mockPlan(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Plan routes with GPT" }).click();
  await page.getByRole("button", { name: "Remove MXP" }).click();
  await expect(page.getByTestId("transfer-chip-list")).not.toContainText("MXP");
  await page.getByLabel("Add transfer airport").fill("VIE");
  await page.getByRole("button", { name: "Add" }).click();
  await expect(page.getByTestId("transfer-chip-list")).toContainText("VIE");
});

test("user can switch transfer whitelist off before search", async ({ page }) => {
  const capturedPayloads: SearchRequestPayload[] = [];
  await mockPlan(page);
  await page.route("**/api/search-flights", async (route) => {
    capturedPayloads.push(JSON.parse(route.request().postData() ?? "{}") as SearchRequestPayload);
    await route.fulfill({
      json: {
        results: [trip(1, 190, "direct")],
        benchmark: trip(1, 190, "direct"),
        searchedLegs: 8,
        warnings: []
      }
    });
  });

  await page.goto("/");
  await page.getByRole("button", { name: "Plan routes with GPT" }).click();
  const whitelistSwitch = page.getByTestId("transfer-whitelist-switch");
  await expect(whitelistSwitch).toHaveAttribute("aria-checked", "true");
  await whitelistSwitch.click();
  await expect(whitelistSwitch).toHaveAttribute("aria-checked", "false");
  await expect(page.getByTestId("transfer-chip-list")).toContainText("MXP");
  await page.getByRole("button", { name: "Search cheapest flights" }).click();
  await expect(page.getByTestId("flight-card")).toHaveCount(1);

  expect(capturedPayloads[0]?.useTransferWhitelist).toBe(false);
  expect(capturedPayloads[0]?.plan?.transferAirports).toEqual(["MXP", "BER"]);
});

test("user can run search using mock provider", async ({ page }) => {
  await mockPlan(page);
  await mockSearch(page);
  await planAndSearch(page);
  const cards = page.getByTestId("flight-card");
  await expect(cards).toHaveCount(2);
  await expect(cards.first()).toContainText("220 EUR");
});

test("results render in ascending total price", async ({ page }) => {
  await mockPlan(page);
  await mockSearch(page, [trip(1, 180, "direct"), trip(2, 240, "self-transfer"), trip(3, 310, "open-jaw")]);
  await planAndSearch(page);
  const prices = await page.getByTestId("flight-card").evaluateAll((cards) =>
    cards.map((card) => Number(card.getAttribute("data-price")))
  );

  expect(prices).toEqual([180, 240, 310]);
});

test("direct result appears before self-transfer if cheaper", async ({ page }) => {
  await mockPlan(page);
  await mockSearch(page, [trip(1, 190, "direct"), trip(2, 260, "self-transfer")]);
  await planAndSearch(page);
  await expect(page.getByTestId("flight-card").first()).toContainText("direct");
});

test("self-transfer result appears first if cheaper", async ({ page }) => {
  await mockPlan(page);
  await mockSearch(page, [trip(1, 220, "self-transfer"), trip(2, 310, "direct")]);
  await planAndSearch(page);
  await expect(page.getByTestId("flight-card").first()).toContainText("self-transfer");
});

test("open-jaw badge appears when arrival airport differs from return airport", async ({ page }) => {
  await mockPlan(page);
  await mockSearch(page, [trip(1, 220, "self-transfer open-jaw")]);
  await planAndSearch(page);
  await expect(page.getByTestId("open-jaw-badge")).toBeVisible();
});

test("self-transfer warning appears", async ({ page }) => {
  await mockPlan(page);
  await mockSearch(page, [trip(1, 220, "self-transfer")]);
  await planAndSearch(page);
  await expect(page.getByTestId("self-transfer-warning")).toBeVisible();
});

test("error state appears when API fails", async ({ page }) => {
  await mockPlan(page);
  await page.route("**/api/search-flights", async (route) => {
    await route.fulfill({ status: 500, json: { error: "Provider unavailable" } });
  });
  await planAndSearch(page);
  await expect(page.getByTestId("error-state")).toContainText("Provider unavailable");
});
