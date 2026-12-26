"use client";

import { QuickReply } from "@/lib/schemas";

interface QuickRepliesProps {
  replies: QuickReply[];
  onSelect: (reply: QuickReply) => void;
  disabled?: boolean;
}

export function QuickReplies({ replies, onSelect, disabled }: QuickRepliesProps) {
  if (replies.length === 0) return null;

  return (
    <div
      className="flex flex-wrap gap-2 mt-2.5"
      role="group"
      aria-label="Suggested replies"
    >
      {replies.map((reply) => (
        <button
          key={`${reply.label}-${reply.value}`}
          type="button"
          disabled={disabled}
          onClick={() => onSelect(reply)}
          className="rounded-full border border-[var(--brand-mint-border)] bg-[var(--brand-mint)] px-3.5 py-1.5 text-xs sm:text-sm font-medium text-[var(--brand-forest)] hover:bg-[#d6ebdd] active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer text-left"
        >
          {reply.label}
        </button>
      ))}
    </div>
  );
}

