import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)));

export const BRAND = {
  root: ROOT,
  identity: {
    name: "KIDIMAN",
    displayName: "Kıdıman",
    handle: "@kidiman",
    instagramHandle: "@codewithkidiman",
    linkedinUrl: "linkedin.com/in/yigitardakidiman",
    website: "kidiman.com"
  },
  colors: {
    primary: "#2563EB",
    primaryDark: "#1D4ED8",
    primaryLight: "#EFF6FF",
    ink: "#0F172A",
    body: "#334155",
    muted: "#64748B",
    surface: "#F8FAFC",
    surfaceAlt: "#F1F5F9",
    border: "#E2E8F0",
    darkBg: "#0B0F17",
    darkSurface: "#141C2E",
    darkBorder: "#1E293B",
    darkText: "#F8FAFC",
    darkMuted: "#94A3B8",
    red: "#EF4444",
    green: "#10B981",
    yellow: "#F59E0B",
    cyan: "#06B6D4",
    purple: "#8B5CF6",
    pink: "#EC4899",
    white: "#FFFFFF"
  },
  platforms: {
    linkedin: {
      id: "linkedin",
      label: "LinkedIn Carousel (1:1 PDF)",
      width: 1080,
      height: 1080,
      marginX: 56,
      maxContentPages: 9,
      exportPdf: true,
      exportPng: false
    },
    instagram: {
      id: "instagram",
      label: "Instagram Carousel (4:5 PNG)",
      width: 1080,
      height: 1350,
      marginX: 56,
      maxContentPages: 9,
      exportPdf: false,
      exportPng: true
    }
  },
  assets: {
    avatar: "/assets/avatar.png",
    mascotDir: "/assets/images/kidiman",
    cacheDir: path.join(ROOT, "assets", "images", "cache")
  }
};
