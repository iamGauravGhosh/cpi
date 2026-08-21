import { createRouteHandler } from "uploadthing/next";

import { civicFileRouter } from "@/lib/uploadthing/core";

export const { GET, POST } = createRouteHandler({
  router: civicFileRouter,
});
