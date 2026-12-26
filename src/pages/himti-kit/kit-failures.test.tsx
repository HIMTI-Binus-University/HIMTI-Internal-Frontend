import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { AxiosError, type AxiosResponse } from "axios";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearLegacyKitStorage } from "@/api/himti-kit/queries";
import { NotificationProvider } from "@/components/notification";
import apiClient from "@/config/api-client";
import { AppearanceTab } from "./components/appearance-tab";
import { AttendeesTab } from "./components/attendees-tab";
import { ResourcesTab } from "./components/resources-tab";
import { SoftwareTab } from "./components/software-tab";
import { kitError } from "./kit-error";

const appearance = {
  accentColor: "#16a34a",
  backgroundImageUrl: "https://example.com/bg.png",
  overlayEnabled: true,
  overlayDarkness: 40,
  blurEnabled: false,
  blurIntensity: 2,
};
const lists: Record<string, unknown> = {
  resources: [
    { id: "r1", title: "Calculus", description: "Old text", majors: ["DATA_SCIENCE"], downloadUrl: "https://example.com/a" },
  ],
  software: [{ id: "s1", name: "Editor", description: "Edits", downloadUrl: "https://example.com/b" }],
  attendees: [{ id: "a1", name: "Sample Person", nim: "2600000001" }],
  appearance,
};

const refused = (data: unknown) =>
  new AxiosError("refused", "ERR", undefined, undefined, { status: 400, data } as AxiosResponse);

const show = (ui: ReactNode) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <NotificationProvider>{ui}</NotificationProvider>
    </QueryClientProvider>
  );
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const type = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

