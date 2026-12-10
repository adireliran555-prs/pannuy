"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";
import Button from "@/components/ui/Button";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-6 py-16">
      <div className="rise w-full max-w-md">
        <h1 className="text-3xl font-bold text-text-main sm:text-4xl">משהו השתבש</h1>
        <p className="mt-3 leading-relaxed text-text-muted">
          נסו לרענן את הדף. אם הבעיה נמשכת, חזרו לדף הבית.
        </p>
        {error.digest && (
          <p className="mt-4 text-xs text-text-muted">
            קוד שגיאה: <span className="tnum" dir="ltr">{error.digest}</span>
          </p>
        )}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button onClick={reset} size="lg" leftIcon={<RotateCcw className="h-4 w-4" />}>
            נסו שוב
          </Button>
          <Link href="/">
            <Button variant="secondary" size="lg" fullWidth>
              לדף הבית
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
