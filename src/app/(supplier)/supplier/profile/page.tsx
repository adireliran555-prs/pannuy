"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, X, Check, CheckCircle, LogOut, Upload, ExternalLink, ImagePlus, FileText } from "lucide-react";
import SupplierDashboardLayout from "@/components/common/SupplierDashboardLayout";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/utils";
import { cloudinaryEnabled, uploadToCloudinary } from "@/lib/cloudinary";
import { CATEGORY_LABELS } from "@/lib/categories";
import { landingImportBody, PDF_READ_ERROR } from "@/lib/landing-import-client";
import EventTypePicker from "@/components/common/EventTypePicker";

const ALL_COUNTRY = "כל הארץ";

const SERVICE_AREAS = [
  ALL_COUNTRY,
  "גוש דן", "תל אביב", "ירושלים", "חיפה",
  "הצפון", "הדרום", "השרון", "שפלה", "אילת", "מרכז",
];

interface PackageState {
  id?: string;
  name: string;
  price: number;
  hours: number;
  includes: string[];
  isPopular: boolean;
  includeInput: string;
}

interface PhotoState {
  id: string;
  url: string;
  pending?: boolean;
}

interface LandingImportPackage {
  nameHe: string;
  price: number;
  hours?: number;
  includes: string[];
  isPopular: boolean;
}

interface LandingImportData {
  source?: "site" | "pdf";
  name?: string | null;
  bioHe?: string | null;
  email?: string | null;
  meetingAddress?: string | null;
  category?: string | null;
  serviceAreas?: string[];
  basePriceFrom?: number | null;
  basePriceTo?: number | null;
  images?: string[];
  imageUploads?: Array<{ url: string; publicId: string }>;
  packages?: LandingImportPackage[];
  followedUrl?: string | null;
  stats?: {
    durationMs: number;
    imagesFound: number;
    imagesMirrored: number;
    packagesFound: number;
    followedPricingPage: boolean;
  };
}

interface ImportSummary {
  fields: string[];
  imageCount: number;
  packageCount: number;
  warning?: string;
}

