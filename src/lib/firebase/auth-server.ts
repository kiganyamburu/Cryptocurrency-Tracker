import { getAdminAuth, isFirebaseAdminConfigured } from "./admin";

export interface AuthenticatedUser {
  uid: string;
  email: string | null;
  name: string | null;
}

export class AuthError extends Error {
  status: number;

  constructor(message: string, status = 401) {
    super(message);
    this.name = "AuthError";
    this.status = status;
  }
}

export async function verifyAuthRequest(request: Request): Promise<AuthenticatedUser> {
  if (!isFirebaseAdminConfigured()) {
    throw new AuthError(
      "Server authentication is not configured. Add Firebase Admin credentials to .env.local.",
      503
    );
  }

  const authHeader = request.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new AuthError("Missing or invalid Authorization header.", 401);
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new AuthError("Missing authentication token.", 401);
  }

  try {
    const decoded = await getAdminAuth().verifyIdToken(token);
    return {
      uid: decoded.uid,
      email: decoded.email ?? null,
      name: typeof decoded.name === "string" ? decoded.name : null,
    };
  } catch {
    throw new AuthError("Invalid or expired authentication token.", 401);
  }
}
