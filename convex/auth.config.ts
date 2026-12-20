import type { AuthConfig } from "convex/server";

const clerkDomain =
  process.env.CLERK_JWT_ISSUER_DOMAIN ?? process.env.CLERK_FRONTEND_API_URL;

export default {
  providers: [
    {
      // Configure CLERK_JWT_ISSUER_DOMAIN (or CLERK_FRONTEND_API_URL) in Convex Dashboard
      // See https://docs.convex.dev/auth/clerk#configuring-dev-and-prod-instances
      domain: clerkDomain as string,
      applicationID: "convex",
    },
  ],
} satisfies AuthConfig;
