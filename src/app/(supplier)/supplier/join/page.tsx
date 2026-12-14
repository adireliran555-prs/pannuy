"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Phone, User, Plus, X, Check, ChevronRight, Upload, ImagePlus } from "lucide-react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import OtpInput from "@/components/ui/OtpInput";
import StepProgress from "@/components/ui/StepProgress";
import { validateIsraeliPhone, cn } from "@/lib/utils";
import { CATEGORY_LABELS } from "@/lib/categories";
import TopEventsLogo from "@/components/common/TopEventsLogo";
import EventTypePicker from "@/components/common/EventTypePicker";
import { uploadToCloudinary, cloudinaryEnabled } from "@/lib/cloudinary";
import { SUPPLIER_AGREEMENT_URL } from "@/lib/legal";
import SupplierAgreementModal from "@/components/common/SupplierAgreementModal";

// Categories offered when joining — legacy categories (FLORIST, BRIDAL_SUITE) are excluded.
const JOIN_CATEGORIES = [
  "PHOTOGRAPHER",
  "VIDEOGRAPHER",
  "DJ",
  "CATERING",
  "VENUE",
  "HAIR_STYLIST",
  "MAKEUP_ARTIST",
  "PHOTO_BOOTH",
  "EVENT_PRODUCER",
] as const;

const STEPS = [
  { label: "פרטי קשר" },
  { label: "פרופיל" },
  { label: "תמונות" },
  { label: "חבילות" },
];

const ALL_COUNTRY = "כל הארץ";

const SERVICE_AREAS = [
  ALL_COUNTRY,
  "גוש דן",
  "תל אביב",
  "ירושלים",
  "חיפה",
  "הצפון",
  "הדרום",
  "השרון",
  "שפלה",
  "אילת",
  "מרכז",
];

interface Package {
  id: string;
  name: string;
  price: string;
  hours: string;
  includes: string[];
  isPopular: boolean;
}

const step1Schema = z.object({
  name: z.string().min(2, "שם חייב להכיל לפחות 2 תווים"),
  phone: z
    .string()
    .refine((v) => validateIsraeliPhone(v), "מספר חייב להתחיל ב־05 ולהכיל 10 ספרות"),
  email: z.string().email("כתובת מייל לא תקינה").optional().or(z.literal("")),
});

type Step1Data = z.infer<typeof step1Schema>;

