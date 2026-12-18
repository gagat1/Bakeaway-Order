import { ReactNode, TextareaHTMLAttributes, useLayoutEffect, useRef } from 'react';

// Shared building blocks so the admin page matches the storefront styling.

// 16px text on phones: iOS Safari zooms the page into any field smaller than that.
export const inputClass =
  'min-h-[44px] w-full min-w-0 rounded-[50px] border border-[#5B56A3]/20 bg-white px-4 py-2.5 text-base sm:text-[13px] text-[#1E1B2E] placeholder:text-[#5C5675]/70 focus:border-[#5B56A3] focus:outline-none disabled:opacity-60';

// iOS gives time inputs a wide built-in minimum width and centres the value;
// drop both so two fit side by side on a phone.
export const timeInputClass = `${inputClass} block appearance-none [&::-webkit-date-and-time-value]:text-left`;

export const textareaClass =
  'block w-full min-w-0 resize-none rounded-[20px] border border-[#5B56A3]/20 bg-white px-4 py-3 text-base sm:text-sm leading-relaxed text-[#1E1B2E] placeholder:text-[#5C5675]/70 focus:border-[#5B56A3] focus:outline-none';

export const primaryButton =
  'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[50px] bg-[#5B56A3] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#46418A] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer';

export const secondaryButton =
  'inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[50px] border border-[#5B56A3]/25 bg-white px-4 py-2 text-xs font-medium text-[#1E1B2E] transition-colors hover:border-[#5B56A3] hover:text-[#5B56A3] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer';

export const dangerButton =
  'inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[50px] border border-[#6B2E78]/30 bg-white px-4 py-2 text-xs font-medium text-[#6B2E78] transition-colors hover:bg-[#6B2E78] hover:text-white disabled:opacity-50 cursor-pointer';

export const iconButton =
  'flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full text-[#5C5675] transition-colors hover:bg-white hover:text-[#5B56A3] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer';

export function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#5B56A3]">
      {children}
    </span>
  );
}

export function Field({
  label,
  htmlFor,
  hint,
  required,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={htmlFor} className="block text-xs font-semibold text-[#1E1B2E]">
        {label} {required && <span className="text-[#6B2E78]">*</span>}
      </label>
      <div className="mt-1.5">{children}</div>
      {hint && <p className="mt-1 text-xs text-[#5C5675]">{hint}</p>}
    </div>
  );
}

/** Textarea that grows with its content, so the whole text stays visible. */
export function AutoTextarea({
  minRows = 2,
  className = textareaClass,
  value,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { minRows?: number; value: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [value]);
  return <textarea ref={ref} rows={minRows} value={value} className={className} {...props} />;
}

export function Toggle({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-[26px] w-[46px] shrink-0 items-center rounded-full transition-colors disabled:opacity-50 cursor-pointer ${
        checked ? 'bg-[#5B56A3]' : 'bg-[#1E1B2E]/20'
      }`}
    >
      <span
        className={`inline-block h-[20px] w-[20px] rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-[23px]' : 'translate-x-[3px]'
        }`}
      />
    </button>
  );
}

export interface ToastMessage {
  id: number;
  text: string;
  kind: 'success' | 'error';
}

export function Toast({ toast }: { toast: ToastMessage | null }) {
  if (!toast) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-4 left-1/2 z-[60] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-[18px] px-5 py-3 text-sm font-medium text-white shadow-lg ${
        toast.kind === 'error' ? 'bg-[#6B2E78]' : 'bg-[#363173]'
      }`}
    >
      {toast.text}
    </div>
  );
}
