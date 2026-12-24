import type { RegionId } from "../../course";
import type { Region } from "../types";

/** Each region is a download of its own, fetched while the plane is still over the one before. */
export const load: Record<RegionId, () => Promise<{ region: Region }>> = {
  bay: () => import("./bay"),
  vineyards: () => import("./vineyards"),
  provence: () => import("./provence"),
  alps: () => import("./alps"),
  clouds: () => import("./clouds"),
  paris: () => import("./paris"),
};
