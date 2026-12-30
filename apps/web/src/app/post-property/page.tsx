"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ShieldAlert, CheckCircle2, Sparkles, ArrowRight, Loader2, ShieldCheck, UploadCloud, Trash2, Lock } from "lucide-react";
import { evaluateFairHousingCopy, type AreaBasis, type ListingIntent } from "@/lib/domain";
import { FuturisticFieldError } from "@/components/FuturisticFieldError";
import { MAX_GALLERY_PHOTOS, validateAndStripExif, type StrippedPhoto } from "@/lib/exif-stripper";

type FieldKey = "price" | "areaSqFt" | "city" | "locality" | "title" | "description";

/**
 * Post Property Wizard (MKT-08, LST-03, TRUST-05).
 * Uses `noValidate` with futuristic holographic field validation instead of legacy browser tooltips,
 * enforces explicit AreaBasis, and runs real-time Fair-Housing copy validation before submission.
 */
export default function PostPropertyPage() {
  const [intent, setIntent] = useState<ListingIntent>("RENT");
  const [areaBasis, setAreaBasis] = useState<AreaBasis>("CARPET");
  const [areaSqFt, setAreaSqFt] = useState("1150");
  const [price, setPrice] = useState("42000");
  const [city, setCity] = useState("Bengaluru");
  const [locality, setLocality] = useState("Indiranagar");
  const [bedrooms, setBedrooms] = useState("2");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [photos, setPhotos] = useState<StrippedPhoto[]>([]);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [errorReasons, setErrorReasons] = useState<string[]>([]);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldKey, string>>>({});

  const fairHousingCheck = evaluateFairHousingCopy(title, description);

  function validateForm(): Partial<Record<FieldKey, string>> {
    const errors: Partial<Record<FieldKey, string>> = {};
    const numPrice = Number(price);
    const numArea = Number(areaSqFt);

    if (!price.trim() || !Number.isFinite(numPrice) || numPrice <= 0) {
      errors.price = "Required: Enter a valid positive price amount.";
    }
    if (!areaSqFt.trim() || !Number.isFinite(numArea) || numArea <= 0) {
      errors.areaSqFt = "Required: Enter a valid area in sq.ft.";
    }
    if (!city.trim()) {
      errors.city = "Required: Specify the city for location indexing.";
    }
    if (!locality.trim()) {
      errors.locality = "Required: Specify the neighborhood or micro-market.";
    }
    if (!title.trim()) {
      errors.title = "Required: Enter a clear listing headline to attract verified buyers/tenants.";
    } else if (title.trim().length < 6) {
      errors.title = "Headline is too short — use at least 6 characters.";
    }
    if (!description.trim()) {
      errors.description = "Required: Describe floor, facing, parking, water supply, and nearby transit.";
    } else if (description.trim().length < 15) {
      errors.description = "Please add at least 15 characters so verification ops can audit the listing.";
    }

    return errors;
  }

  function clearFieldError(key: FieldKey) {
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  }

  async function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setMediaError(null);
    const remaining = MAX_GALLERY_PHOTOS - photos.length;
    if (remaining <= 0) {
      setMediaError(`Maximum ${MAX_GALLERY_PHOTOS} photos allowed per listing.`);
      return;
    }

    const incoming = Array.from(fileList).slice(0, remaining);
    const processed: StrippedPhoto[] = [];
    for (const file of incoming) {
      try {
        processed.push(await validateAndStripExif(file));
      } catch (err) {
        setMediaError(err instanceof Error ? err.message : "Invalid image file.");
      }
    }
    if (processed.length > 0) {
      setPhotos((prev) => [...prev, ...processed]);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitMessage(null);
    setSubmittedId(null);
    setErrorReasons([]);

    const clientErrors = validateForm();
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      const firstKey = Object.keys(clientErrors)[0] as FieldKey;
      const elMap: Record<FieldKey, string> = {
        price: "post-price",
        areaSqFt: "post-area",
        city: "post-city",
        locality: "post-locality",
        title: "post-title",
        description: "post-desc",
      };
      document.getElementById(elMap[firstKey])?.focus();
      return;
    }

    if (!fairHousingCheck.allowed) {
      setErrorReasons(fairHousingCheck.reasons);
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/bff/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          intent,
          areaBasis,
          areaSqFt: Number(areaSqFt),
          priceAmount: Number(price),
          city: city.trim(),
          locality: locality.trim(),
          bedrooms: Number(bedrooms),
          title: title.trim(),
          description: description.trim(),
          imageUrl: photos[0]?.dataUrl,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (data.fieldErrors) {
          setFieldErrors(data.fieldErrors);
        }
        setErrorReasons(data.reasons ?? [data.detail ?? "Submission failed"]);
        return;
      }

      setSubmittedId(data.id);
      setSubmitMessage(`Submitted (${data.id}) — Status: ${data.status}. Added to live catalog for verification.`);
      setTitle("");
      setDescription("");
      setPhotos([]);
      setFieldErrors({});
    } catch {
      setErrorReasons(["Network error while contacting listing service. Please retry."]);
    } finally {
      setIsSubmitting(false);
    }
  }

  const inputBase =
    "mt-1.5 h-11 w-full rounded-xl border bg-[var(--surface-base)] px-3.5 text-sm text-[var(--text-primary)] outline-none transition-all duration-200 focus:ring-2";
  const normalBorder =
    "border-[var(--border-subtle)] focus:border-[var(--brand-primary)] focus:ring-[var(--brand-primary)]/25";
  const errorBorder =
    "border-rose-500/80 ring-2 ring-rose-500/20 shadow-[0_0_20px_-4px_rgba(244,63,94,0.35)] focus:border-rose-400 focus:ring-rose-500/30";

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="glass-card relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-6 shadow-xl sm:p-8"
      >
        <div className="pointer-events-none absolute -right-24 -top-24 h-56 w-56 rounded-full bg-[var(--brand-primary)]/10 blur-3xl" />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--brand-primary)]/30 bg-[var(--brand-primary)]/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--brand-primary)]">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Trust-Verified Wizard · No Login Required
            </div>
            <h1 className="mt-2 font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
              Post a Property
            </h1>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Listings undergo RERA area-basis checks and Fair-Housing screening before going live.
            </p>
          </div>
          <div className="flex items-center gap-1.5 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-300">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            TRUST-05 Guard Active
          </div>
        </div>

        <form noValidate onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="post-intent" className="block text-sm font-medium text-[var(--text-primary)]">
                Listing Intent
              </label>
              <select
                id="post-intent"
                value={intent}
                onChange={(e) => setIntent(e.target.value as ListingIntent)}
                className={`${inputBase} ${normalBorder}`}
              >
                <option value="RENT">Rent</option>
                <option value="SALE">Sale</option>
                <option value="LEASE_COMMERCIAL">Commercial Lease</option>
                <option value="PG">PG</option>
              </select>
            </div>

            <div>
              <label htmlFor="post-price" className="block text-sm font-medium text-[var(--text-primary)]">
                Price (INR)
              </label>
              <input
                id="post-price"
                type="number"
                min={1}
                value={price}
                onChange={(e) => {
                  setPrice(e.target.value);
                  clearFieldError("price");
                }}
                aria-invalid={Boolean(fieldErrors.price)}
                className={`${inputBase} font-mono-tabular ${fieldErrors.price ? errorBorder : normalBorder}`}
              />
              <FuturisticFieldError message={fieldErrors.price} id="err-price" />
            </div>

            <div>
              <label htmlFor="post-bedrooms" className="block text-sm font-medium text-[var(--text-primary)]">
                Configuration (BHK)
              </label>
              <select
                id="post-bedrooms"
                value={bedrooms}
                onChange={(e) => setBedrooms(e.target.value)}
                className={`${inputBase} ${normalBorder}`}
              >
                <option value="1">1 BHK / Studio</option>
                <option value="2">2 BHK</option>
                <option value="3">3 BHK</option>
                <option value="4">4+ BHK / Villa</option>
                <option value="0">Commercial / Plot</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="post-city" className="block text-sm font-medium text-[var(--text-primary)]">
                City
              </label>
              <input
                id="post-city"
                type="text"
                value={city}
                onChange={(e) => {
                  setCity(e.target.value);
                  clearFieldError("city");
                }}
                placeholder="e.g. Bengaluru, Dubai, Mumbai"
                aria-invalid={Boolean(fieldErrors.city)}
                className={`${inputBase} ${fieldErrors.city ? errorBorder : normalBorder}`}
              />
              <FuturisticFieldError message={fieldErrors.city} id="err-city" />
            </div>

            <div>
              <label htmlFor="post-locality" className="block text-sm font-medium text-[var(--text-primary)]">
                Locality / Micro-Market
              </label>
              <input
                id="post-locality"
                type="text"
                value={locality}
                onChange={(e) => {
                  setLocality(e.target.value);
                  clearFieldError("locality");
                }}
                placeholder="e.g. Indiranagar, Dubai Marina"
                aria-invalid={Boolean(fieldErrors.locality)}
                className={`${inputBase} ${fieldErrors.locality ? errorBorder : normalBorder}`}
              />
              <FuturisticFieldError message={fieldErrors.locality} id="err-locality" />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="post-area" className="block text-sm font-medium text-[var(--text-primary)]">
                Area (sq.ft)
              </label>
              <input
                id="post-area"
                type="number"
                min={1}
                value={areaSqFt}
                onChange={(e) => {
                  setAreaSqFt(e.target.value);
                  clearFieldError("areaSqFt");
                }}
                aria-invalid={Boolean(fieldErrors.areaSqFt)}
                className={`${inputBase} font-mono-tabular ${fieldErrors.areaSqFt ? errorBorder : normalBorder}`}
              />
              <FuturisticFieldError message={fieldErrors.areaSqFt} id="err-area" />
            </div>

            <div>
              <label htmlFor="post-basis" className="block text-sm font-medium text-[var(--text-primary)]">
                Area Basis (Required · §5.4)
              </label>
              <select
                id="post-basis"
                value={areaBasis}
                onChange={(e) => setAreaBasis(e.target.value as AreaBasis)}
                className={`${inputBase} ${normalBorder}`}
              >
                <option value="CARPET">Carpet Area (RERA)</option>
                <option value="BUILT_UP">Built-up Area</option>
                <option value="SUPER_BUILT_UP">Super Built-up Area</option>
                <option value="PLOT">Plot Area</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="post-title" className="block text-sm font-medium text-[var(--text-primary)]">
              Listing Headline
            </label>
            <input
              id="post-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                clearFieldError("title");
              }}
              placeholder="e.g. Well-ventilated 2 BHK near Indiranagar Metro"
              aria-invalid={Boolean(fieldErrors.title)}
              className={`${inputBase} ${fieldErrors.title ? errorBorder : normalBorder}`}
            />
            <FuturisticFieldError message={fieldErrors.title} id="err-title" />
          </div>

          <div>
            <label htmlFor="post-desc" className="block text-sm font-medium text-[var(--text-primary)]">
              Description
            </label>
            <textarea
              id="post-desc"
              rows={4}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                clearFieldError("description");
              }}
              placeholder="Describe floor, facing, parking, water supply, and nearby transit..."
              aria-invalid={Boolean(fieldErrors.description)}
              className={`mt-1.5 w-full rounded-xl border bg-[var(--surface-base)] p-3.5 text-sm text-[var(--text-primary)] outline-none transition-all duration-200 focus:ring-2 ${
                fieldErrors.description ? errorBorder : normalBorder
              }`}
            />
            <FuturisticFieldError message={fieldErrors.description} id="err-description" />
          </div>

          {/* Photo Upload Dropzone with Client-Side EXIF GPS Stripping (MED-02) */}
          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="post-photos" className="block text-sm font-medium text-[var(--text-primary)]">
                Property Photos (EXIF GPS Auto-Stripped)
              </label>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent-teal)]">
                <Lock className="h-3 w-3" aria-hidden="true" />
                {photos.length}/{MAX_GALLERY_PHOTOS} · JPEG/PNG/WebP ≤ 5 MB
              </span>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                handleFiles(e.dataTransfer.files);
              }}
              className={`mt-1.5 flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-5 text-center transition ${
                isDragging
                  ? "border-[var(--brand-primary)] bg-[var(--brand-primary)]/10"
                  : "border-[var(--border-subtle)] bg-[var(--surface-base)] hover:border-[var(--brand-primary)]/60"
              }`}
            >
              <UploadCloud className="h-6 w-6 text-[var(--brand-primary)]" aria-hidden="true" />
              <p className="mt-2 text-xs font-medium text-[var(--text-primary)]">
                Drag &amp; drop property photos here, or{" "}
                <label htmlFor="post-photos" className="cursor-pointer font-semibold text-[var(--brand-primary)] underline underline-offset-2">
                  browse files
                </label>
              </p>
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                Canvas re-encoding removes GPS coordinates &amp; device EXIF tags before upload.
              </p>
              <input
                id="post-photos"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={(e) => handleFiles(e.target.files)}
                className="sr-only"
              />
            </div>

            <FuturisticFieldError message={mediaError} id="err-media" />

            {photos.length > 0 && (
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {photos.map((photo) => (
                  <div
                    key={photo.id}
                    className="group relative overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-base)]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.dataUrl}
                      alt={photo.fileName}
                      className="h-24 w-full object-cover"
                    />
                    <div className="flex items-center justify-between gap-1 px-2 py-1.5 text-[10px] text-[var(--text-muted)]">
                      <span className="truncate font-mono-tabular">
                        {photo.width}×{photo.height} · EXIF Stripped
                      </span>
                      <button
                        type="button"
                        onClick={() => setPhotos((prev) => prev.filter((p) => p.id !== photo.id))}
                        aria-label={`Remove ${photo.fileName}`}
                        className="cursor-pointer rounded p-0.5 text-[var(--text-muted)] hover:text-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {(!fairHousingCheck.allowed || errorReasons.length > 0) && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-sm text-rose-600 dark:text-rose-200"
            >
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" aria-hidden="true" />
              <div>
                <p className="font-semibold">
                  {!fairHousingCheck.allowed ? "Fair-Housing Policy Block (TRUST-05)" : "Submission Check"}
                </p>
                <ul className="mt-1 list-disc pl-4 text-xs">
                  {(errorReasons.length > 0 ? errorReasons : fairHousingCheck.reasons).map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {submitMessage && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              role="status"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4 text-sm font-medium text-emerald-700 dark:text-emerald-200"
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" aria-hidden="true" />
                <span>{submitMessage}</span>
              </div>
              <div className="flex items-center gap-2">
                {submittedId && (
                  <Link
                    href={`/listings/${submittedId}`}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500"
                  >
                    View Listing <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
                <Link
                  href="/admin/verification"
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 px-3 py-1.5 text-xs font-semibold transition hover:bg-emerald-500/15"
                >
                  Verification Queue
                </Link>
              </div>
            </motion.div>
          )}

          <button
            type="submit"
            disabled={isSubmitting || !fairHousingCheck.allowed}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[var(--brand-primary)] to-cyan-500 px-4 text-sm font-semibold text-white shadow-lg shadow-[var(--brand-primary)]/25 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Submitting for Verification...
              </>
            ) : (
              "Submit for Verification"
            )}
          </button>
        </form>
      </motion.div>
      </div>
    </div>
  );
}
