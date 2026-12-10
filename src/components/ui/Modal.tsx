"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
  size?: "sm" | "md" | "lg" | "full";
}

export default function Modal({
  open,
  onClose,
  title,
  description,
  children,
  className,
  size = "md",
}: ModalProps) {
  const sizes = {
    sm: "sm:max-w-sm",
    md: "sm:max-w-md",
    lg: "sm:max-w-2xl",
    full: "sm:max-w-full h-full",
  };

  return (
    <Dialog.Root open={open} onOpenChange={(v) => !v && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay-anim fixed inset-0 z-50 bg-ink/55" />
        <Dialog.Content
          className={cn(
            "dialog-anim fixed z-50 bg-white shadow-[var(--shadow-sheet)] sm:shadow-[var(--shadow-dropdown)]",
            // Mobile: bottom sheet full width
            "inset-x-0 bottom-0 w-full rounded-t-3xl pb-[env(safe-area-inset-bottom)]",
            // Desktop: centered (reset inset-x from mobile — right-0 + left-1/2 breaks centering)
            "sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl",
            sizes[size],
            "sm:w-full",
            className
          )}
        >
          {/* Drag handle on mobile */}
          <div className="flex justify-center pt-3 pb-1 sm:hidden">
            <div className="h-1 w-10 rounded-full bg-border-strong" />
          </div>

          {(title || description) && (
            <div className="border-b border-border pb-3 pe-6 ps-14 pt-4 sm:pt-5">
              {title && (
                <Dialog.Title className="font-display text-xl font-bold text-text-main">
                  {title}
                </Dialog.Title>
              )}
              {description && (
                <Dialog.Description className="text-sm text-text-muted mt-1">
                  {description}
                </Dialog.Description>
              )}
            </div>
          )}

          <Dialog.Close
            className="absolute top-3 start-3 flex h-10 w-10 items-center justify-center rounded-full text-text-muted hover:bg-primary-wash hover:text-text-main"
            aria-label="סגירה"
          >
            <X className="h-5 w-5" />
          </Dialog.Close>

          <div className="px-6 py-4 overflow-y-auto max-h-[85dvh] sm:max-h-[70vh]">
            {children}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
