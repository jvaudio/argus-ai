import { UnauthorizedException } from '@nestjs/common';
import { DispatchService } from './dispatch.service';

describe('DispatchService', () => {
  const createService = (token?: string) => {
    return new DispatchService({
      get: (key: string) => {
        if (key === 'MCP_DISPATCH_TOKEN') {
          return token;
        }

        return undefined;
      },
    } as never);
  };

  it('allows requests when token is not configured', () => {
    const service = createService();
    expect(() => service.validateToken(undefined)).not.toThrow();
  });

  it('rejects invalid bearer token when configured', () => {
    const service = createService('secret-token');
    expect(() => service.validateToken('Bearer wrong')).toThrow(
      UnauthorizedException,
    );
  });
});
