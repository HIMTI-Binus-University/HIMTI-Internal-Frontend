import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LINK_FIELD_ERROR } from "@/utils/http-url";
import materialsCsv from "../__fixtures__/learning_materials.csv?raw";
import softwareCsv from "../__fixtures__/software.csv?raw";
import { AttendeeImportDialog } from "./attendee-import-dialog";
import { ResourceFormDialog } from "./resource-form-dialog";
import { ResourceImportDialog } from "./resource-import-dialog";
import { SoftwareImportDialog } from "./software-import-dialog";

vi.mock("@/components/notification", () => ({
  backendMessage: (_err: unknown, fallback: string) => fallback,
}));

afterEach(cleanup);

const paste = (text: string) =>
  fireEvent.change(screen.getByLabelText(/Or Paste CSV Data Directly/i), { target: { value: text } });

describe("CSV files from Excel", () => {
  const link = "https://example.com/a";
  const props = { open: true, onOpenChange: vi.fn(), onSubmit: vi.fn() };
  const dialogs = [
    ["attendees", <AttendeeImportDialog {...props} />, "Name,NIM\r\nJosé Müller,2600000001", "Row 1 student full name"],
    ["materials", <ResourceImportDialog {...props} existingTitles={[]} />, `Title,Resource Link\r\nJosé Müller,${link}`, "Row 1 Title"],
    ["software", <SoftwareImportDialog {...props} existingNames={[]} />, `Title,Resource Link\r\nJosé Müller,${link}`, "Row 1 Title"],
  ] as const;
  const encodings = [
    ["UTF-8", (text: string) => new TextEncoder().encode(text)],
    ["UTF-8 with a byte order mark", (text: string) => new TextEncoder().encode(`\uFEFF${text}`)],
    ["older Windows", (text: string) => Uint8Array.from(text, (char) => char.charCodeAt(0))],
  ] as const;

  it.each(dialogs.flatMap((dialog) => encodings.map((encoding) => [...dialog, ...encoding] as const)))(
    "keeps accented %s",
    async (_, dialog, text, field, __, encode) => {
      render(dialog);
      const bulk = screen.queryByRole("button", { name: /Bulk Import/ });
      if (bulk) fireEvent.click(bulk);
      fireEvent.change(document.querySelector('input[type="file"]')!, {
        target: { files: [new File([encode(text)], "list.csv")] },
      });
      expect(await screen.findByLabelText(field)).toHaveValue("José Müller");
    }
  );
});

describe("ResourceImportDialog", () => {
  it("imports all 23 materials from learning_materials.csv with their majors", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<ResourceImportDialog open onOpenChange={vi.fn()} onSubmit={onSubmit} existingTitles={[]} />);

    paste(materialsCsv);
    expect(screen.getByText("23 of 23 valid")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Import 23 Materials" }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    const rows = onSubmit.mock.calls[0][0];
    expect(rows).toHaveLength(23);
    expect(rows[0].majors).toHaveLength(10);
    expect(rows.find((r: { title: string }) => r.title === "Computer Security Fundamental").majors).toEqual([
      "Cyber Security",
    ]);
  });

  it("flags bad rows, lets them be fixed, and skips the rest", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <ResourceImportDialog open onOpenChange={vi.fn()} onSubmit={onSubmit} existingTitles={["Calculus"]} />
    );

    paste(
      [
        "Title,Description,Resource Link,Image Link,Majors",
        "Calculus,x,https://drive.google.com/a,,Computer Science",
        "Physics,x,https://drive.google.com/b,,Physics",
        "Statistics,x,not-a-link,,Data Science",
      ].join("\n")
    );

    expect(screen.getByText("Already exists, will be skipped")).toBeInTheDocument();
    expect(screen.getByText("Unknown major: Physics")).toBeInTheDocument();
    expect(screen.getByText(LINK_FIELD_ERROR)).toBeInTheDocument();
    expect(screen.getByText("0 of 3 valid")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Row 2 Majors (; separated)"), { target: { value: "Cyber Security" } });
    fireEvent.click(screen.getByRole("button", { name: "Import 1 Materials" }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toEqual([
      expect.objectContaining({ title: "Physics", majors: ["Cyber Security"] }),
    ]);
  });
});

describe("SoftwareImportDialog", () => {
  it("imports software.csv, mapping Title to name", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<SoftwareImportDialog open onOpenChange={vi.fn()} onSubmit={onSubmit} existingNames={[]} />);

    paste(softwareCsv);
    fireEvent.click(screen.getByRole("button", { name: "Import 1 Software" }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0]).toEqual([
      expect.objectContaining({ name: "Software Guidebook", logoUrl: expect.stringMatching(/SOFTWARE%20LIST/) }),
    ]);
  });
});

describe("ResourceFormDialog majors checklist", () => {
  it("submits several majors and supports select all", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<ResourceFormDialog open onOpenChange={vi.fn()} onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText(/Title/i), { target: { value: "Calculus" } });
    fireEvent.change(screen.getByLabelText(/Resource \/ Download Link URL/i), {
      target: { value: "https://drive.google.com/calc" },
    });
    fireEvent.click(screen.getByRole("checkbox", { name: "Data Science" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Computer Science" }));
    fireEvent.click(screen.getByRole("button", { name: /Create Material/i }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    expect(onSubmit.mock.calls[0][0].majors).toEqual(["Computer Science", "Data Science"]);

    fireEvent.click(screen.getByRole("checkbox", { name: "Select all majors" }));
    expect(screen.getByText("10 of 10 selected")).toBeInTheDocument();
  });

  it("loads every major of the material being edited", () => {
    render(
      <ResourceFormDialog
        open
        onOpenChange={vi.fn()}
        onSubmit={vi.fn()}
        initialData={{
          id: "r1",
          title: "Calculus",
          resourceUrl: "https://drive.google.com/calc",
          majors: ["Data Science", "Digital Psychology"],
        }}
      />
    );
    expect(screen.getByRole("checkbox", { name: "Data Science" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Digital Psychology" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Computer Science" })).not.toBeChecked();
    expect(screen.getByText("2 of 10 selected")).toBeInTheDocument();
  });
});
