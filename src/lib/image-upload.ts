/**
 * Client-side image preparation for uploads.
 *
 * Phone cameras produce multi-megabyte photos (often HEIC), while the Storage
 * buckets only accept small JPEG/PNG/WebP files. Decoding and re-encoding the
 * picture in the browser makes every gallery photo upload reliably, regardless
 * of its original format or size.
 */

type ResizeOptions = {
  /** Longest output side in pixels. */
  maxSize: number;
  /** Center-crop to a square (used for avatars). */
  square?: boolean;
  /** JPEG quality between 0 and 1. */
  quality?: number;
};

type DecodedImage = {
  source: CanvasImageSource;
  width: number;
  height: number;
  release: () => void;
};

async function decodeImage(file: File): Promise<DecodedImage> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        release: () => bitmap.close(),
      };
    } catch {
      // Fall through to <img> decoding for browsers with partial support.
    }
  }

  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("decode-failed"));
      img.src = url;
    });

    return {
      source: image,
      width: image.naturalWidth,
      height: image.naturalHeight,
      release: () => URL.revokeObjectURL(url),
    };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

/** Decodes `file`, crops/resizes it and returns a compact JPEG Blob. */
export async function prepareImageForUpload(file: File, options: ResizeOptions): Promise<Blob> {
  const decoded = await decodeImage(file);

  try {
    if (!decoded.width || !decoded.height) throw new Error("empty-image");

    let sx = 0;
    let sy = 0;
    let sw = decoded.width;
    let sh = decoded.height;

    if (options.square) {
      const side = Math.min(sw, sh);
      sx = Math.floor((sw - side) / 2);
      sy = Math.floor((sh - side) / 2);
      sw = side;
      sh = side;
    }

    const scale = Math.min(1, options.maxSize / Math.max(sw, sh));
    const width = Math.max(1, Math.round(sw * scale));
    const height = Math.max(1, Math.round(sh * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");
    if (!context) throw new Error("canvas-unavailable");

    // JPEG has no alpha channel; fill with a neutral background first.
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
    context.imageSmoothingQuality = "high";
    context.drawImage(decoded.source, sx, sy, sw, sh, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, "image/jpeg", options.quality ?? 0.86);
    });
    if (!blob) throw new Error("encode-failed");
    return blob;
  } finally {
    decoded.release();
  }
}
