"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

/** A message the owner can copy and paste into a text, WhatsApp or email. */
export default function CopyText({ text, slug }: { text: string; slug: string }) {
  const [done, setDone] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      fetch("/api/event", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ slug, kind: "copy_message" }) }).catch(() => {});
      setTimeout(() => setDone(false), 2000);
    } catch {
      /* clipboard blocked: the text is still selectable */
    }
  }
  return (
    <div>
      <textarea readOnly rows={5} value={text} className="field" onFocus={(e) => e.currentTarget.select()} aria-label="Message to send" />
      <button type="button" onClick={copy} className="btn btn-ghost mt-3">
        {done ? <Check size={16} /> : <Copy size={16} />} {done ? "Copied" : "Copy message"}
      </button>
    </div>
  );
}
