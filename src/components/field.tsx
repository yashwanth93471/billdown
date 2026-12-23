import type { ReactNode } from "react";

type FieldShellProps = {
  id: string;
  label: string;
  helper?: ReactNode;
  error?: string;
  children: (describedBy: string | undefined) => ReactNode;
};

/** Label, helper text and inline error wired to the control with aria-describedby. */
export function FieldShell({ id, label, helper, error, children }: FieldShellProps) {
  const helperId = helper ? `${id}-help` : null;
  const errorId = error ? `${id}-error` : null;
  const describedBy = [errorId, helperId].filter(Boolean).join(" ") || undefined;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children(describedBy)}
      {error && (
        <p id={errorId ?? undefined} className="text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
      {helper && (
        <p id={helperId ?? undefined} className="text-xs text-neutral-600 dark:text-neutral-400">
          {helper}
        </p>
      )}
    </div>
  );
}

export const controlClass = (invalid: boolean): string =>
  `rounded border px-3 py-2 text-base bg-white text-neutral-900 dark:bg-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-emerald-600 ${
    invalid ? "border-red-700 dark:border-red-400" : "border-neutral-400 dark:border-neutral-600"
  }`;

type TextFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  helper?: ReactNode;
  error?: string;
  inputMode?: "numeric" | "decimal" | "text";
  placeholder?: string;
  suffix?: string;
  presets?: readonly { label: string; value: string }[];
};

export function TextField({ id, label, value, onChange, onBlur, helper, error, inputMode = "text", placeholder, suffix, presets }: TextFieldProps) {
  return (
    <FieldShell id={id} label={label} helper={helper} error={error}>
      {(describedBy) => (
        <>
          <div className="flex items-center gap-2">
            <input
              id={id}
              type="text"
              inputMode={inputMode}
              value={value}
              placeholder={placeholder}
              onChange={(e) => onChange(e.target.value)}
              onBlur={onBlur}
              aria-invalid={error ? true : undefined}
              aria-describedby={describedBy}
              className={`${controlClass(Boolean(error))} w-full`}
            />
            {suffix && <span className="text-sm text-neutral-600 dark:text-neutral-400">{suffix}</span>}
          </div>
          {presets && (
            <div role="group" aria-label={`${label} presets`} className="flex flex-wrap gap-1">
              {presets.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => onChange(p.value)}
                  className="rounded border border-neutral-400 px-2 py-1 text-xs hover:bg-neutral-100 focus:outline-none focus:ring-2 focus:ring-emerald-600 dark:border-neutral-600 dark:hover:bg-neutral-800"
                >
                  {p.label}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </FieldShell>
  );
}
