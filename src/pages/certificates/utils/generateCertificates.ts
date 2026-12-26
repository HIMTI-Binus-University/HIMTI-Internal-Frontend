import { FabricImage, Shadow, StaticCanvas, Textbox } from "fabric";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import jsPDF from "jspdf";
import type { CertificateTemplate, NameEntry, TextSettings } from "../types";
import {
  createCanvasMeasure,
  ensureFontReady,
  fitName,
  getBoxWidth,
  type FitResult,
} from "./fitName";
import { findChangedArea } from "./changedArea";
import { encodeOpaquePng, storeOpaquePngs } from "./opaquePng";

export type CertificateFormat = "png-zip" | "pdf-zip" | "pdf-multi";

interface GenerateOptions {
  template: CertificateTemplate;
  names: NameEntry[];
  textSettings: TextSettings;
  format: CertificateFormat;
  onProgress?: (current: number, total: number) => void;
}

const loadImageElement = (url: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Failed to load template image"));
    image.src = url;
  });

// Let the browser paint progress and handle input between certificates, so
// large batches do not freeze the tab.
const yieldToBrowser = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/** Draws one certificate, or the template alone when there is no name to draw. */
const createCertificateCanvas = (
  template: CertificateTemplate,
  templateImage: HTMLImageElement,
  fit: FitResult | null,
  textSettings: TextSettings,
): StaticCanvas => {
  const canvas = new StaticCanvas(undefined, {
    width: template.width,
    height: template.height,
    backgroundColor: "#ffffff",
    // Certificates are always exported at the template's own size, so the
    // larger buffer for high-density (phone) screens is only wasted memory.
    enableRetinaScaling: false,
    renderOnAddRemove: false,
  });

  // The decoded bitmap is shared, so each certificate only wraps it.
  const background = new FabricImage(templateImage, {
    left: 0,
    top: 0,
    selectable: false,
    evented: false,
    scaleX: 1,
    scaleY: 1,
  });

  canvas.add(background);
  if (!fit) return canvas;

  const centerX = (textSettings.x / 100) * template.width;
  const centerY = (textSettings.y / 100) * template.height;

  const textbox = new Textbox(fit.text, {
    left: centerX,
    top: centerY,
    originX: "center",
    originY: "center",
    width: getBoxWidth(textSettings, template.width),
    fontSize: fit.fontSize,
    fontFamily: textSettings.fontFamily,
    fontWeight: textSettings.fontWeight,
    fill: textSettings.color,
    textAlign: textSettings.textAlign as "left" | "center" | "right",
    charSpacing: textSettings.letterSpacing * 10,
    lineHeight: textSettings.lineHeight,
    angle: textSettings.rotation,
    opacity: textSettings.opacity / 100,
    selectable: false,
    evented: false,
    editable: false,
    splitByGrapheme: false,
  });

  if (textSettings.shadow.enabled) {
    textbox.set({
      shadow: new Shadow({
        color: textSettings.shadow.color,
        blur: textSettings.shadow.blur,
        offsetX: textSettings.shadow.offsetX,
        offsetY: textSettings.shadow.offsetY,
      }),
    });
  }

  if (textSettings.stroke.enabled) {
    textbox.set({
      stroke: textSettings.stroke.color,
      strokeWidth: textSettings.stroke.width,
      paintFirst: "stroke",
    });
  }

  textbox.initDimensions();
  textbox.setCoords();

  canvas.add(textbox);

  return canvas;
};

