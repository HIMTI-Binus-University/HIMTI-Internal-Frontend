import type { NameEntry } from "./types";

/**
 * Convert array of name strings to NameEntry objects
 */
export const namesToEntries = (names: string[]): NameEntry[] => {
  return names.map((name, index) => ({
    id: generateId(),
    name,
    order: index + 1,
  }));
};

/**
 * Find longest name by character count
 */
export const findLongestName = (names: NameEntry[]): NameEntry | null => {
  if (names.length === 0) return null;
  return names.reduce((longest, current) =>
    current.name.length > longest.name.length ? current : longest,
  );
};

/**
 * Generate unique ID
 */
export const generateId = (): string => {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
};

/**
 * Load custom font
 */
export const loadCustomFont = async (
  fontName: string,
  fontUrl: string,
): Promise<void> => {
  const fontFace = new FontFace(fontName, `url(${fontUrl})`);
  await fontFace.load();
  document.fonts.add(fontFace);
};

/**
 * Validate file is PNG
 */
export const isPNG = (file: File): boolean => {
  return file.type === "image/png";
};

/**
 * Validate file is font (.ttf or .otf)
 */
export const isFont = (file: File): boolean => {
  return (
    file.type === "font/ttf" ||
    file.type === "font/otf" ||
    file.name.endsWith(".ttf") ||
    file.name.endsWith(".otf")
  );
};

/**
 * Get image dimensions from file
 */
export const getImageDimensions = (
  file: File,
): Promise<{ width: number; height: number }> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.width, height: img.height });
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
};
