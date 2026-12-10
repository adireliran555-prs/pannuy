import { Suspense } from "react";
import AdminLayout from "@/components/common/AdminLayout";
import EvidenceExplorer from "./EvidenceExplorer";
import { AdminPageHeader } from "../_ui";

export const dynamic = "force-dynamic";

export default function AdminEvidencePage() {
  return (
    <AdminLayout>
      <AdminPageHeader
        title="ראיות: ציר זמן אירועים"
        context="יומן בלתי‑ניתן‑לשינוי של כל מגע בין לקוח לספק: צפיות, חשיפת טלפון, וואטסאפ, פגישות, דיווחי עסקאות ופעולות אדמין. כל רשומה חתומה ומשורשרת לקודמתה."
      />
      <Suspense fallback={null}>
        <EvidenceExplorer />
      </Suspense>
    </AdminLayout>
  );
}
