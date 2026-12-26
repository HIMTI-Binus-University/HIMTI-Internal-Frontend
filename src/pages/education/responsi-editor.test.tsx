import type { Editor } from "@tiptap/react";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import ResponsiEditor from "./responsi-editor";

// JSDOM does not measure text ranges when ProseMirror scrolls to the selection.
const rangeGeometry = {
  getClientRects: () => [],
  getBoundingClientRect: () => new DOMRect(),
};
const missingRangeMethods = Object.entries(rangeGeometry).filter(
  ([name]) => !(name in Range.prototype),
);

beforeAll(() => {
  for (const [name, value] of missingRangeMethods)
    Object.defineProperty(Range.prototype, name, { value, configurable: true });
});

afterAll(() => {
  for (const [name] of missingRangeMethods)
    Reflect.deleteProperty(Range.prototype, name);
});

it("renders stored Markdown with code highlighting, math, tables and safe images", async () => {
  const onChange = vi.fn();
  render(
    <ResponsiEditor
      readOnly
      onChange={onChange}
      value={
        "## Notes\n\n- First\n- Second\n\n$x^2$\n\n```python\nreturn 2\n```\n\n" +
        "| Topic |\n| --- |\n| Functions |\n\n" +
        "![Diagram](https://example.org/diagram.png)\n\n![Unsafe](http://example.org/unsafe.png)"
      }
    />,
  );
  const doc = await screen.findByRole("document", { name: "Summary preview" });
  expect(
    within(doc).getByRole("heading", { name: "Notes", level: 2 }),
  ).toBeInTheDocument();
  expect(within(doc).getAllByRole("listitem")).toHaveLength(2);
  expect(within(doc).getByRole("table")).toHaveTextContent("Functions");
  expect(doc.querySelector(".katex")).not.toBeNull();
  expect(doc.querySelector(".hljs-keyword")).toHaveTextContent("return");
  expect(within(doc).getByRole("img", { name: "Diagram" })).toHaveAttribute(
    "src",
    "https://example.org/diagram.png",
  );
  expect(within(doc).getByRole("img", { name: "Unsafe" })).not.toHaveAttribute(
    "src",
  );
  expect(onChange).not.toHaveBeenCalled();
});

