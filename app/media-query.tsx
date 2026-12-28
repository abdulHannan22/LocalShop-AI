"use client";
import { useState } from "react";
import { upload } from "./pilot-client";

export default function MediaQuery({
  onResult,
}: {
  onResult: (q: string) => void;
}) {
  const [status, set] = useState("");
  if (process.env.NEXT_PUBLIC_PILOT_MEDIA !== "1") return null;
  return (
    <details>
      <summary>Search by photo or voice note</summary>
      <p>Upload up to 4 MB. Review the suggested search below.</p>
      <input
        type="file"
        accept="image/*,audio/*"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          set("Reading…");
          try {
            const { query } = await upload(
              file.type.startsWith("audio/") ? "voice" : "image",
              file,
            );
            onResult(query);
            set("Check the description before searching.");
          } catch (err) {
            set(String(err));
          }
        }}
      />
      <span role="status">{status}</span>
    </details>
  );
}
