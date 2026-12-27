import type { HocuspocusProvider } from "@hocuspocus/provider";
import Collaboration from "@tiptap/extension-collaboration";
import CollaborationCaret from "@tiptap/extension-collaboration-caret";
import { useEffect, useRef, useState, type FormEvent } from "react";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import Image from "@tiptap/extension-image";
import Mathematics from "@tiptap/extension-mathematics";
import { TableKit } from "@tiptap/extension-table";
import { Markdown } from "@tiptap/markdown";
import { EditorContent, NodeViewWrapper, ReactNodeViewRenderer, useEditor, useEditorState, type NodeViewProps } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import cpp from "highlight.js/lib/languages/cpp";
import javascript from "highlight.js/lib/languages/javascript";
import python from "highlight.js/lib/languages/python";
import sql from "highlight.js/lib/languages/sql";
import { createLowlight } from "lowlight";
import {
  Bold,
  ChevronDown,
  Code,
  Heading,
  Heading2,
  Heading3,
  FileUp,
  Image as ImageIcon,
  Italic,
  Link,
  List,
  ListOrdered,
  Pilcrow,
  Quote,
  Redo2,
  Sigma,
  SquareCode,
  SquareSigma,
  Strikethrough,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import "katex/dist/katex.min.css";
import "./responsi-editor.css";

import { DialogPresence } from "@/components/ui/presence";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { normalizeEducationUrl } from "./url-input";

function publicHttpsUrl(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.username && !url.password)
      return url.href;
  } catch {
    return undefined;
  }
}

function imageWidth(title: unknown) {
  const match = typeof title === "string" && /^width=([1-9]\d|100)%$/.exec(title);
  return match ? Number(match[1]) : undefined;
}