it("inserts formatted math and rejects non-HTTPS links", async () => {
  const onChange = vi.fn();
  render(<ResponsiEditor value="" onChange={onChange} />);
  fireEvent.click(await screen.findByRole("button", { name: "Inline math" }));
  fireEvent.change(screen.getByLabelText("Inline math (LaTeX)"), {
    target: { value: "x^2" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Apply inline math" }));
  expect(onChange).toHaveBeenLastCalledWith(expect.stringContaining("$x^2$"));

  fireEvent.click(screen.getByRole("button", { name: "Link" }));
  fireEvent.change(screen.getByLabelText("Link URL"), {
    target: { value: "http://example.org" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Apply link" }));
  expect(screen.getByRole("alert")).toHaveTextContent("HTTPS");
  expect(onChange).toHaveBeenCalledTimes(1);
  const linkInput = screen.getByLabelText("Link URL");
  fireEvent.change(linkInput, {
    target: { value: "example.org/resource" },
  });
  fireEvent.blur(linkInput);
  expect(linkInput).toHaveValue("https://example.org/resource");
  fireEvent.click(screen.getByRole("button", { name: "Apply link" }));
  expect(onChange).toHaveBeenLastCalledWith(
    expect.stringContaining("](https://example.org/resource)"),
  );
});

it("exposes icon-only formatting controls with labels and pressed states", async () => {
  render(<ResponsiEditor value="" />);
  const bold = await screen.findByRole("button", { name: "Bold" });
  expect(bold).toHaveTextContent(/^$/);
  expect(bold).toHaveAttribute("title", "Bold");
  expect(bold).toHaveAttribute("aria-pressed", "false");
  expect(bold.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  fireEvent.click(bold);
  expect(bold).toHaveAttribute("aria-pressed", "true");
});

it("undoes and redoes edits while continuing to emit Markdown", async () => {
  const onChange = vi.fn();
  render(<ResponsiEditor value="" onChange={onChange} />);
  const editor = await screen.findByRole("textbox", {
    name: "Summary content",
  });
  const undo = screen.getByRole("button", { name: "Undo" });
  const redo = screen.getByRole("button", { name: "Redo" });
  expect(undo).toBeDisabled();
  expect(redo).toBeDisabled();

  fireEvent.paste(editor, {
    clipboardData: {
      getData: (type: string) =>
        type === "text/html" ? "<p><strong>History check</strong></p>" : "",
    },
  });
  expect(undo).toBeEnabled();
  expect(onChange).toHaveBeenLastCalledWith("**History check**");

  fireEvent.click(undo);
  expect(editor).not.toHaveTextContent("History check");
  expect(redo).toBeEnabled();

  fireEvent.click(redo);
  expect(editor).toHaveTextContent("History check");
  expect(onChange).toHaveBeenLastCalledWith("**History check**");
});

it("opens the heading menu from the keyboard and applies the selected level", async () => {
  render(<ResponsiEditor value="Section to format" />);
  const trigger = await screen.findByRole("button", { name: "Text style" });
  fireEvent.keyDown(trigger, { key: "ArrowDown" });
  fireEvent.click(
    await screen.findByRole("menuitemradio", { name: "Heading 2" }),
  );
  expect(
    screen.getByRole("heading", { level: 2, name: "Section to format" }),
  ).toBeInTheDocument();
});

const markdownFile = (text: string, name = "notes.md") =>
  new File([text], name, { type: "text/markdown" });

it("imports a Markdown file into an empty editor", async () => {
  const onChange = vi.fn();
  render(<ResponsiEditor value="" onChange={onChange} />);
  await screen.findByRole("textbox", { name: "Summary content" });
  fireEvent.change(screen.getByLabelText("Markdown file to import"), {
    target: { files: [markdownFile("## Imported\n\n- One\n- Two")] },
  });
  const doc = screen.getByRole("textbox", { name: "Summary content" });
  expect(
    await within(doc).findByRole("heading", { name: "Imported", level: 2 }),
  ).toBeInTheDocument();
  expect(onChange).toHaveBeenLastCalledWith(
    expect.stringContaining("## Imported"),
  );
});

it("asks before replacing existing content and rejects other file types", async () => {
  render(<ResponsiEditor value="Existing text" onChange={vi.fn()} />);
  const doc = await screen.findByRole("textbox", { name: "Summary content" });
  const input = screen.getByLabelText("Markdown file to import");

  fireEvent.change(input, {
    target: { files: [new File(["x"], "slides.pdf", { type: "application/pdf" })] },
  });
  expect(await screen.findByRole("alert")).toHaveTextContent("Markdown file");

  fireEvent.change(input, { target: { files: [markdownFile("# New")] } });
  const confirm = await screen.findByRole("alertdialog", { name: "Replace content" });
  fireEvent.click(within(confirm).getByRole("button", { name: "Cancel" }));
  expect(doc).toHaveTextContent("Existing text");

  fireEvent.change(input, { target: { files: [markdownFile("# New")] } });
  fireEvent.click(
    within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Replace" }),
  );
  expect(
    await within(doc).findByRole("heading", { name: "New", level: 1 }),
  ).toBeInTheDocument();
  expect(doc).not.toHaveTextContent("Existing text");
});

it("keeps the selected image width when saved Markdown is reopened", async () => {
  const onChange = vi.fn();
  const { unmount } = render(
    <ResponsiEditor value="![Tree](https://example.org/tree.png)" onChange={onChange} />,
  );
  const doc = await screen.findByRole("textbox", { name: "Summary content" });
  const { editor } = doc as HTMLElement & { editor: Editor };
  act(() => { editor.commands.setNodeSelection(0); });
  const slider = await screen.findByRole("slider", { name: "Image width" });
  fireEvent.change(slider, { target: { value: "45" } });
  const saved = onChange.mock.lastCall?.[0];
  expect(saved).toContain('![Tree](https://example.org/tree.png "width=45%")');
  unmount();
  render(<ResponsiEditor value={saved} readOnly />);
  expect(await screen.findByRole("img", { name: "Tree" })).toHaveStyle({ width: "45%" });
  expect(screen.queryByRole("slider")).toBeNull();
});

it("imports headings, lists and fenced code from a Notion-style Markdown export", async () => {
  const onChange = vi.fn();
  render(<ResponsiEditor value="" onChange={onChange} />);
  const button = await screen.findByRole("button", { name: "Import .md" });
  expect(button).toBeVisible();
  const input = screen.getByLabelText("Markdown file to import");
  const choose = vi.spyOn(input, "click");
  fireEvent.click(button);
  expect(choose).toHaveBeenCalledOnce();
  const notes = "\uFEFF# Algorithms\r\n\r\n## Steps\r\n\r\n- Read\r\n- Plan\r\n\r\n1. Write\r\n2. Run\r\n\r\n```python\r\ndef run():\r\n    return 42\r\n```";
  fireEvent.change(input, { target: { files: [markdownFile(notes, "Algorithms 123abc.md")] } });
  expect(await screen.findByRole("heading", { level: 1, name: "Algorithms" })).toBeVisible();
  expect(screen.getByRole("heading", { level: 2, name: "Steps" })).toBeVisible();
  expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual(["Read", "Plan", "Write", "Run"]);
  expect(onChange.mock.lastCall?.[0]).toContain("```python\ndef run():\n    return 42\n```");
});

it("exposes image controls on selection and keeps insecure sources out of the editable document", async () => {
  render(<ResponsiEditor value="![Tree](https://example.org/tree.png)\n\n![Unsafe](http://example.org/tree.png)" />);
  const image = await screen.findByRole("img", { name: "Tree" });
  expect(screen.getByRole("img", { name: "Unsafe" })).not.toHaveAttribute("src");
  fireEvent.mouseDown(image);
  expect(await screen.findByRole("slider", { name: "Image width" })).toBeInTheDocument();
  expect(image.parentElement?.querySelectorAll(".resize-handle")).toHaveLength(2);
});

it("reports unedited text exactly as stored after an undone edit", async () => {
  const onChange = vi.fn();
  const stored = "Pointers & arrays\n\n* one\n* two\n\n__bold__";
  render(<ResponsiEditor value={stored} onChange={onChange} />);
  const textbox = await screen.findByRole("textbox", { name: "Summary content" });
  const { editor } = textbox as unknown as { editor: Editor };
  act(() => void editor.commands.insertContent("New "));
  expect(onChange.mock.lastCall?.[0]).toContain("&amp;");
  act(() => void editor.commands.undo());
  expect(onChange).toHaveBeenLastCalledWith(stored);
});