export default function SupplierJoinPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [stage, setStage] = useState<"form" | "otp">("form");
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [coreSaved, setCoreSaved] = useState(false);
  const [agreementAccepted, setAgreementAccepted] = useState(false);
  const [agreementOpen, setAgreementOpen] = useState(false);

  // Step 2 state
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedAreas, setSelectedAreas] = useState<string[]>([]);
  const [selectedEventTypes, setSelectedEventTypes] = useState<string[]>(["wedding"]);
  const [bio, setBio] = useState("");
  const [step2Attempted, setStep2Attempted] = useState(false);

  // Step 3 state
  const [photos, setPhotos] = useState<{ url: string; publicId: string; imported?: boolean }[]>([]);
  // Packages already stored, so a retry never creates them twice.
  const [savedPackageIds, setSavedPackageIds] = useState<string[]>([]);

  // Landing-page import
  const [importUrl, setImportUrl] = useState("");
  const [importing, setImporting] = useState(false);
  // Site scanned on step 1; its photos are pulled in right after login.
  const [importedUrl, setImportedUrl] = useState("");
  const [importMsg, setImportMsg] = useState<string | null>(null);

  // Direct upload (Cloudinary)
  const [uploading, setUploading] = useState(false);
  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        if (photos.length >= 20) break;
        try {
          const { url, publicId } = await uploadToCloudinary(file);
          setPhotos((prev) => (prev.length < 20 ? [...prev, { url, publicId }] : prev));
        } catch {
          /* skip a failed file */
        }
      }
    } finally {
      setUploading(false);
    }
  };

  // "details": step 1, before login — fills every field we can find, no photos.
  // "photos": runs quietly once the phone is verified, for the same site.
  // "all": the import box on the photos step.
  const handleImportLanding = async (mode: "details" | "photos" | "all" = "all") => {
    const url = (mode === "photos" ? importedUrl : importUrl).trim();
    if (!url || importing) return;
    setImporting(true);
    if (mode !== "photos") setImportMsg(null);
    try {
      const res = await fetch("/api/supplier/import-landing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        if (mode !== "photos") setImportMsg(json.error ?? "לא הצלחנו לקרוא את האתר. אפשר למלא את הפרטים ידנית.");
        return;
      }
      if (mode === "photos") {
        const imported: { url: string; publicId: string }[] = json.data?.imageUploads ?? [];
        setPhotos((prev) => {
          const merged = [...prev];
          for (const item of imported) {
            if (merged.length >= 20) break;
            if (!merged.some((p) => p.url === item.url)) merged.push({ ...item, imported: true });
          }
          return merged;
        });
        if (imported.length > 0) setImportMsg(`ייבאנו ${imported.length} תמונות מהאתר שלכם`);
        return;
      }
      setImportedUrl(url);
      const contact: string[] = [];
      if (mode === "details") {
        const current = getValues();
        if (json.data?.name && !current.name) {
          setValue("name", json.data.name, { shouldValidate: true });
          contact.push("שם");
        }
        if (json.data?.phone && !current.phone && validateIsraeliPhone(json.data.phone)) {
          setValue("phone", json.data.phone, { shouldValidate: true });
          contact.push("טלפון");
        }
        if (json.data?.email && !current.email) {
          setValue("email", json.data.email, { shouldValidate: true });
          contact.push("מייל");
        }
      }
      if (json.data?.category && JOIN_CATEGORIES.includes(json.data.category)) {
        setSelectedCategory(json.data.category);
      }
      if (json.data?.bioHe) setBio(json.data.bioHe);
      if (Array.isArray(json.data?.serviceAreas) && json.data.serviceAreas.length > 0) {
        setSelectedAreas(json.data.serviceAreas.filter((area: string) => SERVICE_AREAS.includes(area)));
      }
      if (Array.isArray(json.data?.supportedEventTypes) && json.data.supportedEventTypes.length > 0) {
        setSelectedEventTypes(json.data.supportedEventTypes);
      }
      if (Array.isArray(json.data?.packages) && json.data.packages.length > 0) {
        setPackages((prev) => {
          // Drop the empty starter row so all imported packages fit.
          const next = prev.filter((p) => p.name.trim() || p.price.trim());
          for (const pkg of json.data.packages) {
            if (next.length >= 3) break;
            if (next.some((p) => p.name === pkg.nameHe)) continue;
            next.push({
              id: String(Date.now() + next.length),
              name: pkg.nameHe,
              price: String(pkg.price),
              hours: pkg.hours ? String(pkg.hours) : "",
              includes: pkg.includes ?? [],
              isPopular: Boolean(pkg.isPopular),
            });
          }
          return next;
        });
      }
      const imgs: { url: string; publicId: string }[] = Array.isArray(json.data?.imageUploads)
        ? json.data.imageUploads.map((u: { url: string; publicId: string }) => ({ url: u.url, publicId: u.publicId }))
        : (json.data?.images ?? []).map((u: string) => ({ url: u, publicId: "" }));
      setPhotos((prev) => {
        const merged = [...prev];
        for (const item of imgs) {
          if (merged.length >= 20) break;
          if (!merged.some((p) => p.url === item.url)) merged.push({ ...item, imported: true });
        }
        return merged;
      });
      const found = json.data?.name ? ` · נמצא: ${json.data.name}` : "";
      const fields = [
        ...contact,
        json.data?.category ? "תחום" : null,
        json.data?.bioHe ? "תיאור" : null,
        json.data?.serviceAreas?.length ? "אזורי שירות" : null,
        json.data?.packages?.length ? "חבילות" : null,
      ].filter(Boolean);
      if (mode === "details") {
        setImportMsg(
          fields.length > 0
            ? `מצאנו ומילאנו: ${fields.join(", ")}. ${json.data?.imagesPending ? "התמונות ייובאו אחרי אימות הטלפון. " : ""}בדקו את הפרטים והשלימו ידנית מה שחסר.`
            : "לא מצאנו פרטים באתר הזה. אפשר למלא ידנית."
        );
        return;
      }
      setImportMsg(
        imgs.length > 0
          ? `נוספו ${imgs.length} תמונות${fields.length ? ` · מולאו ${fields.join(", ")}` : ""}${found}`
          : `לא נמצאו תמונות חדשות${fields.length ? ` · מולאו ${fields.join(", ")}` : ""}${found}`
      );
    } catch {
      if (mode !== "photos") setImportMsg("הייבוא נכשל, נסו שוב או מלאו ידנית");
    } finally {
      setImporting(false);
    }
  };

  // Step 4 state
  const [packages, setPackages] = useState<Package[]>([
    { id: "1", name: "", price: "", hours: "", includes: [], isPopular: false },
  ]);
  const [includeInput, setIncludeInput] = useState<Record<string, string>>({});

  const {
    register,
    handleSubmit,
    getValues,
    setValue,
    formState: { errors },
  } = useForm<Step1Data>({
    resolver: zodResolver(step1Schema),
  });

  // Step 1 submit opens the agreement modal; the OTP is sent only after acceptance.
  const onStep1Submit = async () => {
    setAgreementOpen(true);
  };

  const handleAgreementAccept = async () => {
    const data = getValues();
    setAgreementAccepted(true);
    setIsLoading(true);
    try {
      const res = await fetch("/api/supplier/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: data.phone }),
      });
      const json = await res.json();
      if (!res.ok) {
        setOtpError(json.error ?? "שגיאה בשליחת קוד");
        setAgreementOpen(false);
        return;
      }
      setAgreementOpen(false);
      if (json.skipOtp) {
        await handleOtpChange("000000", true);
        return;
      }
      setStage("otp");
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpChange = async (value: string, accepted = agreementAccepted) => {
    setOtp(value);
    setOtpError("");
    if (value.length === 6) {
      setIsLoading(true);
      try {
        const { name, phone, email } = getValues();
        const res = await fetch("/api/supplier/auth/verify-otp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            phone,
            otp: value,
            name,
            ...(email ? { email } : {}),
            agreementAccepted: accepted,
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          setOtpError(json.error ?? "קוד שגוי. נסו שנית.");
          setOtp("");
          return;
        }
        setStep(2);
        setStage("form");
        setOtp("");
        // Now that a session exists, pull the photos from the site scanned on step 1.
        if (importedUrl && photos.length === 0) void handleImportLanding("photos");
      } finally {
        setIsLoading(false);
      }
    }
  };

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

  const removePhoto = (idx: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== idx));
  };

  const addPackage = () => {
    if (packages.length < 3) {
      setPackages((prev) => [
        ...prev,
        { id: Date.now().toString(), name: "", price: "", hours: "", includes: [], isPopular: false },
      ]);
    }
  };

  const updatePackage = (id: string, key: keyof Package, value: string | boolean | string[]) => {
    setPackages((prev) => prev.map((p) => (p.id === id ? { ...p, [key]: value } : p)));
  };

  const addInclude = (pkgId: string) => {
    const text = (includeInput[pkgId] || "").trim();
    if (text) {
      setPackages((prev) =>
        prev.map((p) =>
          p.id === pkgId ? { ...p, includes: [...p.includes, text] } : p
        )
      );
      setIncludeInput((prev) => ({ ...prev, [pkgId]: "" }));
    }
  };

  const removeInclude = (pkgId: string, idx: number) => {
    setPackages((prev) =>
      prev.map((p) =>
        p.id === pkgId
          ? { ...p, includes: p.includes.filter((_, i) => i !== idx) }
          : p
      )
    );
  };

  const PARTIAL_SAVE_ERROR =
    "חלק מהפרטים לא נשמרו. נסו שוב או עדכנו אותם מהפרופיל.";

  const handleFinalSubmit = async () => {
    setIsLoading(true);
    setSubmitError(null);
    let failed = false;
    let failReason: string | null = null;
    let lastCode: string | null = null;
    const safePost = async (url: string, body: unknown, method = "POST") => {
      lastCode = null;
      try {
        const res = await fetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        if (!res.ok) {
          const json = await res.json().catch(() => null);
          lastCode = json?.code ?? null;
          // A photo showing a phone number is dropped, not a failed signup.
          if (lastCode !== "PHONE_IN_IMAGE") {
            failed = true;
            failReason = failReason ?? json?.error ?? null;
          }
        }
        return res.ok;
      } catch {
        failed = true;
        return false;
      }
    };

    const half = packages.find((p) => Boolean(p.name.trim()) !== Boolean(p.price.trim()));
    if (half) {
      setSubmitError(`לחבילה ״${half.name.trim() || "ללא שם"}״ חסר ${half.name.trim() ? "מחיר" : "שם"}. השלימו או מחקו אותה.`);
      setIsLoading(false);
      return;
    }
    try {
      // Core: the supplier profile itself. Without it we don't move on.
      const coreOk =
        coreSaved ||
        (await safePost(
          "/api/supplier/profile",
          {
            category: selectedCategory || undefined,
            serviceAreas: selectedAreas.length > 0 ? selectedAreas : undefined,
            supportedEventTypes:
              selectedEventTypes.length > 0 ? selectedEventTypes : undefined,
            bioHe: bio || undefined,
          },
          "PATCH"
        ));
      if (!coreOk) {
        setSubmitError(PARTIAL_SAVE_ERROR);
        return;
      }
      setCoreSaved(true);

      const savedPackages: string[] = [];
      for (const pkg of packages) {
        if (savedPackageIds.includes(pkg.id)) continue;
        const price = Math.round(Number(pkg.price.replace(/[,₪\s]/g, "")));
        if (pkg.name.trim() && pkg.price.trim()) {
          // Text typed in "כולל" but not added with + still counts.
          const pending = (includeInput[pkg.id] || "").trim();
          const ok = await safePost("/api/supplier/packages", {
            nameHe: pkg.name.trim(),
            price,
            hours: Math.round(Number(pkg.hours)) || undefined,
            includes: pending ? [...pkg.includes, pending] : pkg.includes,
            isPopular: pkg.isPopular,
          });
          if (ok) savedPackages.push(pkg.id);
        }
      }
      // Don't re-create packages that already made it on a retry.
      if (savedPackages.length > 0) setSavedPackageIds((prev) => [...prev, ...savedPackages]);

      const donePhotos: string[] = [];
      let rejectedPhotos = 0;
      for (const [idx, photo] of photos.entries()) {
        const ok = await safePost("/api/supplier/photos", {
          url: photo.url,
          publicId: photo.publicId || `join-${Date.now()}-${idx}`,
          type: idx === 0 ? "COVER" : idx === 1 ? "PROFILE" : "PORTFOLIO",
          sortOrder: idx,
          imported: photo.imported === true,
        });
        if (ok) donePhotos.push(photo.url);
        else if (lastCode === "PHONE_IN_IMAGE") {
          rejectedPhotos++;
          donePhotos.push(photo.url);
        }
      }
      if (donePhotos.length > 0) {
        setPhotos((prev) => prev.filter((p) => !donePhotos.includes(p.url)));
      }

      if (failed) {
        // Core profile exists — surface the partial failure and let the
        // supplier retry or continue to the dashboard.
        setSubmitError(failReason ? `${PARTIAL_SAVE_ERROR} (${failReason})` : PARTIAL_SAVE_ERROR);
        return;
      }
      if (rejectedPhotos > 0) {
        setSubmitError(
          `הפרופיל, החבילות ושאר התמונות נשמרו. ${rejectedPhotos === 1 ? "תמונה אחת לא נוספה" : `${rejectedPhotos} תמונות לא נוספו`} כי מופיע בהן מספר טלפון.`
        );
        return;
      }

      router.push("/supplier/dashboard");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden py-8 px-4">
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(120%_60%_at_85%_0%,#F3E4D0_0%,transparent_60%)]" />
      <div className="relative max-w-lg mx-auto">
        {/* Logo */}
        <div className="rise text-center mb-8">
          <TopEventsLogo href="/" size="lg" />
          <p className="text-text-muted text-sm mt-1">
            הצטרפו לקהילת הספקים
          </p>
        </div>

        {/* Step progress */}
        <div className="rise bg-white rounded-3xl border border-border shadow-[var(--shadow-card)] px-5 py-6 sm:px-8 mb-4" style={{ "--i": 1 } as React.CSSProperties}>
          <StepProgress steps={STEPS} currentStep={step} />
        </div>

        {/* Content */}
        <div className="rise bg-white rounded-3xl border border-border shadow-[var(--shadow-card-hover)] p-6 sm:p-8 space-y-6" style={{ "--i": 2 } as React.CSSProperties}>
          {/* ── Step 1: Contact ── */}
          {step === 1 && stage === "form" && (
            <>
              <div>
                <h1 className="text-2xl font-bold text-text-main">
                  פרטי קשר
                </h1>
                <p className="text-text-muted text-sm mt-1">
                  נתחיל עם הפרטים הבסיסיים
                </p>
              </div>
              {/* Import from an existing site: fills the whole signup */}
              <div className="space-y-2 rounded-xl border border-primary/30 bg-primary-light/40 p-4">
                <p className="text-sm font-semibold text-text-main">
                  יש לכם אתר או דף נחיתה? נמלא את הפרטים בשבילכם
                </p>
                <p className="text-xs text-text-muted">
                  הדביקו קישור ונסרוק ממנו שם, פרטי קשר, תיאור, אזורי שירות, חבילות ותמונות. מה
                  שלא נמצא תוכלו להוסיף ידנית.
                </p>
                <div className="flex gap-2">
                  <input
                    type="url"
                    inputMode="url"
                    aria-label="כתובת האתר או דף הנחיתה"
                    value={importUrl}
                    onChange={(e) => setImportUrl(e.target.value)}
                    onKeyDown={(e) =>
                      e.key === "Enter" && (e.preventDefault(), handleImportLanding("details"))
                    }
                    placeholder="https://your-site.com"
                    dir="ltr"
                    className="h-11 min-w-0 flex-1 rounded-xl border border-border px-4 text-base text-text-main focus:border-primary-strong focus:outline-none focus:ring-4 focus:ring-primary/15"
                  />
                  <Button
                    type="button"
                    onClick={() => handleImportLanding("details")}
                    isLoading={importing}
                    disabled={!importUrl.trim()}
                    size="md"
                    className="shrink-0"
                  >
                    סרקו
                  </Button>
                </div>
                {importing && (
                  <p className="text-xs text-text-muted">סורקים את האתר, זה לוקח כמה שניות…</p>
                )}
                {importMsg && !importing && (
                  <p role="status" className="text-xs font-semibold text-primary-dark">{importMsg}</p>
                )}
              </div>

              <form onSubmit={handleSubmit(onStep1Submit)} className="space-y-4">
                <Input
                  label="שם מלא"
                  placeholder="שם מלא"
                  error={errors.name?.message}
                  {...register("name")}
                />
                <Input
                  label="מספר טלפון"
                  placeholder="05X-XXXXXXX"
                  type="text"
                  inputMode="tel"
                  ltr
                  helperText="יישלח אליכם קוד אימות"
                  error={errors.phone?.message}
                  {...register("phone")}
                />
                <Input
                  label="מייל (לא חובה)"
                  placeholder="example@gmail.com"
                  type="email"
                  ltr
                  error={errors.email?.message}
                  {...register("email")}
                />
                <p className="text-xs text-text-muted">
                  בלחיצה על ״המשיכו״ יוצג{" "}
                  <Link href={SUPPLIER_AGREEMENT_URL} target="_blank" className="text-primary-strong underline">
                    הסכם ההתקשרות עם ספקים
                  </Link>, כולל טבלת העמלות והפיצויים המוסכמים, לאישור לפני סיום ההרשמה.
                </p>
                {otpError && stage === "form" && (
                  <p role="alert" className="text-danger text-xs font-medium">{otpError}</p>
                )}
                <Button type="submit" fullWidth size="lg" isLoading={isLoading}>
                  המשיכו
                </Button>
              </form>
            </>
          )}

          {step === 1 && stage === "otp" && (
            <>
              <div>
                <h1 className="text-2xl font-bold text-text-main">
                  אימות מספר טלפון
                </h1>
                <p className="text-text-muted text-sm mt-1">
                  שלחנו קוד למספר{" "}
                  <span dir="ltr" className="font-semibold">
                    {getValues("phone")}
                  </span>
                </p>
              </div>
              <div className="flex flex-col items-center gap-4 py-4">
                <OtpInput
                  value={otp}
                  onChange={handleOtpChange}
                  error={otpError}
                  disabled={isLoading}
                  autoFocus
                />
              </div>
              <Button
                variant="ghost"
                fullWidth
                onClick={() => { setStage("form"); setOtp(""); }}
              >
                שנו מספר טלפון
              </Button>
            </>
          )}

          {/* ── Step 2: Profile ── */}
          {step === 2 && (
            <>
              <div>
                <h1 className="text-2xl font-bold text-text-main">
                  הפרופיל שלי
                </h1>
                <p className="text-text-muted text-sm mt-1">
                  ספרו ללקוחות מי אתם
                </p>
              </div>

              <div className="space-y-5">
                {/* Category */}
                <div>
                  <label className="text-sm font-semibold text-text-main block mb-2">
                    תחום עיסוק
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {JOIN_CATEGORIES.map((id) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setSelectedCategory(id)}
                        className={cn(
                          "flex items-center gap-2 p-3 rounded-xl border-2 text-start text-sm font-semibold transition",
                          selectedCategory === id
                            ? "border-primary bg-primary-strong text-white"
                            : "border-border text-text-main hover:border-primary/40"
                        )}
                      >
                        {CATEGORY_LABELS[id]}
                      </button>
                    ))}
                  </div>
                </div>

                <EventTypePicker
                  value={selectedEventTypes}
                  onChange={setSelectedEventTypes}
                  label="סוגי אירועים שאתם מלווים"
                  hint="בחרו את כל סוגי האירועים שאתם מלווים"
                />

                {/* Service areas */}
                <div>
                  <label className="text-sm font-semibold text-text-main block mb-2">
                    אזורי שירות
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {SERVICE_AREAS.map((area) => (
                      <button
                        key={area}
                        type="button"
                        onClick={() => toggleArea(area)}
                        className={cn(
                          "flex items-center gap-1.5 px-3 py-2 rounded-full border-2 text-sm font-medium transition",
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

                {/* Bio */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-semibold text-text-main">
                      קצת עליי
                    </label>
                    <span className={cn("text-xs font-medium", bio.length > 950 ? "text-danger" : "text-text-muted")}>
                      {bio.length}/1000
                    </span>
                  </div>
                  <textarea
                    value={bio}
                    onChange={(e) => e.target.value.length <= 1000 && setBio(e.target.value)}
                    placeholder="ספרו ללקוחות מי אתם, מה הסגנון שלכם, וכמה ניסיון יש לכם…"
                    rows={5}
                    className={cn(
                      "w-full rounded-xl border px-4 py-3 text-base text-text-main placeholder:text-text-muted focus:outline-none focus:ring-2 resize-none",
                      step2Attempted && bio.length < 20
                        ? "border-danger/30 focus:border-danger/30 focus:ring-danger/15"
                        : "border-border focus:border-primary focus:ring-primary/20"
                    )}
                  />
                  {step2Attempted && bio.length < 20 && (
                    <p className="text-danger text-xs mt-1 font-medium">
                      {bio.length === 0
                        ? "חובה להוסיף תיאור עצמי"
                        : `התיאור קצר מדי, צריך לפחות 20 תווים (חסרים ${20 - bio.length})`}
                    </p>
                  )}
                </div>
              </div>

              {step2Attempted && selectedAreas.length === 0 && (
                <p className="text-danger text-xs -mt-3 font-medium">חובה לבחור לפחות אזור שירות אחד</p>
              )}

              {step2Attempted && selectedEventTypes.length === 0 && (
                <p className="text-danger text-xs -mt-3 font-medium">חובה לבחור לפחות סוג אירוע אחד</p>
              )}

              {step2Attempted && !selectedCategory && (
                <p className="text-danger text-xs -mt-3 font-medium">חובה לבחור תחום עיסוק</p>
              )}
              <Button
                fullWidth
                size="lg"
                onClick={() => {
                  setStep2Attempted(true);
                  if (
                    selectedCategory &&
                    selectedAreas.length > 0 &&
                    selectedEventTypes.length > 0 &&
                    bio.length >= 20
                  ) {
                    setStep(3);
                  }
                }}
              >
                המשיכו
              </Button>
            </>
          )}

          {/* ── Step 3: Photos ── */}
          {step === 3 && (
            <>
              <div>
                <h1 className="text-2xl font-bold text-text-main">
                  תמונות
                </h1>
                <p className="text-text-muted text-sm mt-1">
                  הוסיפו תמונות מתיק העבודות שלכם
                </p>
              </div>

              {/* Direct upload (when Cloudinary is configured) */}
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

              {/* Import from existing website / landing page */}
              <div className="p-4 bg-primary-light/40 border border-primary/30 rounded-xl space-y-2">
                <p className="text-sm font-semibold text-text-main">
                  יש לכם אתר או דף נחיתה? ייבאו ממנו תמונות
                </p>
                <p className="text-xs text-text-muted">
                  הדביקו קישור ונמשוך אוטומטית את התמונות והפרטים מהאתר שלכם.
                </p>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={importUrl}
                    onChange={(e) => setImportUrl(e.target.value)}
                    onKeyDown={(e) =>
                      e.key === "Enter" && (e.preventDefault(), handleImportLanding("all"))
                    }
                    placeholder="https://your-site.com"
                    dir="ltr"
                    className="min-w-0 flex-1 h-11 rounded-xl border border-border px-4 text-base text-text-main focus:outline-none focus:border-primary-strong focus:ring-4 focus:ring-primary/15"
                  />
                  <Button
                    onClick={() => handleImportLanding("all")}
                    isLoading={importing}
                    disabled={!importUrl.trim() || photos.length >= 20}
                    size="md"
                    className="shrink-0"
                  >
                    ייבאו
                  </Button>
                </div>
                {importMsg && (
                  <p className="text-xs font-semibold text-primary-dark">{importMsg}</p>
                )}
              </div>

              {/* Photo grid */}
              {photos.length > 0 && (
                <div className="grid grid-cols-3 gap-2">
                  {photos.map((photo, idx) => (
                    <div
                      key={idx}
                      className="relative aspect-square rounded-xl overflow-hidden bg-primary-wash group"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photo.url}
                        alt={`תמונה ${idx + 1}`}
                        className="w-full h-full object-cover"
                        onError={(e) => ((e.target as HTMLImageElement).src = "/placeholder-supplier.svg")}
                      />
                      <button
                        onClick={() => removePhoto(idx)}
                        className="absolute top-1 start-1 w-6 h-6 bg-danger text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {photos.length === 0 && (
                <div className="rounded-2xl border border-dashed border-border-strong bg-surface p-10 text-center text-text-muted">
                  <ImagePlus className="mx-auto mb-3 h-8 w-8 text-primary-strong" strokeWidth={1.5} aria-hidden />
                  <p className="font-medium">הוסיפו תמונות מתיק העבודות</p>
                  <p className="text-sm mt-1">עד 20 תמונות</p>
                </div>
              )}

              <div className="flex gap-3">
                <Button variant="secondary" onClick={() => setStep(2)} className="shrink-0">
                  <ChevronRight className="h-4 w-4" />
                </Button>
                <Button fullWidth size="lg" onClick={() => setStep(4)}>
                  המשיכו
                </Button>
              </div>

              <button
                onClick={() => setStep(4)}
                className="w-full text-center text-sm text-text-muted hover:text-primary-strong transition-colors"
              >
                דלגו לעת עתה
              </button>
            </>
          )}

          {/* ── Step 4: Packages ── */}
          {step === 4 && (
            <>
              <div>
                <h1 className="text-2xl font-bold text-text-main">
                  חבילות ומחירים
                </h1>
                <p className="text-text-muted text-sm mt-1">
                  הגדירו עד 3 חבילות
                </p>
              </div>

              <div className="space-y-6">
                {packages.map((pkg, pkgIdx) => (
                  <div
                    key={pkg.id}
                    className="relative space-y-4 rounded-2xl border border-border p-5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-text-muted">
                        חבילה {pkgIdx + 1}
                      </span>
                      <label className="flex items-center gap-2 text-sm font-medium text-text-muted cursor-pointer">
                        <input
                          type="checkbox"
                          checked={pkg.isPopular}
                          onChange={(e) => updatePackage(pkg.id, "isPopular", e.target.checked)}
                          className="rounded accent-primary"
                        />
                        הכי פופולרי
                      </label>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="col-span-2">
                        <Input
                          label="שם החבילה"
                          placeholder="למשל: חבילת פרימיום"
                          value={pkg.name}
                          onChange={(e) => updatePackage(pkg.id, "name", e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-semibold text-text-main block mb-1.5">
                          מחיר (₪)
                        </label>
                        <input
                          type="number"
                          placeholder="5000"
                          value={pkg.price}
                          onChange={(e) => updatePackage(pkg.id, "price", e.target.value)}
                          dir="ltr"
                          className="w-full h-12 rounded-xl border border-border px-4 text-base focus:outline-none focus:border-primary-strong focus:ring-4 focus:ring-primary/15"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-semibold text-text-main block mb-1.5">
                          שעות
                        </label>
                        <input
                          type="number"
                          placeholder="8"
                          value={pkg.hours}
                          onChange={(e) => updatePackage(pkg.id, "hours", e.target.value)}
                          dir="ltr"
                          className="w-full h-12 rounded-xl border border-border px-4 text-base focus:outline-none focus:border-primary-strong focus:ring-4 focus:ring-primary/15"
                        />
                      </div>
                    </div>

                    {/* Includes */}
                    <div>
                      <label className="text-sm font-semibold text-text-main block mb-2">
                        כולל
                      </label>
                      <div className="flex flex-wrap gap-2 mb-2">
                        {pkg.includes.map((item, i) => (
                          <span
                            key={i}
                            className="flex items-center gap-1.5 bg-primary-light text-primary-dark text-sm px-3 py-1 rounded-full font-medium"
                          >
                            {item}
                            <button onClick={() => removeInclude(pkg.id, i)}>
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="למשל: 500+ תמונות ערוכות"
                          value={includeInput[pkg.id] || ""}
                          onChange={(e) =>
                            setIncludeInput((prev) => ({ ...prev, [pkg.id]: e.target.value }))
                          }
                          onKeyDown={(e) =>
                            e.key === "Enter" && (e.preventDefault(), addInclude(pkg.id))
                          }
                          className="flex-1 h-12 rounded-xl border border-border px-4 text-base focus:outline-none focus:border-primary-strong focus:ring-4 focus:ring-primary/15"
                        />
                        <button
                          type="button"
                          onClick={() => addInclude(pkg.id)}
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
                    onClick={addPackage}
                    className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-border-strong text-sm font-semibold text-text-muted hover:border-primary-strong hover:bg-primary-wash hover:text-primary-strong"
                  >
                    <Plus className="h-4 w-4" />
                    הוסיפו חבילה
                  </button>
                )}
              </div>

              <div className="flex gap-3">
                <Button variant="secondary" onClick={() => setStep(3)} className="shrink-0">
                  <ChevronRight className="h-4 w-4" />
                </Button>
                <Button
                  fullWidth
                  size="lg"
                  isLoading={isLoading}
                  onClick={handleFinalSubmit}
                >
                  {coreSaved ? "המשיכו" : "שלחו לאישור"}
                </Button>
              </div>
              {submitError && (
                <div role="alert" className="rounded-xl bg-danger-light border border-danger/30 px-4 py-3 text-sm text-danger space-y-2">
                  <p>{submitError}</p>
                  {coreSaved && (
                    <button
                      type="button"
                      onClick={() => router.push("/supplier/dashboard")}
                      className="font-bold underline underline-offset-2"
                    >
                      המשיכו לפאנל
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
      <SupplierAgreementModal
        open={agreementOpen}
        onClose={() => setAgreementOpen(false)}
        onAccept={handleAgreementAccept}
        isLoading={isLoading}
      />
    </div>
  );
}