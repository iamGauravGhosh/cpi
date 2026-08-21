"use client";

import { generateReactHelpers } from "@uploadthing/react";

import type { CivicFileRouter } from "@/lib/uploadthing/core";

export const { useUploadThing, uploadFiles } =
  generateReactHelpers<CivicFileRouter>();
