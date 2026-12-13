import type { BrandPack } from "@/brands/types";
import { BrickyardLogo } from "./logo";

export const brickyard: BrandPack = {
  id: "brickyard",
  name: "Brickyard Cloud",
  consoleName: "Brickyard Developer Hub",
  supportEmail: "help@brickyard.example",
  Logo: BrickyardLogo,
  features: {
    // Brickyard invoices its customers offline.
    billing: false,
    // Brickyard has not enabled spend limits yet; the API answers `feature_not_enabled`.
    spendLimits: false,
  },
};
