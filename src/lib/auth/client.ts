"use client";

import { createAuthClient } from "better-auth/react";

// Leaving baseURL empty automatically uses the active browser origin
// (works seamlessly on localhost:3000, Vercel previews, and production).
export const authClient = createAuthClient();
