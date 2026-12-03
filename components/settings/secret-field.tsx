"use client";

import { useId, useState } from "react";

type Props = {
  label: string;
  hint?: string;
  secret: { masked: string | null; source: "you" | "server" | "none" };
  onChange: (value: string) => void;
  onClear: () => void;
};

const SOURCE: Record<Props["secret"]["source"], string> = {
  you: "saved by you",
  server: "from server .env",
  none: "not set",
};

/** Write-only key input: shows only ••••last4; blank means keep the stored key. */
export function SecretField({ label, hint, secret, onChange, onClear }: Props) {
  const id = useId();
  const [value, setValue] = useState("");
  const [isVisible, setVisible] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="label flex justify-between">
        <span>{label}</span>
        <span className={secret.source === "none" ? "text-accent" : "text-mint"}>{SOURCE[secret.source]}</span>
      </label>
      <div className="relative">
        <input
          id={id}
          type={isVisible ? "text" : "password"}
          autoComplete="off"
          spellCheck={false}
          className="field pr-20 font-mono"
          value={value}
          placeholder={secret.masked ? `${secret.masked}  (type to replace)` : "paste a key"}
          onChange={(e) => {
            setValue(e.target.value);
            onChange(e.target.value);
          }}
        />
        <button type="button" onClick={() => setVisible((x) => !x)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 font-mono text-[11px] opacity-60 hover:opacity-100">
          {isVisible ? "hide" : "show"}
        </button>
      </div>
      <div className="mt-1.5 flex justify-between font-mono text-[11px] opacity-70">
        <span>{hint}</span>
        {secret.source === "you" && (
          <button type="button" onClick={onClear} className="text-pink hover:underline">
            remove my key
          </button>
        )}
      </div>
    </div>
  );
}
