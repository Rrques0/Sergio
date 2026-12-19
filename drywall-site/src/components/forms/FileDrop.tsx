"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { Camera, FileText, X, UploadCloud } from "lucide-react";

export type FileRules = { maxFiles: number; maxMb: number; accept: string[] };

/** Controlled multi-file picker with drag-and-drop, previews, and client-side checks (server re-validates). */
export function FileDrop({
  label,
  files,
  onChange,
  rules,
  error,
  kind,
}: {
  label: string;
  files: File[];
  onChange: (files: File[]) => void;
  rules: FileRules;
  error?: string;
  kind: "photo" | "plan";
}) {
  const id = useId();
  const [localError, setLocalError] = useState<string>();
  const [dragOver, setDragOver] = useState(false);
  const previews = useMemo(() => files.map((f) => (f.type.startsWith("image/") ? URL.createObjectURL(f) : null)), [files]);
  useEffect(() => () => previews.forEach((p) => p && URL.revokeObjectURL(p)), [previews]);

  function add(list: FileList | null) {
    if (!list) return;
    setLocalError(undefined);
    const next = [...files];
    for (const f of Array.from(list)) {
      if (!rules.accept.includes(f.type)) {
        setLocalError(`"${f.name}" isn't supported. Use ${kind === "photo" ? "JPG, PNG, or WebP photos" : "PDF plans or JPG/PNG/WebP images"}.`);
        continue;
      }
      if (f.size > rules.maxMb * 1024 * 1024 && kind === "plan") {
        setLocalError(`"${f.name}" is over ${rules.maxMb} MB.`);
        continue;
      }
      if (next.length >= rules.maxFiles) {
        setLocalError(`Up to ${rules.maxFiles} files.`);
        break;
      }
      next.push(f);
    }
    onChange(next);
  }

  const shown = error ?? localError;
  const Icon = kind === "photo" ? Camera : UploadCloud;

  return (
    <div>
      <p className="field-label" id={`${id}-label`}>
        {label} <span className="font-normal text-carbon-400">(optional)</span>
      </p>
      <label
        htmlFor={id}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          add(e.dataTransfer.files);
        }}
        className={`flex min-h-32 cursor-pointer ${kind === "photo" ? "md:min-h-60" : ""} flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-6 text-center transition ${
          dragOver ? "border-safety bg-safety/10" : "border-white/15 bg-carbon-900 hover:border-safety/60"
        }`}
      >
        <Icon className="h-8 w-8 text-safety" aria-hidden="true" />
        <span className="font-display font-bold text-plaster">{kind === "photo" ? "Drop photos here — or tap to add" : "Upload plans (PDF)"}</span>
        <span className="text-sm text-carbon-300">
          {kind === "photo" ? `Up to ${rules.maxFiles} photos · close-up + whole wall helps` : `Up to ${rules.maxFiles} files · ${rules.maxMb} MB each`}
        </span>
        <input
          id={id}
          type="file"
          multiple
          accept={rules.accept.join(",")}
          className="sr-only"
          aria-labelledby={`${id}-label`}
          aria-invalid={shown ? true : undefined}
          onChange={(e) => {
            add(e.target.files);
            e.target.value = "";
          }}
        />
      </label>
      {shown && (
        <p className="field-error" role="alert">
          {shown}
        </p>
      )}
      {files.length > 0 && (
        <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`} className="relative overflow-hidden rounded-xl border border-white/10 bg-carbon-800">
              {previews[i] ? (
                // eslint-disable-next-line @next/next/no-img-element -- local object URL preview
                <img src={previews[i]!} alt={`Selected file ${f.name}`} className="aspect-square w-full object-cover" />
              ) : (
                <div className="flex aspect-square flex-col items-center justify-center gap-1 p-2">
                  <FileText className="h-7 w-7 text-safety" aria-hidden="true" />
                  <span className="line-clamp-2 text-center text-xs break-all text-carbon-200">{f.name}</span>
                </div>
              )}
              <button
                type="button"
                onClick={() => onChange(files.filter((_, j) => j !== i))}
                className="absolute top-1 right-1 flex h-8 w-8 items-center justify-center rounded-full bg-carbon-900/90 text-plaster"
                aria-label={`Remove ${f.name}`}
              >
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
