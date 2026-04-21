import { Injectable } from '@nestjs/common';
import type { IdentityProvider } from './identity-provider';

@Injectable()
export class AnonymousIdentityProvider implements IdentityProvider {
  resolveUserId(
    headers: Record<string, string | string[] | undefined>,
  ): string {
    const headerValue = headers['x-user-id'];
    if (typeof headerValue === 'string' && headerValue.trim().length > 0) {
      return headerValue.trim();
    }

    return 'anonymous';
  }
}
