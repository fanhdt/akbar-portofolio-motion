/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * This route is responsible for the built-in authoring environment using Sanity Studio.
 * All routes under your studio path is handled by this file using Next.js' catch-all routes:
 * https://nextjs.org/docs/routing/dynamic-routes#catch-all-routes
 *
 * You can learn more about the next-sanity package here:
 * https://github.com/sanity-io/next-sanity
 */

import { NextStudio } from "next-sanity/studio";
import config from "../../../../sanity.config";

export const dynamic = "force-static";

export { metadata, viewport } from "next-sanity/studio";

export default function StudioPage() {
  // Props di-spread lewat `any` karena tipe NextStudioProps (next-sanity 13 + sanity 5)
  // gagal me-resolve `config` dari StudioProps di TypeScript, padahal jalan normal saat runtime.
  return <NextStudio {...({ config } as any)} />;
}
