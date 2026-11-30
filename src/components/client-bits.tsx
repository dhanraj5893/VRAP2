"use client";

import { useRef } from "react";
import { Printer } from "@phosphor-icons/react";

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
      className={className ?? "select !w-auto !py-1.5 caption-4"}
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
      className="btn btn-ghost button-sm"
      title="Print or save as PDF"
    >
      <Printer size={16} weight="regular" />
      Print / Export PDF
    </button>
  );
}
