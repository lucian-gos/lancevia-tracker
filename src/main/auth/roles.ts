const FREELANCER_ROLE = "FREELANCER";

export function isFreelancer(accessToken: string): boolean {
  try {
    const payload = JSON.parse(
      Buffer.from(accessToken.split(".")[1] ?? "", "base64url").toString()
    );
    const roles: unknown = payload?.realm_access?.roles;
    return Array.isArray(roles) && roles.includes(FREELANCER_ROLE);
  } catch {
    return false;
  }
}
