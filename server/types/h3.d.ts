import type { JwtPayload } from "@supabase/supabase-js";

declare module "h3" {
  interface H3EventContext {
    /**
     * JWT claims of the authenticated Supabase user
     * Set by the auth middleware when a user is authenticated
     */
    user?: JwtPayload;
  }
}
