import type { BrandPack } from "@/brands/types";
import { PolarfoxLogo } from "./logo";

export const polarfox: BrandPack = {
  id: "polarfox",
  name: "Polarfox AI",
  consoleName: "Polarfox Console",
  supportEmail: "support@polarfox.example",
  Logo: PolarfoxLogo,
  features: {
    billing: true,
    spendLimits: true,
  },
};
