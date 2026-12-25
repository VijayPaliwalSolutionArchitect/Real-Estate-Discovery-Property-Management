/**
 * Client-Side Media Validation & EXIF GPS Metadata Stripper (MED-02).
 * Re-encodes uploaded images through an offscreen HTML5 Canvas so all EXIF,
 * GPS coordinates, and device serial tags are stripped before leaving the browser.
 */

export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_GALLERY_PHOTOS = 6;

export interface StrippedPhoto {
  id: string;
  fileName: string;
  originalBytes: number;
  strippedBytes: number;
  width: number;
  height: number;
  dataUrl: string;
}

export async function validateAndStripExif(file: File): Promise<StrippedPhoto> {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_TYPES)[number])) {
    throw new Error(`Unsupported format "${file.name}". Allowed: JPEG, PNG, WebP.`);
  }
  if (file.size > MAX_IMAGE_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(1);
    throw new Error(`"${file.name}" is ${mb} MB — maximum allowed size is 5 MB.`);
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Could not decode image "${file.name}".`));
      el.src = objectUrl;
    });

    const maxDim = 1280;
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Canvas 2D context unavailable for EXIF stripping.");
    }
    ctx.drawImage(img, 0, 0, width, height);

    // Exporting via canvas.toDataURL produces a clean bitmap with zero EXIF/GPS segments
    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    const strippedBytes = Math.round((dataUrl.length - "data:image/jpeg;base64,".length) * 0.75);

    return {
      id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      fileName: file.name,
      originalBytes: file.size,
      strippedBytes,
      width,
      height,
      dataUrl,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
