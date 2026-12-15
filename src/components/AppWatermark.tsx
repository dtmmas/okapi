type AppWatermarkProps = {
  imageData?: string | null;
};

/** Marca de agua centrada en toda la app (configurable en Configuración). */
export function AppWatermark({ imageData }: AppWatermarkProps) {
  if (!imageData?.startsWith('data:image/')) {
    return null;
  }

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0 bg-center bg-no-repeat opacity-[0.07] dark:opacity-[0.05]"
      style={{
        backgroundImage: `url(${JSON.stringify(imageData)})`,
        backgroundSize: 'min(75vw, 560px)',
      }}
    />
  );
}