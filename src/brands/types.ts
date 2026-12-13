import type { ReactNode } from "react";

export type BrandId = "polarfox" | "brickyard";

export interface BrandPack {
  id: BrandId;
  /** Company name, as the customer sees it. */
  name: string;
  /** Product name shown in the browser tab and the sidebar. */
  consoleName: string;
  supportEmail: string;
  Logo: (props: { className?: string }) => ReactNode;
  /** Parts of the console this provider has switched on. */
  features: {
    billing: boolean;
    /** Monthly spend limit per API key. */
    spendLimits: boolean;
  };
}
