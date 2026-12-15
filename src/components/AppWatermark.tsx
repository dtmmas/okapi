import {
  resolveWatermarkImageData,
  WATERMARK_MOSAIC_TILE_SIZE,
  WATERMARK_THEME_FILTER_CLASS,
  watermarkMosaicBackgroundStyle,
} from '@/lib/watermark';

type AppWatermarkProps = {
  imageData?: string | null;
};

/** Marca de agua en mosaico en toda la ventana (personalizable en Configuración). */
export function AppWatermark({ imageData }: AppWatermarkProps) {
  const resolved = resolveWatermarkImageData(imageData);

  return (
    <div
      aria-hidden
      className={`pointer-events-none fixed inset-0 z-0 ${WATERMARK_THEME_FILTER_CLASS}`}
      style={watermarkMosaicBackgroundStyle(resolved, WATERMARK_MOSAIC_TILE_SIZE)}
    />
  );
}