function ResizableImage({ node, selected, updateAttributes, editor, getPos }: NodeViewProps) {
  const [preview, setPreview] = useState<number>();
  const width = preview ?? imageWidth(node.attrs.title);
  return (
    <NodeViewWrapper className="responsi-image" contentEditable={false}>
      <div style={{ width: width ? `${width}%` : "fit-content" }} data-selected={selected}>
        <img
          alt={node.attrs.alt ?? ""}
          src={publicHttpsUrl(node.attrs.src)}
          referrerPolicy="no-referrer"
          draggable={false}
          onMouseDown={(event) => {
            const pos = getPos();
            if (typeof pos !== "number") return;
            event.preventDefault();
            editor.commands.setNodeSelection(pos);
          }}
        />
        {selected && ["top", "bottom"].map((edge) => (
          <span
            key={edge}
            aria-hidden="true"
            className={`resize-handle ${edge}`}
            onPointerDown={(event) => {
              event.preventDefault();
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={(event) => {
              const handle = event.currentTarget;
              if (!handle.hasPointerCapture(event.pointerId)) return;
              const bounds = handle.closest(".responsi-image")!.getBoundingClientRect();
              if (!bounds.width) return;
              const percent = Math.round(100 * (event.clientX - bounds.left) / bounds.width);
              setPreview(Math.max(10, Math.min(100, percent)));
            }}
            onPointerCancel={() => setPreview(undefined)}
            onPointerUp={() => {
              if (preview) updateAttributes({ width: `${preview}%`, title: `width=${preview}%` });
              setPreview(undefined);
            }}
          />
        ))}
      </div>
    </NodeViewWrapper>
  );
}

const editorExtensions = [
  CodeBlockLowlight.configure({
    lowlight: createLowlight({ cpp, javascript, python, sql }),
  }),
  Mathematics.configure({
    katexOptions: { trust: false, maxExpand: 1000, throwOnError: false },
  }),
  TableKit,
  Image.extend({
    addNodeView() {
      return this.editor.options.editable ? ReactNodeViewRenderer(ResizableImage) : null;
    },
    parseMarkdown(token, helpers) {
      const width = imageWidth(token.title);
      return helpers.createNode("image", {
        src: token.href,
        alt: token.text,
        title: token.title,
        width: width ? `${width}%` : null,
      });
    },
    renderHTML({ HTMLAttributes }) {
      const { src, alt, title } = HTMLAttributes;
      const width = imageWidth(title);
      return [
        "img",
        {
          src: typeof src === "string" ? publicHttpsUrl(src) : undefined,
          alt: typeof alt === "string" ? alt : "",
          style: width ? `width: ${width}%` : undefined,
          referrerpolicy: "no-referrer",
        },
      ];
    },
  }),
  Markdown,
];

const starterKit = (collaborative: boolean) => StarterKit.configure({
    codeBlock: false,
    ...(collaborative ? { undoRedo: false as const } : {}),
    trailingNode: false,
    link: {
      openOnClick: false,
      isAllowedUri: (url) => Boolean(publicHttpsUrl(url)),
    },
  });

type InsertKind = "Link" | "Image" | "Inline math" | "Block math";
const insertIcons = {
  Link,
  Image: ImageIcon,
  "Inline math": Sigma,
  "Block math": SquareSigma,
} satisfies Record<InsertKind, LucideIcon>;

const MAX_IMPORT_BYTES = 1024 * 1024;

export default function ResponsiEditor({
  value,
  onChange,
  readOnly = false,
  provider,
  collaboratorName,
}: {
  value: string;
  onChange?: (markdown: string) => void;
  readOnly?: boolean;
  provider?: HocuspocusProvider;
  collaboratorName?: string;
}) {
  const lastMarkdown = useRef(value);
  // Opening text can rewrite its Markdown (& becomes &amp;, * becomes -) without
  // an edit. Unedited text is always reported exactly as it was given.
  const opened = useRef({ value, markdown: value });
  const insertInput = useRef<HTMLInputElement>(null);
  const returnFocusToEditor = useRef(false);
  const [insert, setInsert] = useState<InsertKind | null>(null);
  const [field, setField] = useState("");
  const [error, setError] = useState("");
  const importInput = useRef<HTMLInputElement>(null);
  const [pendingImport, setPendingImport] = useState<{
    name: string;
    markdown: string;
  } | null>(null);
  const [importError, setImportError] = useState("");
  const editor = useEditor({
    extensions: [
      starterKit(Boolean(provider)),
      ...editorExtensions,
      ...(provider ? [
        Collaboration.configure({ document: provider.document }),
        CollaborationCaret.configure({
          provider,
          user: { name: collaboratorName, color: "#2563eb" },
        }),
      ] : []),
    ],
    content: provider ? undefined : value,
    contentType: "markdown",
    immediatelyRender: false,
    editable: !readOnly,
    editorProps: {
      attributes: {
        role: readOnly ? "document" : "textbox",
        "aria-label": readOnly ? "Summary preview" : "Summary content",
        ...(readOnly ? {} : { "aria-multiline": "true" }),
        class:
          "responsi-document min-h-64 p-4 text-sm leading-7 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-6",
      },
    },
    onCreate: ({ editor }) => {
      if (provider) onChange?.(editor.getMarkdown());
      else opened.current = { value, markdown: editor.getMarkdown() };
    },
    onUpdate: ({ editor }) => {
      const markdown = editor.getMarkdown();
      lastMarkdown.current =
        !provider && markdown === opened.current.markdown
          ? opened.current.value
          : markdown;
      onChange?.(lastMarkdown.current);
    },
  }, [provider, readOnly]);

  useEffect(() => {
    if (provider || !editor || value === lastMarkdown.current) return;
    editor.commands.setContent(value, {
      contentType: "markdown",
      emitUpdate: false,
    });
    lastMarkdown.current = value;
    opened.current = { value, markdown: editor.getMarkdown() };
  }, [editor, provider, value]);

  useEffect(() => {
    if (insert) insertInput.current?.focus();
  }, [insert]);

  const active = useEditorState({
    editor,
    selector: ({ editor }) =>
      editor
        ? {
            image: editor.isActive("image"),
            width: imageWidth(editor.getAttributes("image").title) ?? 100,
            bold: editor.isActive("bold"),
            italic: editor.isActive("italic"),
            strike: editor.isActive("strike"),
            heading2: editor.isActive("heading", { level: 2 }),
            heading3: editor.isActive("heading", { level: 3 }),
            bullets: editor.isActive("bulletList"),
            numbered: editor.isActive("orderedList"),
            canUndo: editor.can().undo(),
            canRedo: editor.can().redo(),
            quote: editor.isActive("blockquote"),
            code: editor.isActive("code"),
            codeBlock: editor.isActive("codeBlock"),
            language: editor.getAttributes("codeBlock").language as
              | string
              | undefined,
            link: editor.isActive("link"),
          }
        : null,
  });

  if (!editor)
    return (
      <p role="status" className="p-4">
        Loading editor...
      </p>
    );
  if (readOnly) return <EditorContent className="min-h-0 overflow-auto" editor={editor} />;

  const applyImport = (markdown: string) => {
    editor.chain().focus(undefined, { scrollIntoView: false }).setContent(markdown, { contentType: "markdown" }).run();
    setPendingImport(null);
  };

  const readImport = async (file: File | undefined) => {
    if (importInput.current) importInput.current.value = "";
    setImportError("");
    if (!file) return;
    if (!/\.(md|markdown|txt)$/i.test(file.name)) {
      setImportError("Choose a Markdown file (.md, .markdown or .txt).");
      return;
    }
    if (file.size > MAX_IMPORT_BYTES) {
      setImportError("That file is larger than 1 MB.");
      return;
    }
    const text = await file.text();
    // Drop a UTF-8 byte order mark so it does not show up as content.
    const markdown = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
    if (!markdown.trim()) {
      setImportError("That file is empty.");
      return;
    }
    if (editor.isEmpty) applyImport(markdown);
    else setPendingImport({ name: file.name, markdown });
  };

  const toggle = (
    label: string,
    Icon: LucideIcon,
    pressed: boolean | undefined,
    run: () => void,
  ) => (
    <IconButton
      label={label}
      className="size-11 lg:size-9 aria-pressed:bg-accent aria-pressed:text-accent-foreground"
      aria-pressed={pressed ?? false}
      onClick={run}
    >
      <Icon aria-hidden="true" />
    </IconButton>
  );

  const formatMenu = (
    label: string,
    Icon: LucideIcon,
    selected: string,
    items: { label: string; icon: LucideIcon; run: () => void }[],
  ) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButton
          label={label}
          className="h-11 min-w-11 lg:h-9 lg:min-w-9 gap-0.5 px-1.5 aria-expanded:bg-accent [&>svg:last-child]:size-3"
        >
          <Icon aria-hidden="true" />
          <ChevronDown aria-hidden="true" />
        </IconButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        onCloseAutoFocus={(event) => {
          if (!returnFocusToEditor.current) return;
          returnFocusToEditor.current = false;
          event.preventDefault();
          editor.commands.focus();
        }}
      >
        <DropdownMenuRadioGroup value={selected}>
          {items.map(({ label: itemLabel, icon: ItemIcon, run }) => (
            <DropdownMenuRadioItem
              key={itemLabel}
              value={itemLabel}
              className="min-h-11 gap-2"
              onSelect={() => {
                returnFocusToEditor.current = true;
                run();
              }}
            >
              <ItemIcon className="size-4" aria-hidden="true" />
              {itemLabel}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const openInsert = (kind: InsertKind) => {
    setInsert(kind);
    setField(kind === "Link" ? (editor.getAttributes("link").href ?? "") : "");
    setError("");
  };

  const submitInsert = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const input = field.trim();
    if (!input) return;
    const data = new FormData(event.currentTarget);
    if (insert === "Link" || insert === "Image") {
      const normalized = normalizeEducationUrl(input);
      if (!normalized) return setError("Enter a valid URL.");
      const url = publicHttpsUrl(normalized);
      if (!url) return setError("Summary links and images require HTTPS.");
      if (insert === "Link") {
        if (editor.state.selection.empty && !editor.isActive("link")) {
          const label = String(data.get("label") ?? "").trim() || url;
          editor
            .chain()
            .focus()
            .insertContent({
              type: "text",
              text: label,
              marks: [{ type: "link", attrs: { href: url } }],
            })
            .run();
        } else {
          editor
            .chain()
            .focus()
            .extendMarkRange("link")
            .setLink({ href: url })
            .run();
        }
      } else {
        editor
          .chain()
          .focus()
          .setImage({ src: url, alt: String(data.get("label") ?? "").trim() })
          .run();
      }
    } else if (insert === "Inline math") {
      editor.chain().focus().insertInlineMath({ latex: input }).run();
    } else if (insert === "Block math") {
      editor.chain().focus().insertBlockMath({ latex: input }).run();
    }
    setInsert(null);
  };

  const isUrl = insert === "Link" || insert === "Image";
  return (
    <>
      <div
        role="group"
        aria-label="Formatting"
        className="flex shrink-0 flex-wrap items-center gap-y-1 border-b border-border bg-[color-mix(in_srgb,hsl(var(--muted))_40%,hsl(var(--card)))] px-2 py-1.5 max-lg:sticky max-lg:top-[var(--page-bar-height)] max-lg:z-10 max-sm:flex-nowrap max-sm:overflow-x-auto"
      >
        <div className="flex items-center border-r border-border pr-1">
          <IconButton
            label="Undo"
            className="size-11 lg:size-9"
            disabled={!active?.canUndo}
            onClick={() => editor.chain().focus().undo().run()}
          >
            <Undo2 aria-hidden="true" />
          </IconButton>
          <IconButton
            label="Redo"
            className="size-11 lg:size-9"
            disabled={!active?.canRedo}
            onClick={() => editor.chain().focus().redo().run()}
          >
            <Redo2 aria-hidden="true" />
          </IconButton>
        </div>
        <div className="flex items-center border-r border-border px-1">
          {formatMenu(
            "Text style",
            active?.heading2 ? Heading2 : active?.heading3 ? Heading3 : Heading,
            active?.heading2
              ? "Heading 2"
              : active?.heading3
                ? "Heading 3"
                : "Paragraph",
            [
              {
                label: "Paragraph",
                icon: Pilcrow,
                run: () => editor.commands.setParagraph(),
              },
              {
                label: "Heading 2",
                icon: Heading2,
                run: () => editor.commands.setHeading({ level: 2 }),
              },
              {
                label: "Heading 3",
                icon: Heading3,
                run: () => editor.commands.setHeading({ level: 3 }),
              },
            ],
          )}
          {formatMenu(
            "List style",
            active?.numbered ? ListOrdered : List,
            active?.numbered
              ? "Numbered list"
              : active?.bullets
                ? "Bullets"
                : "",
            [
              {
                label: "Bullets",
                icon: List,
                run: () => editor.commands.toggleBulletList(),
              },
              {
                label: "Numbered list",
                icon: ListOrdered,
                run: () => editor.commands.toggleOrderedList(),
              },
            ],
          )}
          {toggle("Quote", Quote, active?.quote, () =>
            editor.chain().focus().toggleBlockquote().run(),
          )}
          {toggle("Code block", SquareCode, active?.codeBlock, () =>
            editor.chain().focus().toggleCodeBlock().run(),
          )}
        </div>
        <div className="flex items-center border-r border-border px-1">
          {toggle("Bold", Bold, active?.bold, () =>
            editor.chain().focus().toggleBold().run(),
          )}
          {toggle("Italic", Italic, active?.italic, () =>
            editor.chain().focus().toggleItalic().run(),
          )}
          {toggle("Strike", Strikethrough, active?.strike, () =>
            editor.chain().focus().toggleStrike().run(),
          )}
          {toggle("Code", Code, active?.code, () =>
            editor.chain().focus().toggleCode().run(),
          )}
        </div>
        <div className="flex items-center border-r border-border px-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-11 lg:h-9 border border-border bg-card text-primary"
            onClick={() => importInput.current?.click()}
          >
            <FileUp aria-hidden="true" />
            Import .md
          </Button>
          <input
            ref={importInput}
            type="file"
            accept=".md,.markdown,.txt,text/markdown,text/plain"
            className="sr-only"
            tabIndex={-1}
            aria-label="Markdown file to import"
            onChange={(event) => void readImport(event.target.files?.[0])}
          />
        </div>
        <div className="flex items-center pl-1">
          {(Object.keys(insertIcons) as InsertKind[]).map((kind) => {
            const Icon = insertIcons[kind];
            return (
              <IconButton
                key={kind}
                label={kind}
                className="size-11 lg:size-9 aria-expanded:bg-accent aria-expanded:text-accent-foreground"
                aria-expanded={insert === kind}
                onClick={() => openInsert(kind)}
              >
                <Icon aria-hidden="true" />
              </IconButton>
            );
          })}
        </div>
        {active?.codeBlock && (
          <select
            aria-label="Code language"
            className="min-h-11 shrink-0 rounded-lg border border-input bg-card px-2 text-sm max-sm:order-first focus-visible:outline focus-visible:outline-ring"
            value={active.language ?? ""}
            onChange={(event) =>
              editor
                .chain()
                .focus()
                .updateAttributes("codeBlock", {
                  language: event.target.value || null,
                })
                .run()
            }
          >
            <option value="">Plain text</option>
            <option value="cpp">C++</option>
            <option value="javascript">JavaScript</option>
            <option value="python">Python</option>
            <option value="sql">SQL</option>
            {active.language &&
              !["cpp", "javascript", "python", "sql"].includes(
                active.language,
              ) && <option value={active.language}>{active.language}</option>}
          </select>
        )}
      </div>
      {active?.image && (
        <label className="flex items-center gap-3 border-b border-border px-4 py-2 text-sm">
          Image width
          <input
            type="range"
            aria-label="Image width"
            className="min-w-0 max-w-64 flex-1 cursor-ew-resize accent-primary focus-visible:outline-ring"
            min={10}
            max={100}
            value={active.width}
            onChange={(event) => editor.commands.updateAttributes("image", {
              width: `${event.target.value}%`,
              title: `width=${event.target.value}%`,
            })}
          />
          <span className="tabular-nums">{active.width}%</span>
        </label>
      )}
      <div className="min-h-0 flex-1 overflow-auto">
        {importError && (
          <p role="alert" className="border-b border-border px-4 py-3 text-sm text-destructive">
            {importError}
          </p>
        )}
        <DialogPresence>
          {pendingImport && (
            <AlertDialog open onOpenChange={(open) => !open && setPendingImport(null)}>
              <AlertDialogContent className="max-h-[90dvh] overflow-y-auto">
                <AlertDialogHeader>
                  <AlertDialogTitle>Replace content</AlertDialogTitle>
                  <AlertDialogDescription className="break-all">
                    Replace the current content with{" "}
                    <span className="font-semibold">{pendingImport.name}</span>?
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={() => applyImport(pendingImport.markdown)}>
                    Replace
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </DialogPresence>
        {insert && (
          <form
            onSubmit={submitInsert}
            className="space-y-3 border-b border-border p-4"
          >
            {insert === "Image" && (
              <p className="rounded-lg bg-muted px-3 py-2 text-sm leading-5 text-muted-foreground">
                Use a permanent HTTPS image link. <strong className="text-foreground">Discord image links expire.</strong>
                {" "}Select the image to drag a corner or adjust its width with the slider.
              </p>
            )}
            <Label htmlFor="responsi-insert-option">
              {isUrl ? `${insert} URL` : `${insert} (LaTeX)`}
            </Label>
            <Input
              ref={insertInput}
              id="responsi-insert-option"
              value={field}
              inputMode={isUrl ? "url" : undefined}
              placeholder={isUrl ? "https://example.com" : undefined}
              onBlur={() => {
                if (!isUrl) return;
                const normalized = normalizeEducationUrl(field);
                if (normalized !== null) setField(normalized);
              }}
              onChange={(event) => {
                setField(event.target.value);
                setError("");
              }}
              required
              maxLength={2048}
            />
            {(insert === "Image" ||
              (insert === "Link" &&
                editor.state.selection.empty &&
                !active?.link)) && (
              <>
                <Label htmlFor="responsi-insert-label">
                  {insert === "Image" ? "Alt text" : "Link text (optional)"}
                </Label>
                <Input
                  id="responsi-insert-label"
                  name="label"
                  required={insert === "Image"}
                />
              </>
            )}
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <Button type="submit" size="sm" className="min-h-11">
                Apply {insert.toLowerCase()}
              </Button>
              {insert === "Link" && active?.link && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-11"
                  onClick={() => {
                    editor
                      .chain()
                      .focus()
                      .extendMarkRange("link")
                      .unsetLink()
                      .run();
                    setInsert(null);
                  }}
                >
                  Remove link
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => {
                  setInsert(null);
                  editor.commands.focus();
                }}
              >
                Cancel
              </Button>
            </div>
          </form>
        )}
        <EditorContent editor={editor} />
      </div>
    </>
  );
}
