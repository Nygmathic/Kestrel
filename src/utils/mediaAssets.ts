export interface MediaAssetSet {
  stem: string;
  thumb?: string;
  card?: string;
  hero?: string;
  fallback?: string;
}

const MEDIA_MODULES = import.meta.glob<string>('../assets/media/*.{webp,jpg}', {
  eager: true,
  import: 'default',
});

const MEDIA_BY_STEM = new Map<string, MediaAssetSet>();

for (const [modulePath, assetUrl] of Object.entries(MEDIA_MODULES)) {
  const file = modulePath.split('/').pop() || '';
  const match = file.match(/^(.+)-(thumb|card|hero|fallback)\.(webp|jpg)$/);
  if (!match) continue;
  const [, stem, kind] = match;
  const entry = MEDIA_BY_STEM.get(stem) || { stem };
  if (kind === 'thumb') entry.thumb = assetUrl;
  else if (kind === 'card') entry.card = assetUrl;
  else if (kind === 'hero') entry.hero = assetUrl;
  else if (kind === 'fallback') entry.fallback = assetUrl;
  MEDIA_BY_STEM.set(stem, entry);
}

export function resolveMediaAsset(src?: string): MediaAssetSet | null {
  if (!src) return null;
  const trimmed = src.trim();
  if (
    !trimmed ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:')
  ) {
    return null;
  }

  const cleanPath = trimmed.split('?')[0].split('#')[0];
  const fileName = cleanPath.split('/').pop() || '';
  const stem = fileName
    .replace(/\.(webp|jpe?g|png|gif|avif)$/i, '')
    .replace(/-(thumb|card|hero|fallback)$/i, '');

  return MEDIA_BY_STEM.get(stem) || null;
}

export function resolveMediaFallback(src?: string): string | undefined {
  if (!src) return undefined;
  const asset = resolveMediaAsset(src);
  if (asset) {
    return asset.fallback || asset.card || asset.hero || asset.thumb;
  }
  return src;
}

export function compressImageFileToWebP(
  file: File,
  maxWidth = 1280,
  quality = 0.82
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type || file.type === 'image/svg+xml' || file.type === 'image/gif') {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') resolve(reader.result);
        else reject(new Error('Failed to read image file'));
      };
      reader.onerror = () => reject(new Error('Failed to read image file'));
      reader.readAsDataURL(file);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      try {
        const w0 = img.naturalWidth || 1280;
        const h0 = img.naturalHeight || 720;
        const scale = w0 > maxWidth ? maxWidth / w0 : 1;
        const width = Math.max(1, Math.round(w0 * scale));
        const height = Math.max(1, Math.round(h0 * scale));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          throw new Error('Canvas 2D unavailable');
        }
        ctx.drawImage(img, 0, 0, width, height);

        const webpDataUrl = canvas.toDataURL('image/webp', quality);
        if (webpDataUrl.startsWith('data:image/webp')) {
          resolve(webpDataUrl);
          return;
        }
        resolve(canvas.toDataURL('image/jpeg', quality));
      } catch {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') resolve(reader.result);
          else reject(new Error('Failed to read image file'));
        };
        reader.readAsDataURL(file);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') resolve(reader.result);
        else reject(new Error('Failed to read image file'));
      };
      reader.readAsDataURL(file);
    };

    img.src = objectUrl;
  });
}
