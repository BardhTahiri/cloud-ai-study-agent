import { useEffect, useState } from "react";
import {
  listMaterials,
  addMaterial,
  removeMaterial,
  type Material,
  type Evidence,
  pageUrl,
} from "../../../api/client";

export function CourseMaterials({
  course,
  selected,
  change,
  pending,
}: {
  course: string;
  selected: string[];
  change: (ids: string[]) => void;
  pending: (active: boolean) => void;
}) {
  const [files, setFiles] = useState<Material[]>([]);
  const [messages, setMessages] = useState<string[]>([]);
  const [busy, setBusy] = useState(true);
  const [revision, reload] = useState(0);
  useEffect(() => {
    let active = true;
    setBusy(true);
    listMaterials(course)
      .then((data) => {
        if (active) setFiles(data);
      })
      .catch(() => {
        if (active) setMessages(["Unable to load course files."]);
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, [course, revision]);
  async function upload(batch: File[]) {
    if (!batch.length) return;
    if (batch.length > 10) {
      setMessages(["Choose up to ten files at a time."]);
      return;
    }
    setBusy(true);
    pending(true);
    setMessages(batch.map((file) => file.name + " - waiting"));
    const picked = [...selected];
    for (const [index, file] of batch.entries()) {
      const report = (status: string) =>
        setMessages((previous) =>
          previous.map((s, i) =>
            i === index ? file.name + " - " + status : s,
          ),
        );
      report("uploading");
      try {
        if (file.size > 25000000) throw new Error("File exceeds 25 MB.");
        const saved = await addMaterial(course, file);
        setFiles((previous) => [saved, ...previous]);
        if (picked.length < 10) picked.push(saved.id);
        report("saved");
      } catch (e) {
        report(e instanceof Error ? e.message : "Upload failed");
      }
    }
    change(picked);
    setBusy(false);
    pending(false);
  }
  async function remove(item: Material) {
    if (
      !confirm(
        "Remove " +
          item.name +
          "? Existing packages keep extracted text and lose links to this PDF.",
      )
    )
      return;
    setBusy(true);
    pending(true);
    try {
      await removeMaterial(item.id);
      setFiles(files.filter((f) => f.id !== item.id));
      change(selected.filter((id) => id !== item.id));
    } catch {
      setMessages(["Removal failed. Reload the list to verify."]);
    } finally {
      setBusy(false);
      pending(false);
    }
  }
  return (
    <fieldset className="course-materials" disabled={busy}>
      <legend>Course PDFs</legend>
      <label>
        Add lectures
        <input
          type="file"
          multiple
          accept=".pdf"
          onChange={(e) => {
            void upload(Array.from(e.target.files ?? []));
            e.target.value = "";
          }}
        />
      </label>
      <div role="status">
        {messages.map((message, i) => (
          <div key={i}>{message}</div>
        ))}
        {busy && !messages.length && "Loading lectures..."}
      </div>
      {!!messages.length && (
        <button
          type="button"
          onClick={() => {
            setMessages([]);
            reload(revision + 1);
          }}
        >
          Refresh files
        </button>
      )}
      {!files.length && !busy && (
        <p>
          No saved PDFs yet. You can also use a single file or paste notes
          below.
        </p>
      )}
      {files.map((file) => (
        <div key={file.id} className="course-file">
          <label>
            <input
              type="checkbox"
              checked={selected.includes(file.id)}
              disabled={selected.length >= 10 && !selected.includes(file.id)}
              onChange={(e) =>
                change(
                  e.target.checked
                    ? [...selected, file.id]
                    : selected.filter((id) => id !== file.id),
                )
              }
            />
            {file.name} (v{file.version}, {file.page_count} pages)
            {!!file.unreadable_pages.length && (
              <small>
                No readable text on pages {file.unreadable_pages.join(", ")}.
                OCR required.
              </small>
            )}
          </label>
          <button
            type="button"
            onClick={() => void remove(file)}
            aria-label={"Remove " + file.name + " version " + file.version}
          >
            Remove
          </button>
        </div>
      ))}
      {!!selected.length && (
        <p>
          {selected.length} PDFs selected. Clear the selection to use another
          source. For figure extraction, use the single-file uploader.
        </p>
      )}
    </fieldset>
  );
}

export function Citation({
  evidence,
}: {
  evidence: Evidence | null | undefined;
}) {
  if (evidence === undefined) return null;
  return evidence ? (
    <a
      className="source-ref"
      href={pageUrl(evidence)}
      target="_blank"
      rel="noreferrer"
    >
      {evidence.name} v{evidence.version}, page {evidence.page}
    </a>
  ) : (
    <small className="source-ref">No verified source match.</small>
  );
}
