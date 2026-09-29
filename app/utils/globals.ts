import { supportedPlatformsMap } from "~~/shared/constants/platforms";

export const IS_DEV = process.env.NODE_ENV === "development";

export function getPlatformSlugById(id: number | undefined) {
  return id ? supportedPlatformsMap.idToSlug[id] : undefined;
}

export function getPlatformIdBySlug(slug: string | undefined): number | null {
  if (!slug) {
    return null;
  }

  return supportedPlatformsMap.slugToId[slug] ?? null;
}
