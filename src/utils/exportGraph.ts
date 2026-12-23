import {
  BW_DARK_THEME,
  BW_LIGHT_THEME,
  DARK_CHART_THEME,
  LIGHT_CHART_THEME,
  PASTEL_DARK_THEME,
  PASTEL_LIGHT_THEME,
  type ChartTheme,
  type PaletteId,
} from '../types/econ';
import { SVG_HEIGHT, SVG_WIDTH } from '../components/charts/ChartFrame';

function getThemePair(palette: PaletteId): [ChartTheme, ChartTheme] {
  if (palette === 'bw') return [BW_DARK_THEME, BW_LIGHT_THEME];
  if (palette === 'pastel') return [PASTEL_DARK_THEME, PASTEL_LIGHT_THEME];
  return [DARK_CHART_THEME, LIGHT_CHART_THEME];
}

/**
 * Produces a standalone, clean, light-mode SVG string
 * suitable for Word and PowerPoint even when UI is in dark mode.
 */
export function serializeCleanLightSvg(
  svgEl: SVGSVGElement,
  palette: PaletteId = 'academic',
  transparentBg = false
): string {
  const clone = svgEl.cloneNode(true) as SVGSVGElement;

  clone.querySelectorAll('[data-no-export="true"]').forEach((el) => el.remove());

  if (transparentBg) {
    clone.querySelectorAll('[data-chart-bg="true"]').forEach((el) => {
      el.setAttribute('fill', 'none');
    });
  }

  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(SVG_WIDTH));
  clone.setAttribute('height', String(SVG_HEIGHT));
  clone.setAttribute('viewBox', `0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`);

  let xml = new XMLSerializer().serializeToString(clone);

  const [darkTheme, lightTheme] = getThemePair(palette);
  const keys = Object.keys(darkTheme) as Array<keyof ChartTheme>;
  for (const key of keys) {
    if (key === 'isDark' || key === 'palette') continue;
    const darkVal = darkTheme[key];
    const lightVal = lightTheme[key];
    if (typeof darkVal === 'string' && typeof lightVal === 'string' && darkVal !== lightVal) {
      xml = xml.split(darkVal).join(lightVal);
    }
  }

  return xml;
}

export async function svgToHighResPngDataUrl(
  svgEl: SVGSVGElement,
  scale = 3,
  palette: PaletteId = 'academic',
  transparentBg = false
): Promise<string> {
  const svgString = serializeCleanLightSvg(svgEl, palette, transparentBg);
  const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = (err) => reject(err);
      image.src = url;
    });

    const canvas = document.createElement('canvas');
    canvas.width = SVG_WIDTH * scale;
    canvas.height = SVG_HEIGHT * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');

    if (!transparentBg) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    ctx.scale(scale, scale);
    ctx.drawImage(img, 0, 0, SVG_WIDTH, SVG_HEIGHT);

    return canvas.toDataURL('image/png', 1.0);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadCleanSvg(
  svgEl: SVGSVGElement,
  filename: string,
  palette: PaletteId = 'academic',
  transparentBg = false
) {
  const xml = serializeCleanLightSvg(svgEl, palette, transparentBg);
  const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
  triggerBlobDownload(blob, filename);
}

export async function downloadHighResPng(
  svgEl: SVGSVGElement,
  filename: string,
  palette: PaletteId = 'academic',
  transparentBg = false
) {
  const dataUrl = await svgToHighResPngDataUrl(svgEl, 3, palette, transparentBg);
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  triggerBlobDownload(blob, filename);
}
