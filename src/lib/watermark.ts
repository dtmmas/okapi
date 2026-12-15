/** Mosaico predeterminado (tenedores / cubiertos) cuando el tenant no sube imagen propia. */
const DEFAULT_WATERMARK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120" fill="none">
  <g stroke="#000" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M28 22v44M22 22v16a6 6 0 0 0 12 0V22M34 22v16a6 6 0 0 0-12 0"/>
    <path d="M28 66v26"/>
    <path d="M82 22v18c0 8-6 14-14 14s-14-6-14-14V22M68 54v38"/>
    <circle cx="90" cy="86" r="5" fill="#000" stroke="none" opacity="0.35"/>
    <circle cx="36" cy="98" r="4" fill="#000" stroke="none" opacity="0.25"/>
  </g>
</svg>`;

export const DEFAULT_WATERMARK_DATA = `data:image/svg+xml,${encodeURIComponent(DEFAULT_WATERMARK_SVG)}`;

export const WATERMARK_MOSAIC_TILE_SIZE = 'min(11vw, 112px) min(11vw, 112px)';
export const WATERMARK_PREVIEW_TILE_SIZE = '56px 56px';

/** Contorno negro en modo claro; blanco en modo oscuro (vía invert). */
export const WATERMARK_THEME_FILTER_CLASS = 'brightness-0 opacity-[0.08] dark:invert dark:opacity-[0.1]';

export function resolveWatermarkImageData(imageData?: string | null) {
  if (imageData?.startsWith('data:image/')) {
    return imageData;
  }
  return DEFAULT_WATERMARK_DATA;
}

export function isCustomWatermark(imageData?: string | null) {
  return Boolean(imageData?.startsWith('data:image/'));
}

export function watermarkMosaicBackgroundStyle(imageData: string, tileSize = WATERMARK_MOSAIC_TILE_SIZE) {
  return {
    backgroundImage: `url(${JSON.stringify(imageData)})`,
    backgroundRepeat: 'repeat' as const,
    backgroundSize: tileSize,
    backgroundPosition: 'center' as const,
  };
}