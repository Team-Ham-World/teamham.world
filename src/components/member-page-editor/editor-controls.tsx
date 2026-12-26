"use client";

import { WarningIcon } from "@/components/icons";

/**
 * Shared editor chrome primitives.
 *
 * The workbench is quieter than the page it holds: hairlines on plain paper,
 * and the site's own ink button only where there is one main thing to do.
 * Selection, focus and errors each carry something besides colour.
 */
export const EDITOR_CONTROL =
  "inline-flex min-h-11 min-w-11 items-center justify-center gap-2 border border-ink/45 bg-surface px-3 py-2 text-sm font-bold text-ink transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-interactive-blue not-disabled:hover:border-ink not-disabled:hover:bg-ink not-disabled:hover:text-paper disabled:cursor-not-allowed disabled:border-dashed disabled:bg-transparent disabled:text-muted";

/** Icon-only {@link EDITOR_CONTROL}; needs a label of its own. */
export const EDITOR_ICON_CONTROL = `${EDITOR_CONTROL} size-11 shrink-0 px-0 py-0`;

/** The one main thing to do in a panel. */
export const EDITOR_PRIMARY_CONTROL = "btn btn-solid text-sm";

/** 16px text: anything smaller makes a phone zoom in on the field. */
export const EDITOR_INPUT =
  "mt-2 min-h-11 w-full min-w-0 max-w-full border border-ink/55 bg-surface px-3 py-2 text-base text-ink transition-colors hover:border-ink focus-visible:border-ink focus-visible:outline-3 focus-visible:outline-offset-0 focus-visible:outline-interactive-blue disabled:cursor-not-allowed disabled:border-dashed disabled:bg-transparent disabled:text-muted aria-invalid:border-2 aria-invalid:border-decorative-red";

export const EDITOR_LABEL = "block text-sm font-bold text-ink";

export const EDITOR_HINT = "mt-2 text-sm leading-relaxed text-muted";

export function FieldError({ id, message }: { id?: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-2 flex items-start gap-2 text-sm font-bold text-ink">
      <WarningIcon className="mt-px size-5 text-decorative-red" />
      <span>{message}</span>
    </p>
  );
}

export function InspectorSection({
  title,
  description,
  children,
}: {
  title?: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-t border-ink/25 pt-6 first:border-t-0 first:pt-0">
      {title ? <h4 className="text-base font-bold text-ink">{title}</h4> : null}
      {description ? <p className={EDITOR_HINT}>{description}</p> : null}
      <div className={title || description ? "mt-4 space-y-5" : "space-y-5"}>
        {children}
      </div>
    </section>
  );
}

interface FieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  maxLength?: number;
  hint?: string;
  error?: string;
  optional?: boolean;
  placeholder?: string;
}

/** Label, hint and error around one input, tied together for a screen reader. */
function Field({
  id,
  label,
  hint,
  error,
  optional = false,
  children,
}: Pick<FieldProps, "id" | "label" | "hint" | "error" | "optional"> & {
  children: (described: {
    "aria-describedby"?: string;
    "aria-invalid"?: true;
  }) => React.ReactNode;
}) {
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(" ");

  return (
    <div>
      <label htmlFor={id} className={EDITOR_LABEL}>
        {label}
        {optional ? (
          <span className="font-normal text-muted"> (optional)</span>
        ) : null}
      </label>
      {children({
        "aria-describedby": describedBy || undefined,
        "aria-invalid": error ? true : undefined,
      })}
      {hint ? (
        <p id={`${id}-hint`} className={EDITOR_HINT}>
          {hint}
        </p>
      ) : null}
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}

export function TextField({
  type = "text",
  inputMode,
  value,
  onChange,
  maxLength,
  placeholder,
  ...field
}: FieldProps & { type?: "text" | "url"; inputMode?: "url" | "text" }) {
  return (
    <Field {...field}>
      {(described) => (
        <input
          {...described}
          id={field.id}
          type={type}
          inputMode={inputMode}
          value={value}
          maxLength={maxLength}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          className={EDITOR_INPUT}
        />
      )}
    </Field>
  );
}

export function TextAreaField({
  rows = 4,
  value,
  onChange,
  maxLength,
  placeholder,
  ...field
}: FieldProps & { rows?: number }) {
  return (
    <Field {...field}>
      {(described) => (
        <textarea
          {...described}
          id={field.id}
          rows={rows}
          value={value}
          maxLength={maxLength}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          className={EDITOR_INPUT}
        />
      )}
    </Field>
  );
}

export function SelectField({
  options,
  value,
  onChange,
  ...field
}: Omit<FieldProps, "maxLength" | "placeholder"> & {
  options: ReadonlyArray<{ value: string; label: string }>;
}) {
  return (
    <Field {...field}>
      {(described) => (
        <select
          {...described}
          id={field.id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={EDITOR_INPUT}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}

export function CheckboxField({
  id,
  label,
  checked,
  onChange,
  hint,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  hint?: string;
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-bold text-ink"
      >
        <input
          id={id}
          type="checkbox"
          checked={checked}
          aria-describedby={hint ? `${id}-hint` : undefined}
          onChange={(event) => onChange(event.target.checked)}
          className="size-5 shrink-0 accent-ink"
        />
        {label}
      </label>
      {hint ? (
        <p id={`${id}-hint`} className="text-sm leading-relaxed text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
