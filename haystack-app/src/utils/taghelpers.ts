import type { CSSProperties } from "react";
import type { VideoTag } from "../state/types";

export function hasQuotationMarks(name: string): boolean {
  return /\p{Quotation_Mark}/u.test(name);
}

export function sameTag(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

export function hasTag(names: string[], name: string): boolean {
  return names.some((candidate) => sameTag(candidate, name));
}

export function resolveTagName(names: string[], name: string): string {
  return names.find((candidate) => candidate === name.trim())
    ?? names.find((candidate) => sameTag(candidate, name)) ?? name.trim();
}

export function canSetTagParent(tags: Record<string, VideoTag>, name: string, parentName?: string): boolean {
  if (!Object.hasOwn(tags, name)) return false;
  const visited = new Set([name]);
  while (parentName !== undefined) {
    if (!Object.hasOwn(tags, parentName) || visited.has(parentName)) return false;
    visited.add(parentName);
    parentName = tags[parentName].parentName;
  }
  return true;
}

export function getContrastTextColor(background: string): "white" | "black" | undefined {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(background);
  const hsl = /^hsl\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)%\s*,\s*(\d+(?:\.\d+)?)%\s*\)$/i.exec(background);
  let rgb: number[];

  if (hex) {
    const digits = hex[1].length === 3 ? hex[1].replace(/./g, "$&$&") : hex[1];
    rgb = [0, 2, 4].map((start) => parseInt(digits.slice(start, start + 2), 16) / 255);
  } else if (hsl) {
    const hue = ((Number(hsl[1]) % 360) + 360) % 360;
    const saturation = Math.min(Number(hsl[2]), 100) / 100;
    const lightness = Math.min(Number(hsl[3]), 100) / 100;
    const amplitude = saturation * Math.min(lightness, 1 - lightness);
    rgb = [0, 8, 4].map((offset) => {
      const sector = (offset + hue / 30) % 12;
      return lightness - amplitude * Math.max(-1, Math.min(sector - 3, 9 - sector, 1));
    });
  } else {
    return undefined;
  }

  const [red, green, blue] = rgb.map((channel) => (
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  ));
  const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  return 1.05 / (luminance + 0.05) >= 4.5 ? "white" : "black";
}

export function tagStyle(tag?: VideoTag): CSSProperties {
  const backgroundColor = tag?.color ?? "#cccccc";
  const color = getContrastTextColor(backgroundColor);
  return {
    "--tag-background": backgroundColor,
    "--tag-grain": color === "white" ? "rgb(0 0 0 / 7%)" : "rgb(255 255 255 / 24%)",
    backgroundColor,
    color,
    ...(tag?.isCollection ? {
      fontWeight: 700,
      border: `2px solid var(--tag-border, color-mix(in srgb, ${tag.color} 65%, var(--color-input-text)))`,
    } : {}),
  } as CSSProperties;
}