beforeEach(() => {
  vi.spyOn(apiClient, "get").mockImplementation(async (url) => ({
    data: { data: lists[url.split("/").pop() as string] },
  }));
  for (const method of ["post", "patch", "delete"] as const) {
    vi.spyOn(apiClient, method).mockRejectedValue(new AxiosError("Network Error"));
  }
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("saved links", () => {
  it.each([
    ["material", "resources", <ResourcesTab />, "Calculus", 1],
    ["software", "software", <SoftwareTab />, "Editor", 2],
  ])("only opens http and https links of a %s", async (_, list, tab, name, linkCount) => {
    const [saved] = lists[list] as object[];
    vi.mocked(apiClient.get).mockResolvedValue({
      data: { data: [saved, { ...saved, id: "x", downloadUrl: "javascript:alert(1)" }] },
    });
    show(tab);
    await screen.findAllByText(name);

    expect(screen.getAllByRole("link")).toHaveLength(linkCount);
    expect(document.querySelector('a[href^="javascript"]')).toBeNull();
    expect(screen.getByText("This link does not lead to a valid web address.")).toBeInTheDocument();
  });
});

describe("when the server refuses a KIT change", () => {
  it("keeps the new material in the open form", async () => {
    show(<ResourcesTab />);
    await screen.findByText("Calculus");
    click("Add Material");
    type(/^Title/, "Algebra");
    type(/Download Link URL/, "https://example.com/algebra");
    fireEvent.click(within(screen.getByRole("dialog")).getByLabelText("Data Science"));
    click("Create Material");

    expect(await screen.findByRole("alert")).toHaveTextContent("Nothing was saved");
    expect(screen.getByLabelText(/^Title/)).toHaveValue("Algebra");
    expect(localStorage).toHaveLength(0);
  });

  it("keeps an edited software entry in the open form and names the wrong field", async () => {
    vi.mocked(apiClient.patch).mockRejectedValue(
      refused({ message: "Validation error", errors: [{ field: "coverImageUrl", message: "Enter a valid web link" }] })
    );
    show(<SoftwareTab />);
    await screen.findByText("Editor");
    click("Edit Editor");
    type(/^Description/, "Changed");
    click("Update Software");

    expect(await screen.findByRole("alert")).toHaveTextContent("Image link: Enter a valid web link");
    expect(screen.getByLabelText(/^Description/)).toHaveValue("Changed");
  });

  it.each([
    ["material", <ResourcesTab />, "Calculus", "Delete Calculus", "Delete Material"],
    ["software", <SoftwareTab />, "Editor", "Delete Editor", "Delete Software"],
    ["attendee", <AttendeesTab />, "Sample Person", "Remove access for Sample Person", "Remove Access"],
  ])("keeps the %s and explains the failed delete", async (_, tab, name, open, confirm) => {
    show(tab);
    await screen.findByText(name);
    click(open);
    click(confirm);
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not");
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });

  it("does not present a failed appearance save or reset as done", async () => {
    const onDraftChange = vi.fn();
    show(<AppearanceTab draft={{ ...{ backgroundUrl: "https://example.com/new.png", primaryColor: "#112233" }, enableOverlay: true, overlayOpacity: 10, enableBlur: false, blurLevel: 0 }} onDraftChange={onDraftChange} />);
    click("Save Appearance");
    expect(await screen.findByRole("alert")).toHaveTextContent("Nothing was saved");

    click("Reset");
    expect(apiClient.post).not.toHaveBeenCalled();
    click("Reset Appearance");
    await waitFor(() =>
      expect(within(screen.getByRole("alertdialog")).getByRole("alert")).toHaveTextContent("Could not reset")
    );
    expect(onDraftChange).not.toHaveBeenCalled();
  });
});

describe("when KIT data cannot load", () => {
  it.each([
    ["materials", <ResourcesTab />],
    ["software", <SoftwareTab />],
    ["attendees", <AttendeesTab />],
    ["appearance", <AppearanceTab draft={null} onDraftChange={vi.fn()} />],
  ])("says so for %s", async (_, tab) => {
    vi.mocked(apiClient.get).mockRejectedValue(new AxiosError("Network Error"));
    show(tab);
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load");
    expect(screen.queryByRole("button", { name: "Save Appearance" })).not.toBeInTheDocument();
  });
});

it("sends an emptied description", async () => {
  vi.mocked(apiClient.patch).mockResolvedValue({ data: { data: (lists.resources as unknown[])[0] } });
  show(<ResourcesTab />);
  await screen.findByText("Calculus");
  click("Edit Calculus");
  type(/^Description/, "");
  click("Update Material");
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(vi.mocked(apiClient.patch).mock.calls[0][1]).toMatchObject({ description: "" });
});

it("names the wrong field in the manual attendee form", async () => {
  show(<AttendeesTab />);
  await screen.findByText("Sample Person");
  click("Add / Import Attendees");
  type(/NIM \(Student/, "12a");
  click("Add Attendee");
  expect(screen.getByLabelText(/Student Full Name/)).toHaveAccessibleDescription("Enter the student's full name.");
  expect(screen.getByLabelText(/NIM \(Student/)).toHaveAccessibleDescription("NIM must contain digits only.");
  expect(apiClient.post).not.toHaveBeenCalled();
});

it("explains the row limit before sending", async () => {
  show(<SoftwareTab />);
  await screen.findByText("Editor");
  click("Import CSV");
  const rows = Array.from({ length: 501 }, (_, i) => `Tool ${i},Text,https://example.com/${i},`);
  type(/Paste CSV/, ["Title,Description,Resource Link,Image Link", ...rows].join("\n"));
  expect(screen.getByRole("alert")).toHaveTextContent("up to 500 rows at once, and this import has 501");
  expect(screen.getByRole("button", { name: "Import 501 Software" })).toBeDisabled();
}, 30_000);

it("names the row of a refused import", () => {
  const cause = refused({
    message: "Validation error",
    errors: [{ field: "resources.1.downloadUrl", message: "Enter a valid web link" }],
  });
  expect(kitError(cause, undefined, (i) => ["First", "Second"][i])).toEqual({
    field: "downloadUrl",
    message: '"Second": Download link: Enter a valid web link',
  });
});

it("does not claim a timed out change was lost", () => {
  expect(kitError(new AxiosError("timeout", "ECONNABORTED")).message).toContain("may or may not have gone through");
});

it("removes only the old KIT browser copies", () => {
  ["himti_kit_mock_resources_v3", "himti_kit_appearance_config_v4", "other"].forEach((key) =>
    localStorage.setItem(key, "x")
  );
  clearLegacyKitStorage();
  expect(Object.keys(localStorage)).toEqual(["other"]);
});
