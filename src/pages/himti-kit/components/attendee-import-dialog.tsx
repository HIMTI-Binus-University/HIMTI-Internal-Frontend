import { useState, useMemo } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  FileSpreadsheet,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  UserPlus,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { CreateHimtiKitAttendeeInput, HimtiKitAttendee } from "@/types/himti-kit";
import { decodeCsv } from "@/utils/csv-text";
import { importLimitError, isValidNim, parseAttendeeRows } from "../csv-import";
import { kitError } from "../kit-error";
import { FormError, KitDialogDescription, KitDialogFooter } from "./kit-feedback";

interface AttendeeImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (attendees: CreateHimtiKitAttendeeInput[]) => Promise<void>;
  isLoading?: boolean;
  existingAttendees?: HimtiKitAttendee[];
}

type Mode = "manual" | "csv";

export function AttendeeImportDialog({
  open,
  onOpenChange,
  onSubmit,
  isLoading,
  existingAttendees = [],
}: AttendeeImportDialogProps) {
  const [mode, setMode] = useState<Mode>("manual");

  // Manual Form State
  const [name, setName] = useState("");
  const [nim, setNim] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [nimError, setNimError] = useState<string | null>(null);

  // CSV Import State
  const [csvText, setCsvText] = useState("");
  const [parsedRows, setParsedRows] = useState<CreateHimtiKitAttendeeInput[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const resetState = () => {
    setName("");
    setNim("");
    setNameError(null);
    setNimError(null);
    setCsvText("");
    setParsedRows([]);
    setParseError(null);
    setFileName(null);
    setSubmitError(null);
  };

  const parseCsvContent = (content: string) => {
    setParseError(null);
    const rows = parseAttendeeRows(content);
    if (content.trim() && rows.length === 0) {
      setParseError("Could not find any students. Expected columns: Name, NIM.");
    }
    setParsedRows(rows);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // Lets the same file be chosen again after fixing it.
    if (!file) return;

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = decodeCsv(event.target?.result as ArrayBuffer);
      setCsvText(text);
      parseCsvContent(text);
    };
    reader.onerror = () => setParseError(`Could not read ${file.name}. Try choosing it again.`);
    reader.readAsArrayBuffer(file);
  };

  const handleCsvTextChange = (text: string) => {
    setCsvText(text);
    parseCsvContent(text);
  };

  // Row Modification Handlers
  const handleRowChange = (index: number, field: "name" | "nim", value: string) => {
    setParsedRows((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const handleDeleteRow = (index: number) => {
    setParsedRows((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAddRow = () => {
    setParsedRows((prev) => [...prev, { name: "", nim: "" }]);
  };

  const handleClearParsed = () => {
    setParsedRows([]);
    setCsvText("");
    setFileName(null);
    setParseError(null);
  };

  // Validation & Upsert metrics
  const duplicateNims = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of parsedRows) {
      const trimmed = r.nim.trim();
      if (!trimmed) continue;
      counts.set(trimmed, (counts.get(trimmed) || 0) + 1);
    }
    const dupes = new Set<string>();
    for (const [nim, count] of counts.entries()) {
      if (count > 1) dupes.add(nim);
    }
    return dupes;
  }, [parsedRows]);

  const validRowsCount = useMemo(() => {
    return parsedRows.filter((r) => r.name.trim().length > 0 && isValidNim(r.nim)).length;
  }, [parsedRows]);

  const normalizedManualNim = nim.trim().replace(/\s+/g, "");
  const existingMatch = useMemo(() => {
    if (!normalizedManualNim || !existingAttendees) return null;
    return (
      existingAttendees.find(
        (a) => a.nim.trim().replace(/\s+/g, "") === normalizedManualNim
      ) || null
    );
  }, [normalizedManualNim, existingAttendees]);

  const existingNimMap = useMemo(() => {
    const map = new Map<string, HimtiKitAttendee>();
    if (!existingAttendees) return map;
    for (const a of existingAttendees) {
      map.set(a.nim.trim().replace(/\s+/g, ""), a);
    }
    return map;
  }, [existingAttendees]);

  const { newCount, updateCount } = useMemo(() => {
    let n = 0;
    let u = 0;
    for (const r of parsedRows) {
      const trimmedNim = r.nim.trim().replace(/\s+/g, "");
      const trimmedName = r.name.trim();
      if (!trimmedName || !isValidNim(trimmedNim)) continue;
      if (existingNimMap.has(trimmedNim)) {
        u++;
      } else {
        n++;
      }
    }
    return { newCount: n, updateCount: u };
  }, [parsedRows, existingNimMap]);

  const skippedCount = parsedRows.length - validRowsCount;
  const limitError = mode === "csv" ? importLimitError(validRowsCount) : null;

  const changeMode = (next: Mode) => {
    setMode(next);
    setSubmitError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    try {
      if (mode === "manual") {
        const missingName = name.trim() ? null : "Enter the student's full name.";
        const wrongNim = isValidNim(nim) ? null : nim.trim() ? "NIM must contain digits only." : "Enter the student's NIM.";
        setNameError(missingName);
        setNimError(wrongNim);
        if (missingName || wrongNim) {
          document.getElementById(missingName ? "attendee-name" : "attendee-nim")?.focus();
          return;
        }
        const single = [{ name: name.trim(), nim: nim.trim().replace(/\s+/g, "") }];
        await onSubmit(single);
        resetState();
        onOpenChange(false);
      } else {
        const cleaned = parsedRows
          .map((r) => ({
            name: r.name.trim(),
            nim: r.nim.trim().replace(/\s+/g, ""),
          }))
          .filter((r) => r.name.length > 0 && isValidNim(r.nim));

        if (cleaned.length === 0 || limitError) return;

        await onSubmit(cleaned);
        resetState();
        onOpenChange(false);
      }
    } catch (err) {
      setSubmitError(kitError(err).message);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        if (isLoading) return;
        if (!isOpen) resetState();
        onOpenChange(isOpen);
      }}
    >
      <DialogContent
        className={`flex max-h-[calc(100dvh-2rem)] flex-col overflow-hidden transition-all duration-200 ${
          mode === "csv" && parsedRows.length > 0 ? "sm:max-w-[680px]" : "sm:max-w-[560px]"
        }`}
      >
        <form noValidate onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col gap-3">
          <DialogHeader>
            <DialogTitle>Add Eligible TECHNO Attendees</DialogTitle>
            <KitDialogDescription>
              Authorize students by adding their student identifier (NIM) for HIMTI-KIT authentication access.
            </KitDialogDescription>
          </DialogHeader>

          <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 py-1">
          {/* Revamped Mode Selector - Interactive Cards */}
          <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
            {/* Manual Entry Option */}
            <button
              type="button"
              aria-pressed={mode === "manual"}
              onClick={() => changeMode("manual")}
              className={`group relative flex items-center gap-2 rounded-xl border p-2 sm:items-start sm:gap-3 sm:p-3 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                mode === "manual"
                  ? "border-primary bg-primary/[0.04] ring-1 ring-primary shadow-sm"
                  : "border-border bg-card hover:border-border/80 hover:bg-muted/30"
              }`}
            >
              <div
                className={`grid h-7 w-7 shrink-0 place-items-center sm:h-8 sm:w-8 rounded-lg transition-colors ${
                  mode === "manual"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "bg-muted text-muted-foreground group-hover:text-foreground"
                }`}
              >
                <UserPlus className="h-4 w-4" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-semibold text-foreground">
                    Manual Entry
                  </span>
                  <div
                    className={`h-3.5 w-3.5 shrink-0 rounded-full border grid place-items-center transition-all ${
                      mode === "manual"
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-muted-foreground/30 bg-transparent"
                    }`}
                  >
                    {mode === "manual" && <Check className="h-2 w-2 stroke-[3]" />}
                  </div>
                </div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground max-sm:hidden">
                  Add an individual student with name &amp; NIM.
                </p>
              </div>
            </button>

            {/* CSV / Bulk Import Option */}
            <button
              type="button"
              aria-pressed={mode === "csv"}
              onClick={() => changeMode("csv")}
              className={`group relative flex items-center gap-2 rounded-xl border p-2 sm:items-start sm:gap-3 sm:p-3 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                mode === "csv"
                  ? "border-primary bg-primary/[0.04] ring-1 ring-primary shadow-sm"
                  : "border-border bg-card hover:border-border/80 hover:bg-muted/30"
              }`}
            >
              <div
                className={`grid h-7 w-7 shrink-0 place-items-center sm:h-8 sm:w-8 rounded-lg transition-colors ${
                  mode === "csv"
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "bg-muted text-muted-foreground group-hover:text-foreground"
                }`}
              >
                <FileSpreadsheet className="h-4 w-4" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-foreground">
                      CSV / Bulk Import
                    </span>
                    <Badge
                      variant="outline"
                      className="h-4 px-1 text-[9px] font-bold tracking-wider uppercase max-sm:hidden border-primary/30 text-primary bg-primary/10"
                    >
                      Batch
                    </Badge>
                  </div>
                  <div
                    className={`h-3.5 w-3.5 shrink-0 rounded-full border grid place-items-center transition-all ${
                      mode === "csv"
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-muted-foreground/30 bg-transparent"
                    }`}
                  >
                    {mode === "csv" && <Check className="h-2 w-2 stroke-[3]" />}
                  </div>
                </div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground max-sm:hidden">
                  Upload CSV or paste rows to review &amp; edit.
                </p>
              </div>
            </button>
          </div>

          <div className="pt-4">
            {mode === "manual" ? (
              /* ================= MANUAL ENTRY FORM ================= */
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="attendee-name">
                    Student Full Name <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="attendee-name"
                    placeholder="e.g. Alya Putri"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      setNameError(null);
                    }}
                    required
                    aria-invalid={!!nameError}
                    aria-describedby={nameError ? "attendee-name-error" : undefined}
                    className={nameError ? "border-destructive focus-visible:ring-destructive/20" : ""}
                  />
                  {nameError && (
                    <p id="attendee-name-error" role="alert" className="flex items-center gap-1.5 text-xs text-destructive">
                      <AlertCircle aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                      <span>{nameError}</span>
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="attendee-nim">
                    NIM (Student Identifier) <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="attendee-nim"
                    placeholder="e.g. 2602111111"
                    value={nim}
                    inputMode="numeric"
                    onChange={(e) => {
                      setNim(e.target.value);
                      setNimError(null);
                    }}
                    required
                    aria-invalid={!!nimError}
                    aria-describedby={nimError ? "attendee-nim-error" : undefined}
                    className={nimError ? "border-destructive focus-visible:ring-destructive/20" : ""}
                  />
                  {nimError ? (
                    <p id="attendee-nim-error" role="alert" className="flex items-center gap-1.5 text-xs text-destructive">
                      <AlertCircle aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                      <span>{nimError}</span>
                    </p>
                  ) : (
                    <p className="text-[11px] text-muted-foreground">
                      This NIM will be validated when the student signs into the public HIMTI-KIT portal.
                    </p>
                  )}
                </div>

                {existingMatch && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200 animate-in fade-in duration-150">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
                    <div className="space-y-1">
                      <p className="font-semibold text-amber-900 dark:text-amber-200">
                        Existing NIM Detected &mdash; Will Update Name
                      </p>
                      <p className="text-[11px] leading-relaxed opacity-90">
                        NIM <span className="font-mono font-bold">{existingMatch.nim}</span> is currently registered to{" "}
                        <span className="font-semibold">&quot;{existingMatch.name}&quot;</span>. Submitting this form will update their name to{" "}
                        <span className="font-semibold">&quot;{name.trim() || "(enter new name above)"}&quot;</span> instead of creating a duplicate.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* ================= CSV BULK IMPORT & MODIFICATION ================= */
              <div className="space-y-4">
                {parsedRows.length === 0 ? (
                  <>
                    {/* File Upload / Drag zone */}
                    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 p-4 text-center transition-colors hover:border-primary/50">
                      <Upload className="h-6 w-6 text-muted-foreground" />
                      <p className="mt-1.5 text-xs font-semibold text-foreground">
                        {fileName ? fileName : "Upload CSV file from Google Sheets"}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Supports columns: <code>Name, NIM</code> or <code>NIM, Name</code>
                      </p>
                      <label className="mt-2.5 inline-flex cursor-pointer items-center gap-1 rounded-md bg-secondary px-3 py-1.5 text-xs font-medium text-secondary-foreground focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 hover:bg-secondary/80">
                        <span>Browse File</span>
                        <input
                          type="file"
                          accept=".csv,text/csv,text/plain"
                          onChange={handleFileUpload}
                          className="sr-only"
                        />
                      </label>
                    </div>

                    {/* Paste Area Alternative */}
                    <div className="space-y-1.5">
                      <Label htmlFor="csv-raw" className="text-xs">
                        Or Paste CSV Data Directly:
                      </Label>
                      <textarea
                        id="csv-raw"
                        rows={4}
                        className="w-full font-mono rounded-md border border-input bg-transparent px-3 py-2 text-xs shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                        placeholder="Name, NIM&#10;Alya Putri, 2602111111&#10;Bima Pratama, 2602111112"
                        value={csvText}
                        onChange={(e) => handleCsvTextChange(e.target.value)}
                      />
                    </div>
                  </>
                ) : (
                  /* ================= EDITABLE IMPORTED ROWS TABLE ================= */
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                          <CheckCircle2 className="h-3.5 w-3.5 text-semantic-success" />
                          Review & Modify Attendees
                        </span>
                        <Badge variant="secondary" className="text-[11px]">
                          {validRowsCount} of {parsedRows.length} valid
                        </Badge>
                        {newCount > 0 && (
                          <Badge
                            variant="outline"
                            className="border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 text-[10px]"
                          >
                            {newCount} New
                          </Badge>
                        )}
                        {updateCount > 0 && (
                          <Badge
                            variant="outline"
                            className="border-amber-500/30 text-amber-600 dark:text-amber-400 bg-amber-500/10 text-[10px]"
                          >
                            {updateCount} Updates
                          </Badge>
                        )}
                        {duplicateNims.size > 0 && (
                          <Badge variant="outline" className="border-destructive/30 text-destructive bg-destructive/10 text-[10px] gap-1">
                            <AlertTriangle className="h-3 w-3" />
                            <span>{duplicateNims.size} duplicate in CSV</span>
                          </Badge>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={handleClearParsed}
                          className="h-7 px-2 text-[11px] text-muted-foreground hover:text-destructive gap-1"
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span>Re-import</span>
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={handleAddRow}
                          className="h-7 px-2 text-[11px] gap-1"
                        >
                          <Plus className="h-3 w-3" />
                          <span>Add Row</span>
                        </Button>
                      </div>
                    </div>

                    <p className="text-[11px] text-muted-foreground">
                      You can edit names, NIMs, remove incorrect rows, or add new students before submitting to the database.
                    </p>

                    {/* Editable Table */}
                    <div className="rounded-lg border border-border bg-card p-1.5 text-xs max-sm:p-0">
                      <table className="w-full text-left max-sm:block">
                        <thead className="max-sm:hidden">
                          <tr className="border-b border-border text-[11px] text-muted-foreground">
                            <th className="w-8 pb-1.5 pl-2">#</th>
                            <th className="w-16 pb-1.5 px-1 text-center">Status</th>
                            <th className="w-36 pb-1.5 px-2">NIM</th>
                            <th className="pb-1.5 px-2">Student Full Name</th>
                            <th className="w-10 pb-1.5 text-right pr-2">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60 max-sm:block">
                          {parsedRows.map((row, idx) => {
                            const trimmedNim = row.nim.trim().replace(/\s+/g, "");
                            const isDuplicate = duplicateNims.has(row.nim.trim());
                            const isNimInvalid = !isValidNim(row.nim);
                            const isNameEmpty = !row.name.trim();
                            const existingForThisRow = trimmedNim ? existingNimMap.get(trimmedNim) : null;
                            const isUpdate = Boolean(existingForThisRow);

                            return (
                              <tr key={idx} className="group transition-colors hover:bg-muted/30 max-sm:grid max-sm:grid-cols-[auto_1fr_auto] max-sm:items-center max-sm:p-1.5">
                                <td className="py-1.5 pl-2 text-[11px] text-muted-foreground font-mono">
                                  {idx + 1}
                                </td>
                                <td className="py-1.5 px-1 text-center max-sm:text-left">
                                  {isNimInvalid || isNameEmpty ? (
                                    <Badge
                                      variant="outline"
                                      className="border-destructive/40 text-destructive bg-destructive/10 text-[9px] px-1.5 py-0 h-4 font-medium whitespace-nowrap"
                                      title={isNimInvalid ? "NIM must contain digits only" : "Name is required"}
                                    >
                                      Skip
                                    </Badge>
                                  ) : isUpdate ? (
                                    <Badge
                                      variant="outline"
                                      className="border-amber-500/40 text-amber-600 dark:text-amber-400 bg-amber-500/10 text-[9px] px-1.5 py-0 h-4 font-medium whitespace-nowrap"
                                      title={`Will update existing student "${existingForThisRow?.name}"`}
                                    >
                                      Update
                                    </Badge>
                                  ) : (
                                    <Badge
                                      variant="outline"
                                      className="border-emerald-500/40 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 text-[9px] px-1.5 py-0 h-4 font-medium whitespace-nowrap"
                                    >
                                      New
                                    </Badge>
                                  )}
                                </td>
                                <td className="py-1 px-2 max-sm:col-span-3 sm:py-1.5">
                                  <Input
                                    value={row.nim}
                                    onChange={(e) => handleRowChange(idx, "nim", e.target.value)}
                                    placeholder="NIM"
                                    aria-label={`Row ${idx + 1} NIM`}
                                    aria-invalid={isNimInvalid || isDuplicate}
                                    title={isNimInvalid ? "NIM must contain digits only" : undefined}
                                    className={`h-9 text-xs sm:h-7 font-mono font-medium ${
                                      isDuplicate
                                        ? "border-destructive/60 bg-destructive/5 text-destructive focus-visible:ring-destructive"
                                        : isNimInvalid
                                        ? "border-destructive bg-destructive/5 text-destructive"
                                        : ""
                                    }`}
                                  />
                                </td>
                                <td className="py-1 px-2 max-sm:col-span-3 sm:py-1.5">
                                  <Input
                                    value={row.name}
                                    onChange={(e) => handleRowChange(idx, "name", e.target.value)}
                                    aria-label={`Row ${idx + 1} student full name`}
                                    aria-invalid={isNameEmpty}
                                    placeholder={
                                      existingForThisRow
                                        ? `Update (was: ${existingForThisRow.name})`
                                        : "Student Name"
                                    }
                                    className={`h-9 text-xs sm:h-7 ${
                                      isNameEmpty
                                        ? "border-destructive bg-destructive/5 text-destructive"
                                        : ""
                                    }`}
                                  />
                                </td>
                                <td className="py-1.5 text-right pr-2 max-sm:col-start-3 max-sm:row-start-1">
                                  <IconButton size="sm" tone="danger" label={`Delete row ${idx + 1}`} onClick={() => handleDeleteRow(idx)}>
                                    <Trash2 />
                                  </IconButton>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={handleAddRow}
                        className="h-7 px-2 text-xs text-primary hover:text-primary/80 gap-1"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add another student</span>
                      </Button>

                      <span className="text-[11px] text-muted-foreground">
                        {validRowsCount} ready to import
                      </span>
                    </div>
                  </div>
                )}

                {/* Parse Error Notification */}
                <FormError message={parseError} />
              </div>
            )}
          </div>

          </div>

          <KitDialogFooter
            error={submitError ?? limitError}
            note={
              mode === "csv" && skippedCount > 0
                ? `${skippedCount} ${skippedCount === 1 ? "row" : "rows"} will be skipped`
                : null
            }
            submitLabel={
              mode === "manual"
                ? existingMatch
                  ? "Update Attendee Name"
                  : "Add Attendee"
                : `Import ${validRowsCount} ${validRowsCount === 1 ? "Attendee" : "Attendees"}`
            }
            isLoading={isLoading}
            disabled={mode === "csv" && (validRowsCount === 0 || !!limitError)}
            onCancel={() => {
              resetState();
              onOpenChange(false);
            }}
          />
        </form>
      </DialogContent>
    </Dialog>
  );
}
