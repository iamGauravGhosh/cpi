import { adminClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

import { ac, authRoles } from "@/lib/auth/permissions";

export const authClient = createAuthClient({
  plugins: [
    adminClient({
      ac,
      roles: authRoles,
    }),
  ],
});

export const { signIn, signUp, signOut, useSession } = authClient;