export default function SupplierProfilePage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"info" | "photos" | "packages">("info");
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);

  const handleLogout = async () => {
    await fetch("/api/supplier/auth/logout", { method: "POST" });
    router.push("/supplier/login");
  };

  // Info tab state
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [category, setCategory] = useState("");
  const [bio, setBio] = useState("");
  const [meetingAddress, setMeetingAddress] = useState("");
  const [selectedAreas, setSelectedAreas] = useState<string[]>([]);
  const [selectedEventTypes, setSelectedEventTypes] = useState<string[]>(["wedding"]);
  const [priceFrom, setPriceFrom] = useState("");
  const [priceTo, setPriceTo] = useState("");

  // Photos tab state
  const [photos, setPhotos] = useState<PhotoState[]>([]);
  const [photoUrl, setPhotoUrl] = useState("");
  const [importUrl, setImportUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [importing, setImporting] = useState(false);
  // PDF picked for import, held while the "replace existing?" dialog is open.
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const [importSummary, setImportSummary] = useState<ImportSummary | null>(null);
  const [importConfirmOpen, setImportConfirmOpen] = useState(false);

  // Packages tab state
  const [packages, setPackages] = useState<PackageState[]>([]);

  useEffect(() => {
    fetch("/api/supplier/profile")
      .then((r) => r.json())
      .then((json) => {
        if (json.success && json.data) {
          const s = json.data;
          setName(s.name ?? "");
          setSlug(s.slug ?? "");
          setCategory(s.category ?? "");
          setBio(s.bioHe ?? "");
          setMeetingAddress(s.meetingAddress ?? "");
          setSelectedAreas(s.serviceAreas ?? []);
          setSelectedEventTypes(
            s.supportedEventTypes?.length ? s.supportedEventTypes : ["wedding"]
          );
          setPriceFrom(s.basePriceFrom?.toString() ?? "");
          setPriceTo(s.basePriceTo?.toString() ?? "");
          setPhotos(
            (s.photos ?? []).map((p: { id: string; cloudinaryUrl: string; piiScanStatus?: string }) => ({
              id: p.id,
              url: p.cloudinaryUrl,
              pending: p.piiScanStatus === "PENDING",
            }))
          );
          setPackages(
            (s.packages ?? []).map((p: {
              id: string; nameHe: string; price: number; hours: number;
              includes: string[]; isPopular: boolean;
            }) => ({
              id: p.id,
              name: p.nameHe,
              price: p.price,
              hours: p.hours ?? 0,
              includes: p.includes ?? [],
              isPopular: p.isPopular,
              includeInput: "",
            }))
          );
        }
      })
      .finally(() => setIsFetching(false));
  }, []);

  const toggleArea = (area: string) => {
    setSelectedAreas((prev) => {
      if (area === ALL_COUNTRY) {
        return prev.includes(ALL_COUNTRY) ? [] : [ALL_COUNTRY];
      }
      const withoutAll = prev.filter((a) => a !== ALL_COUNTRY);
      return withoutAll.includes(area)
        ? withoutAll.filter((a) => a !== area)
        : [...withoutAll, area];
    });
  };

  const showSuccess = () => {
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const handleSaveInfo = async () => {
    if (selectedEventTypes.length === 0) return;
    setIsLoading(true);
    try {
      const res = await fetch("/api/supplier/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name || undefined,
          category: category || undefined,
          bioHe: bio || undefined,
          meetingAddress: meetingAddress.trim() || null,
          serviceAreas: selectedAreas.length > 0 ? selectedAreas : undefined,
          supportedEventTypes: selectedEventTypes,
          basePriceFrom: priceFrom ? Number(priceFrom) : undefined,
          basePriceTo: priceTo ? Number(priceTo) : undefined,
        }),
      });
      if (res.ok) {
        setSaveError(null);
        showSuccess();
      } else {
        const j = await res.json().catch(() => ({}));
        setSaveError(typeof j.error === "string" ? j.error : "השמירה נכשלה. נסו שוב.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const persistPhoto = async (url: string, publicId: string, sortOrder = photos.length) => {
    const res = await fetch("/api/supplier/photos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url,
        publicId,
        type: sortOrder === 0 ? "COVER" : sortOrder === 1 ? "PROFILE" : "PORTFOLIO",
        sortOrder,
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.error ?? "שמירת התמונה נכשלה");
    }
    setPhotos((prev) => [
      ...prev,
      { id: json.data.id, url: json.data.cloudinaryUrl, pending: json.pendingReview === true },
    ]);
  };

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0 || uploading) return;
    setUploading(true);
    setImportMsg(null);
    let uploaded = 0;
    try {
      for (const file of Array.from(files)) {
        if (photos.length + uploaded >= 20) break;
        const { url, publicId } = await uploadToCloudinary(file);
        await persistPhoto(url, publicId, photos.length + uploaded);
        uploaded += 1;
      }
      setImportMsg(uploaded > 0 ? `נוספו ${uploaded} תמונות` : "לא נוספו תמונות");
    } catch (err) {
      setImportMsg(err instanceof Error ? err.message : "העלאת התמונה נכשלה, נסו שוב");
    } finally {
      setUploading(false);
    }
  };

  const addPhoto = async () => {
    const url = photoUrl.trim();
    if (!url || photos.length >= 20) return;
    setImportMsg(null);
    try {
      await persistPhoto(url, `manual-${Date.now()}`);
      setPhotoUrl("");
      setImportMsg("התמונה נוספה");
    } catch (err) {
      setImportMsg(err instanceof Error ? err.message : "שמירת התמונה נכשלה");
    }
  };

  const removePhoto = async (photo: PhotoState) => {
    setPhotos((prev) => prev.filter((p) => p.id !== photo.id));
    await fetch(`/api/supplier/photos/${photo.id}`, { method: "DELETE" }).catch(() => {});
  };

  // A PDF only brings text (details and packages), so it never replaces photos.
  const requestImportLanding = (file?: File) => {
    if ((!file && !importUrl.trim()) || importing) return;
    setImportFile(file ?? null);
    if ((!file && photos.length > 0) || packages.some((p) => p.id)) {
      setImportConfirmOpen(true);
      return;
    }
    void handleImportLanding(file ?? null);
  };

  const handleImportLanding = async (file: File | null = importFile) => {
    if ((!file && !importUrl.trim()) || importing) return;
    setImportConfirmOpen(false);
    setImporting(true);
    setImportMsg(null);
    setImportSummary(null);
    setImportStatus(file ? "קוראים את הקובץ ומחלצים פרטים…" : "סורקים את האתר ומחלצים פרטים…");
    setActiveTab("info");
    try {
      let body: string;
      try {
        body = await landingImportBody(file ? { file } : { url: importUrl.trim() });
      } catch {
        setImportMsg(PDF_READ_ERROR);
        setImportStatus(null);
        return;
      }
      const res = await fetch("/api/supplier/import-landing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setImportMsg(json.error ?? "הייבוא נכשל, נסו כתובת אחרת");
        setImportStatus(null);
        return;
      }

      const imported = json.data as LandingImportData;
      const isPdf = imported.source === "pdf";
      setImportStatus("שומרים את הפרופיל, התמונות והחבילות…");
      const fields: string[] = [];
      const profilePatch: Record<string, string | number | string[] | null> = {};

      if (imported.name) {
        setName(imported.name);
        profilePatch.name = imported.name;
        fields.push("שם");
      }
      if (imported.bioHe) {
        setBio(imported.bioHe);
        profilePatch.bioHe = imported.bioHe;
        fields.push("תיאור");
      }
      if (imported.category && CATEGORY_LABELS[imported.category]) {
        setCategory(imported.category);
        profilePatch.category = imported.category;
        fields.push("תחום");
      }
      if (imported.serviceAreas && imported.serviceAreas.length > 0) {
        setSelectedAreas(imported.serviceAreas);
        profilePatch.serviceAreas = imported.serviceAreas;
        fields.push("אזורי שירות");
      }
      if (imported.email) {
        profilePatch.email = imported.email;
        fields.push("מייל");
      }
      if (imported.basePriceFrom) {
        setPriceFrom(String(imported.basePriceFrom));
        profilePatch.basePriceFrom = imported.basePriceFrom;
        fields.push("מחיר מינימלי");
      } else if (!isPdf) {
        setPriceFrom("");
        profilePatch.basePriceFrom = null;
      }
      if (imported.basePriceTo) {
        setPriceTo(String(imported.basePriceTo));
        profilePatch.basePriceTo = imported.basePriceTo;
        fields.push("מחיר מקסימלי");
      } else if (!isPdf) {
        setPriceTo("");
        profilePatch.basePriceTo = null;
      }

      if (Object.keys(profilePatch).length > 0) {
        await fetch("/api/supplier/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(profilePatch),
        });
      }

      // A PDF carries no photos: leave the existing ones alone.
      if (!isPdf) {
        for (const photo of photos) {
          await fetch(`/api/supplier/photos/${photo.id}`, { method: "DELETE" }).catch(() => {});
        }
        setPhotos([]);
      }

      const uploads =
        imported.imageUploads ??
        (imported.images ?? []).map((url, idx) => ({
          url,
          publicId: `import-${Date.now()}-${idx}`,
        }));
      let saved = 0;
      for (const [idx, item] of uploads.entries()) {
        if (saved >= 20) break;
        await persistPhoto(item.url, item.publicId, saved);
        saved += 1;
      }

      const importedPackages = imported.packages ?? [];
      // Replace the packages unless a PDF had none to offer.
      const replacePackages = !isPdf || importedPackages.length > 0;
      if (replacePackages) {
        for (const pkg of packages) {
          if (!pkg.id) continue;
          await fetch(`/api/supplier/packages/${pkg.id}`, { method: "DELETE" }).catch(() => {});
        }
      }

      let packageCount = 0;
      const nextPackages: PackageState[] = [];
      for (const pkg of importedPackages.slice(0, 3)) {
        const resPkg = await fetch("/api/supplier/packages", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nameHe: pkg.nameHe,
            price: pkg.price,
            hours: pkg.hours,
            includes: pkg.includes,
            isPopular: pkg.isPopular,
          }),
        });
        if (resPkg.ok) {
          const pkgJson = await resPkg.json();
          nextPackages.push({
            id: pkgJson.data?.id,
            name: pkg.nameHe,
            price: pkg.price,
            hours: pkg.hours ?? 0,
            includes: pkg.includes ?? [],
            isPopular: pkg.isPopular,
            includeInput: "",
          });
          packageCount += 1;
        }
      }
      if (packageCount > 0) {
        setPackages(nextPackages);
        fields.push("חבילות");
      } else if (replacePackages) {
        setPackages([]);
      }

      let warning: string | undefined;
      const stats = imported.stats;
      if (stats && stats.imagesFound > 0 && stats.imagesMirrored === 0) {
        warning = "נמצאו תמונות באתר אבל ההעלאה נכשלה. נסו שוב או הוסיפו תמונות ידנית.";
      } else if (
        stats &&
        stats.packagesFound === 0 &&
        stats.imagesFound < 3 &&
        !imported.basePriceFrom
      ) {
        warning =
          "נמצא מעט מידע בדף הזה. להצעת מחיר מלאה הדביקו קישור ישיר לדף הצעת מחיר / מחירון.";
      }

      setImportUrl("");
      setImportFile(null);
      setImportSummary({ fields, imageCount: saved, packageCount, warning });
      const seconds = stats ? Math.max(1, Math.round(stats.durationMs / 1000)) : null;
      setImportMsg(
        fields.length > 0 || saved > 0 || packageCount > 0
          ? isPdf
            ? `הפרופיל עודכן מהקובץ · ${packageCount} חבילות. את התמונות מעלים בנפרד.`
            : `הפרופיל עודכן · ${saved} תמונות · ${packageCount} חבילות${seconds ? ` · ${seconds} שניות` : ""}`
          : isPdf
            ? "לא מצאנו פרטים בקובץ הזה"
            : "לא נמצאו פרטים חדשים באתר"
      );
      if (imported.followedUrl) {
        setImportStatus(`נמצא דף מחירון: ${imported.followedUrl}`);
      } else {
        setImportStatus(null);
      }
    } catch {
      setImportMsg("הייבוא נכשל, נסו שוב");
      setImportStatus(null);
    } finally {
      setImporting(false);
    }
  };

  const handleSavePackages = async () => {
    setIsLoading(true);
    setSaveError(null);
    let firstError: string | null = null;
    const captureError = async (res: Response) => {
      if (res.ok || firstError) return;
      const j = await res.json().catch(() => ({}));
      firstError = typeof j.error === "string" ? j.error : "השמירה נכשלה. נסו שוב.";
    };
    try {
      for (const pkg of packages) {
        if (!pkg.name || !pkg.price) continue;
        const body = {
          nameHe: pkg.name,
          price: Number(pkg.price),
          hours: Number(pkg.hours) || undefined,
          includes: pkg.includes,
          isPopular: pkg.isPopular,
        };
        if (pkg.id) {
          const resPatch = await fetch(`/api/supplier/packages/${pkg.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
          await captureError(resPatch);
        } else {
          const res = await fetch("/api/supplier/packages", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
          if (res.ok) {
            const json = await res.json();
            if (json.data?.id) {
              setPackages((prev) =>
                prev.map((p) => (p === pkg ? { ...p, id: json.data.id } : p))
              );
            }
          } else {
            await captureError(res);
          }
        }
      }
      if (firstError) setSaveError(firstError);
      else showSuccess();
    } finally {
      setIsLoading(false);
    }
  };

  const tabs: { id: typeof activeTab; label: string }[] = [
    { id: "info", label: "מידע כללי" },
    { id: "photos", label: "תמונות" },
    { id: "packages", label: "חבילות" },
  ];

  if (isFetching) {
    return (
      <SupplierDashboardLayout>
        <div className="space-y-4">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      </SupplierDashboardLayout>
    );
  }

  return (
    <SupplierDashboardLayout>
      <div className="space-y-6">
        <div className="rise flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-text-main">הפרופיל שלי</h1>
            <p className="text-text-muted text-sm mt-1">עדכנו את הפרטים שמוצגים ללקוחות</p>
          </div>
          {slug && (
            <Link href={`/suppliers/${slug}`} target="_blank" rel="noopener noreferrer">
              <Button variant="secondary" size="sm">
                <ExternalLink className="h-4 w-4" />
                הציגו את הפרופיל שלי מנקודת המבט של לקוח
              </Button>
            </Link>
          )}
        </div>

        {saveSuccess && (
          <div className="flex items-center gap-3 bg-success-light border border-success/20 rounded-xl px-4 py-3 text-success text-sm font-semibold">
            <CheckCircle className="h-5 w-5" />
            השינויים נשמרו בהצלחה!
          </div>
        )}

        {/* Landing import — first step in profile setup (מידע כללי) */}
        <div className="space-y-3 rounded-2xl border border-border bg-primary-wash p-5">
          <div>
            <h2 className="text-lg font-bold text-text-main">ייבוא מדף נחיתה או אתר</h2>
            <p className="text-sm text-text-muted mt-1">
              הדביקו קישור ונמלא אוטומטית שם, תיאור, מחירים, תמונות וחבילות.
              לתוצאה מלאה השתמשו בקישור ישיר לדף הצעת מחיר. אפשר גם להעלות מחירון או הצעת מחיר כקובץ PDF.
            </p>
          </div>
          <div className="flex gap-2">
            <input
              type="url"
              value={importUrl}
              onChange={(e) => setImportUrl(e.target.value)}
              onKeyDown={(e) =>
                e.key === "Enter" && (e.preventDefault(), requestImportLanding())
              }
              placeholder="https://…"
              dir="ltr"
              disabled={importing}
              className="min-w-0 flex-1 h-11 rounded-xl border border-border px-4 text-base text-text-main focus:outline-none focus:border-primary-strong focus:ring-4 focus:ring-primary/15 disabled:opacity-60"
            />
            <Button
              onClick={() => requestImportLanding()}
              isLoading={importing}
              disabled={!importUrl.trim()}
              size="md"
              className="shrink-0"
            >
              ייבאו
            </Button>
          </div>
          <label
            className={cn(
              "flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-primary/40 px-4 text-sm font-semibold text-primary-strong hover:bg-white/60",
              importing && "pointer-events-none opacity-60"
            )}
          >
            <FileText className="h-4 w-4" />
            או העלו מחירון כקובץ PDF
            <input
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              disabled={importing}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) requestImportLanding(file);
              }}
            />
          </label>
          {importStatus && (
            <p className="text-sm font-semibold text-primary-dark">{importStatus}</p>
          )}
          {importMsg && (
            <p className="text-sm font-semibold text-primary-dark">{importMsg}</p>
          )}
          {importSummary && (
            <div role="status" className="tnum rounded-xl border border-success/20 bg-success-light p-4 text-sm text-success space-y-1">
              <p className="font-bold">ייבוא הושלם</p>
              {importSummary.fields.length > 0 && (
                <p>עודכנו: {importSummary.fields.join(" · ")}</p>
              )}
              <p>תמונות: {importSummary.imageCount}</p>
              <p>חבילות: {importSummary.packageCount}</p>
              {importSummary.warning && (
                <p className="text-warning font-semibold">{importSummary.warning}</p>
              )}
            </div>
          )}
        </div>

        <div role="tablist" aria-label="חלקי הפרופיל" className="flex gap-1 rounded-full bg-primary-wash p-1">
          {tabs.map(({ id, label }) => (
            <button
              key={id}
              role="tab"
              aria-selected={activeTab === id}
              onClick={() => setActiveTab(id)}
              className={cn(
                "flex h-11 flex-1 items-center justify-center rounded-full px-3 text-sm font-semibold",
                activeTab === id
                  ? "bg-white text-text-main shadow-[var(--shadow-card)]"
                  : "text-text-muted hover:text-text-main"
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {/* ── Info tab ── */}
        {activeTab === "info" && (
          <div className="bg-white rounded-2xl border border-border p-6 space-y-5">
            <Input label="שם מלא" value={name} onChange={(e) => setName(e.target.value)} />

            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-text-main">תחום עיסוק</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-12 rounded-xl border border-border px-4 text-base text-text-main focus:outline-none focus:border-primary-strong focus:ring-4 focus:ring-primary/15"
              >
                <option value="">בחרו תחום…</option>
                {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </div>

            <EventTypePicker
              value={selectedEventTypes}
              onChange={setSelectedEventTypes}
              label="סוגי אירועים שאתם מלווים"
              hint="בחרו את כל סוגי האירועים שאתם מלווים, כמו שהלקוחות בוחרים בחיפוש"
            />

            <div>
              <label className="text-sm font-semibold text-text-main block mb-2">אזורי שירות</label>
              <div className="flex flex-wrap gap-2">
                {SERVICE_AREAS.map((area) => (
                  <button
                    key={area}
                    type="button"
                    onClick={() => toggleArea(area)}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-2 rounded-full border-2 text-sm font-medium transition",
                      area === ALL_COUNTRY && "font-bold",
                      selectedAreas.includes(area)
                        ? "border-primary bg-primary-strong text-white"
                        : "border-border text-text-main hover:border-primary/40"
                    )}
                  >
                    {selectedAreas.includes(area) && <Check className="h-3 w-3" />}
                    {area}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-semibold text-text-main">תיאור עצמי</label>
                <span className={cn("text-xs", bio.length > 950 ? "text-danger" : "text-text-muted")}>
                  {bio.length}/1000
                </span>
              </div>
              <textarea
                value={bio}
                onChange={(e) => e.target.value.length <= 1000 && setBio(e.target.value)}
                rows={5}
                className="w-full rounded-xl border border-border px-4 py-3 text-base text-text-main focus:outline-none focus:border-primary-strong focus:ring-4 focus:ring-primary/15 resize-none"
              />
            </div>

            <div>
              <label className="text-sm font-semibold text-text-main block mb-1.5">כתובת לפגישות היכרות פיזיות</label>
              <input
                type="text"
                value={meetingAddress}
                onChange={(e) => setMeetingAddress(e.target.value)}
                maxLength={300}
                placeholder="לדוגמה: הסטודיו, רחוב הרצל 10, תל אביב"
                className="w-full h-11 rounded-xl border border-border px-4 text-base text-text-main focus:outline-none focus:border-primary-strong focus:ring-4 focus:ring-primary/15"
              />
              <p className="text-xs text-text-muted mt-1">נחשפת ללקוח רק לאחר אישור פגישה</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-semibold text-text-main block mb-1.5">מחיר מינימלי (₪)</label>
                <input
                  type="number"
                  value={priceFrom}
                  onChange={(e) => setPriceFrom(e.target.value)}
                  dir="ltr"
                  className="w-full h-12 rounded-xl border border-border px-4 text-base focus:outline-none focus:border-primary-strong focus:ring-4 focus:ring-primary/15"
                />
              </div>
              <div>
                <label className="text-sm font-semibold text-text-main block mb-1.5">מחיר מקסימלי (₪)</label>
                <input
                  type="number"
                  value={priceTo}
                  onChange={(e) => setPriceTo(e.target.value)}
                  dir="ltr"
                  className="w-full h-12 rounded-xl border border-border px-4 text-base focus:outline-none focus:border-primary-strong focus:ring-4 focus:ring-primary/15"
                />
              </div>
            </div>

            {saveError && (
              <p role="alert" className="rounded-xl bg-danger-light border border-danger/30 px-3 py-2 text-sm text-danger">
                {saveError}
              </p>
            )}
            <Button fullWidth size="lg" isLoading={isLoading} onClick={handleSaveInfo}>
              שמרו שינויים
            </Button>
          </div>
        )}

        {/* ── Photos tab ── */}
        {activeTab === "photos" && (
          <div className="space-y-5">
            {cloudinaryEnabled() && (
              <label
                className={cn(
                  "flex flex-col items-center justify-center gap-2 border-2 border-dashed border-primary/40 rounded-2xl p-6 cursor-pointer hover:bg-primary-light/30 transition-colors",
                  (uploading || photos.length >= 20) && "opacity-60 pointer-events-none"
                )}
              >
                <Upload className="h-6 w-6 text-primary-strong" />
                <span className="text-sm font-semibold text-text-main">
                  {uploading ? "מעלה…" : "העלו תמונות מהמכשיר"}
                </span>
                <span className="text-xs text-text-muted">עד 20 תמונות · JPG/PNG</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  disabled={uploading || photos.length >= 20}
                  onChange={(e) => handleFileUpload(e.target.files)}
                />
              </label>
            )}

            <div className="flex gap-2">
              <input
                type="url"
                value={photoUrl}
                onChange={(e) => setPhotoUrl(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addPhoto())}
                placeholder="https://… (הוספת תמונה בודדת)"
                dir="ltr"
                className="min-w-0 flex-1 h-11 rounded-xl border border-border px-4 text-base text-text-main focus:outline-none focus:border-primary-strong focus:ring-4 focus:ring-primary/15"
              />
              <Button
                onClick={addPhoto}
                disabled={!photoUrl.trim() || photos.length >= 20}
                size="md"
              >
                <Plus className="h-4 w-4" />
                הוסיפו
              </Button>
            </div>

            {photos.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {photos.map((photo, idx) => (
                  <div key={photo.id} className="relative aspect-square rounded-2xl overflow-hidden group">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.url}
                      alt={`תמונה ${idx + 1}`}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                      loading="lazy"
                    />
                    {photo.pending && (
                      <span className="absolute bottom-1 inset-x-1 rounded-lg bg-warning text-white text-[11px] font-bold text-center py-0.5">
                        בבדיקה, תוצג ללקוחות לאחר אישור
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => removePhoto(photo)}
                      className="absolute top-2 start-2 w-8 h-8 rounded-full bg-danger text-white flex items-center justify-center opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                      aria-label="מחקו תמונה"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-border-strong bg-surface p-10 text-center text-text-muted">
                <ImagePlus className="mx-auto mb-3 h-8 w-8 text-primary-strong" strokeWidth={1.5} aria-hidden />
                <p className="font-medium">עדיין אין תמונות</p>
              </div>
            )}
          </div>
        )}

        {/* ── Packages tab ── */}
        {activeTab === "packages" && (
          <div className="space-y-5">
            {packages.map((pkg, pkgIdx) => (
              <div
                key={pkgIdx}
                className={cn(
                  "bg-white rounded-2xl border-2 p-6 space-y-4",
                  pkg.isPopular ? "border-primary" : "border-border"
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-text-muted">
                    חבילה {pkgIdx + 1}
                  </span>
                  <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pkg.isPopular}
                      onChange={(e) => {
                        const updated = [...packages];
                        updated[pkgIdx] = { ...updated[pkgIdx], isPopular: e.target.checked };
                        setPackages(updated);
                      }}
                      className="rounded accent-primary"
                    />
                    הכי פופולרי
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2">
                    <Input
                      label="שם החבילה"
                      value={pkg.name}
                      onChange={(e) => {
                        const updated = [...packages];
                        updated[pkgIdx] = { ...updated[pkgIdx], name: e.target.value };
                        setPackages(updated);
                      }}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-semibold text-text-main block mb-1.5">מחיר (₪)</label>
                    <input
                      type="number"
                      value={pkg.price}
                      onChange={(e) => {
                        const updated = [...packages];
                        updated[pkgIdx] = { ...updated[pkgIdx], price: Number(e.target.value) };
                        setPackages(updated);
                      }}
                      dir="ltr"
                      className="w-full h-12 rounded-xl border border-border px-4 text-base focus:outline-none focus:border-primary-strong focus:ring-4 focus:ring-primary/15"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-semibold text-text-main block mb-1.5">שעות</label>
                    <input
                      type="number"
                      value={pkg.hours}
                      onChange={(e) => {
                        const updated = [...packages];
                        updated[pkgIdx] = { ...updated[pkgIdx], hours: Number(e.target.value) };
                        setPackages(updated);
                      }}
                      dir="ltr"
                      className="w-full h-12 rounded-xl border border-border px-4 text-base focus:outline-none focus:border-primary-strong focus:ring-4 focus:ring-primary/15"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-sm font-semibold text-text-main block mb-2">כולל</label>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {pkg.includes.map((item, i) => (
                      <span key={i} className="flex items-center gap-1.5 bg-primary-light text-primary-dark text-sm px-3 py-1 rounded-full">
                        {item}
                        <button onClick={() => {
                          const updated = [...packages];
                          updated[pkgIdx].includes = updated[pkgIdx].includes.filter((_, ii) => ii !== i);
                          setPackages(updated);
                        }}>
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="הוסיפו פריט…"
                      value={pkg.includeInput}
                      onChange={(e) => {
                        const updated = [...packages];
                        updated[pkgIdx] = { ...updated[pkgIdx], includeInput: e.target.value };
                        setPackages(updated);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          const text = pkg.includeInput.trim();
                          if (text) {
                            const updated = [...packages];
                            updated[pkgIdx].includes = [...updated[pkgIdx].includes, text];
                            updated[pkgIdx].includeInput = "";
                            setPackages(updated);
                          }
                        }
                      }}
                      className="flex-1 h-12 rounded-xl border border-border px-4 text-base focus:outline-none focus:border-primary-strong focus:ring-4 focus:ring-primary/15"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const text = pkg.includeInput.trim();
                        if (text) {
                          const updated = [...packages];
                          updated[pkgIdx].includes = [...updated[pkgIdx].includes, text];
                          updated[pkgIdx].includeInput = "";
                          setPackages(updated);
                        }
                      }}
                      className="grid place-items-center h-12 w-12 shrink-0 bg-primary-light text-primary-strong rounded-xl hover:bg-primary-strong hover:text-white transition-colors"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}

            {packages.length < 3 && (
              <button
                type="button"
                onClick={() =>
                  setPackages((prev) => [
                    ...prev,
                    { name: "", price: 0, hours: 0, includes: [], isPopular: false, includeInput: "" },
                  ])
                }
                className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-border-strong text-sm font-semibold text-text-muted hover:border-primary-strong hover:bg-primary-wash hover:text-primary-strong"
              >
                <Plus className="h-4 w-4" />
                הוסיפו חבילה
              </button>
            )}

            {saveError && (
              <p role="alert" className="rounded-xl bg-danger-light border border-danger/30 px-3 py-2 text-sm text-danger">
                {saveError}
              </p>
            )}
            <Button fullWidth size="lg" isLoading={isLoading} onClick={handleSavePackages}>
              שמרו שינויים
            </Button>
          </div>
        )}

        {/* Logout — visible on all tabs */}
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 py-3 text-danger hover:text-danger font-semibold text-sm border-t border-border pt-6 mt-4"
        >
          <LogOut className="h-4 w-4" />
          התנתקות מהחשבון
        </button>
      </div>
      <Modal
        open={importConfirmOpen}
        onClose={() => setImportConfirmOpen(false)}
        title="ייבוא מדף נחיתה"
        size="sm"
      >
        <p className="text-sm text-text-main leading-relaxed">
          {importFile
            ? `הייבוא יחליף ${packages.filter((p) => p.id).length} חבילות קיימות. התמונות יישארו כמו שהן. להמשיך?`
            : `הייבוא יחליף ${photos.length} תמונות ו־${packages.filter((p) => p.id).length} חבילות קיימות. להמשיך?`}
        </p>
        <div className="mt-5 flex gap-3">
          <Button variant="secondary" fullWidth onClick={() => setImportConfirmOpen(false)}>
            ביטול
          </Button>
          <Button fullWidth onClick={() => handleImportLanding()}>
            כן, ייבאו
          </Button>
        </div>
      </Modal>
    </SupplierDashboardLayout>
  );
}
