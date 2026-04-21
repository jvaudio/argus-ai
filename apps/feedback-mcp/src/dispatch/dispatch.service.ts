import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DispatchDto } from './dto';

@Injectable()
export class DispatchService {
  private readonly logger = new Logger(DispatchService.name);

  constructor(private readonly configService: ConfigService) {}

  validateToken(authHeader: string | undefined): void {
    const configuredToken =
      this.configService.get<string>('MCP_DISPATCH_TOKEN');
    if (!configuredToken) {
      return;
    }

    if (!authHeader?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing bearer token');
    }

    const providedToken = authHeader.slice(7);
    if (providedToken !== configuredToken) {
      throw new UnauthorizedException('Invalid bearer token');
    }
  }

  async forwardToAgent(
    payload: DispatchDto,
    idempotencyKey?: string,
  ): Promise<{ accepted: boolean; provider: 'gemini'; externalId?: string }> {
    const endpoint = this.configService.get<string>('GEMINI_AGENT_ENDPOINT');
    if (!endpoint) {
      this.logger.log(
        'GEMINI_AGENT_ENDPOINT not set, accepting payload without forwarding',
      );
      return { accepted: true, provider: 'gemini' };
    }

    const apiKey = this.configService.get<string>('GEMINI_API_KEY');
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(apiKey ? { authorization: `Bearer ${apiKey}` } : {}),
        ...(idempotencyKey ? { 'x-idempotency-key': idempotencyKey } : {}),
      },
      body: JSON.stringify({
        type: 'feedback-dispatch',
        payload,
      }),
    });

    if (!response.ok) {
      throw new Error(`Gemini endpoint returned ${response.status}`);
    }

    let externalId: string | undefined;
    try {
      const body = (await response.json()) as { id?: string };
      externalId = body.id;
    } catch {
      externalId = undefined;
    }

    return {
      accepted: true,
      provider: 'gemini',
      externalId,
    };
  }
}