const sanitizeFilename = (name: string): string => {
  return name
    .replace(/[<>:"/\\|?*]/g, "_")
    .replace(/\s+/g, "_")
    .substring(0, 100);
};

// Two different names can sanitise to the same file name ("A/B" and "A_B");
// add a counter so one never overwrites the other inside the ZIP.
const createUniqueNamer = () => {
  const used = new Map<string, number>();

  return (base: string, extension: string) => {
    const count = used.get(base) ?? 0;
    used.set(base, count + 1);
    return count === 0 ? `${base}.${extension}` : `${base}_${count + 1}.${extension}`;
  };
};

/**
 * Renders every certificate one at a time. The template image, the font and
 * the text measurer are prepared once, not per name.
 */
const renderAll = async (
  options: GenerateOptions,
  templateImage: HTMLImageElement,
  handle: (certificate: HTMLCanvasElement, name: string, index: number) => void | Promise<void>,
) => {
  const { template, names, textSettings, onProgress } = options;

  await ensureFontReady(textSettings);

  const measure = createCanvasMeasure(textSettings);
  const boxWidth = getBoxWidth(textSettings, template.width);

  for (let i = 0; i < names.length; i++) {
    const name = names[i].name;
    const fit = fitName(name, textSettings, boxWidth, measure);
    const canvas = createCertificateCanvas(template, templateImage, fit, textSettings);

    try {
      const certificate = canvas.toCanvasElement();
      await handle(certificate, name, i);
      // Free the pixels now; phones run out of canvas memory before the GC runs.
      certificate.width = 0;
    } finally {
      canvas.dispose();
    }

    onProgress?.(i + 1, names.length);
    await yieldToBrowser();
  }
};

const createPdf = (template: CertificateTemplate) =>
  storeOpaquePngs(
    new jsPDF({
      orientation: template.width > template.height ? "landscape" : "portrait",
      unit: "px",
      format: [template.width, template.height],
      compress: true,
    }),
  );

/**
 * Prepares PDF pages for one template. Certificates only differ where the name
 * is drawn, so a page is the template image plus a lossless cut-out of that
 * area. A document stores the template once, however many pages it has.
 */
const createPageWriter = async (
  { template, textSettings }: GenerateOptions,
  templateImage: HTMLImageElement,
) => {
  const { file, width, height } = template;
  const page = document.createElement("canvas");
  page.width = width;
  page.height = height;
  const context = page.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("This browser cannot draw the certificates");

  // Drawn exactly like the certificates, so only the name can differ from it.
  const blank = createCertificateCanvas(template, templateImage, null, textSettings);
  context.drawImage(blank.toCanvasElement(), 0, 0);
  void blank.dispose();
  const templatePixels = context.getImageData(0, 0, width, height);
  // A PNG template stays lossless. A JPEG one is a photo that was already
  // compressed; storing it as PNG would make it many times larger.
  const isJpeg = file.type === "image/jpeg";
  const templateData = isJpeg
    ? page.toDataURL("image/jpeg", 0.95)
    : await encodeOpaquePng(templatePixels);

  return async (pdf: jsPDF, certificate: HTMLCanvasElement, index: number) => {
    pdf.addImage(templateData, isJpeg ? "JPEG" : "PNG", 0, 0, width, height, "template");

    context.drawImage(certificate, 0, 0);
    const area = findChangedArea(
      new Uint32Array(templatePixels.data.buffer),
      new Uint32Array(context.getImageData(0, 0, width, height).data.buffer),
      width,
    );
    if (!area) return;

    const cutout = await encodeOpaquePng(
      context.getImageData(area.x, area.y, area.width, area.height),
    );
    // jsPDF reuses images with the same alias, so every name needs its own.
    pdf.addImage(cutout, "PNG", area.x, area.y, area.width, area.height, `name-${index}`);
  };
};

const generatePNGZip = async (options: GenerateOptions): Promise<void> => {
  const templateImage = await loadImageElement(options.template.url);
  const zip = new JSZip();
  const uniqueName = createUniqueNamer();

  await renderAll(options, templateImage, (certificate, name) => {
    zip.file(
      uniqueName(sanitizeFilename(name), "png"),
      certificate.toDataURL("image/png").split(",")[1],
      { base64: true },
    );
  });

  saveAs(await zip.generateAsync({ type: "blob" }), "certificates.zip");
};

const generatePDFZip = async (options: GenerateOptions): Promise<void> => {
  const { template } = options;
  const templateImage = await loadImageElement(template.url);
  const writePage = await createPageWriter(options, templateImage);
  const zip = new JSZip();
  const uniqueName = createUniqueNamer();

  await renderAll(options, templateImage, async (certificate, name, index) => {
    const pdf = createPdf(template);
    await writePage(pdf, certificate, index);
    zip.file(uniqueName(sanitizeFilename(name), "pdf"), pdf.output("blob"));
  });

  saveAs(await zip.generateAsync({ type: "blob" }), "certificates.zip");
};

const generateMultiPagePDF = async (options: GenerateOptions): Promise<void> => {
  const { template } = options;
  const templateImage = await loadImageElement(template.url);
  const writePage = await createPageWriter(options, templateImage);
  const pdf = createPdf(template);

  await renderAll(options, templateImage, async (certificate, _name, index) => {
    if (index > 0) pdf.addPage();
    await writePage(pdf, certificate, index);
  });

  await pdf.save("certificates.pdf", { returnPromise: true });
};

export const generateCertificates = async (options: GenerateOptions): Promise<void> => {
  switch (options.format) {
    case "png-zip":
      return generatePNGZip(options);
    case "pdf-zip":
      return generatePDFZip(options);
    case "pdf-multi":
      return generateMultiPagePDF(options);
    default:
      throw new Error(`Unknown format: ${options.format}`);
  }
};
