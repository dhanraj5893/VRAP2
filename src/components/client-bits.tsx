"use client";

import { useRef } from "react";
import { Printer, Trash2 } from "lucide-react";

/** Select that auto-submits its parent form on change (used for status inline edits). */
export function AutoSubmitSelect({
  name,
  defaultValue,
  options,
  className,
}: {
  name: string;
  defaultValue: string;
  options: { value: string; label: string }[];
  className?: string;
}) {
  const ref = useRef<HTMLSelectElement>(null);
  return (
    <select
      ref={ref}
      name={name}
      defaultValue={defaultValue}
      className={className ?? "select !w-auto !py-1 !text-[12.5px]"}
      onChange={() => ref.current?.form?.requestSubmit()}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function PrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className="btn btn-ghost flex items-center gap-1.5"
      title="Print or save as PDF"
    >
      <Printer className="h-3.5 w-3.5" strokeWidth={1.8} />
      Print / Export PDF
    </button>
  );
}

export function ConfirmDeleteButton({
  label = "Delete vendor",
  confirmMessage,
}: {
  label?: string;
  confirmMessage: string;
}) {
  return (
    <button
      type="submit"
      onClick={(e) => {
        if (!window.confirm(confirmMessage)) {
          e.preventDefault();
        }
      }}
      className="btn border border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 flex items-center gap-1.5"
    >
      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
      {label}
    </button>
  );
}
