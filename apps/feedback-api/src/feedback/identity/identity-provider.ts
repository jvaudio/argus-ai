export interface IdentityProvider {
  resolveUserId(headers: Record<string, string | string[] | undefined>): string;
}
