"use client";

import React from "react";

export default function Input({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  required,
  min,
  inputMode,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  required?: boolean;
  min?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
}) {
  return (
    <div>
     <label className="block text-sm font-semibold text-slate-800">
        {label} {required ? <span className="text-red-600">*</span> : null}
      </label>
      <input
        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-black/30"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        type={type}
        placeholder={placeholder}
        required={required}
        min={min}
        inputMode={inputMode}
      />
    </div>
  );
}
