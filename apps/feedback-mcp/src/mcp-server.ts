import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

interface DispatchArgs {
  appKey: string;
  pageUrl: string;
  comment: string;
  element: Record<string, unknown>;
  createdBy: string;
  approvedBy?: string;
}

async function forwardFeedback(
  args: DispatchArgs,
): Promise<Record<string, unknown>> {
  const endpoint = process.env.GEMINI_AGENT_ENDPOINT;
  const apiKey = process.env.GEMINI_API_KEY;

  if (!endpoint) {
    return {
      accepted: true,
      provider: 'gemini',
      message:
        'GEMINI_AGENT_ENDPOINT not configured, payload accepted without forwarding',
    };
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(apiKey ? { authorization: `Bearer ${apiKey}` } : {}),
    },
    body: JSON.stringify({
      type: 'feedback-dispatch',
      payload: args,
    }),
  });

  if (!response.ok) {
    throw new Error(`Gemini endpoint returned status ${response.status}`);
  }

  let data: Record<string, unknown> = {};
  try {
    data = (await response.json()) as Record<string, unknown>;
  } catch {
    data = {};
  }

  return {
    accepted: true,
    provider: 'gemini',
    response: data,
  };
}

const server = new Server(
  {
    name: 'feedback-mcp',
    version: '0.1.0',
  },
  {
    capabilities: {
      tools: {},
    },
  },
);

server.setRequestHandler(ListToolsRequestSchema, () => {
  return {
    tools: [
      {
        name: 'dispatch_feedback',
        description: 'Forward captured UX feedback to Gemini-based AI agents.',
        inputSchema: {
          type: 'object',
          required: ['appKey', 'pageUrl', 'comment', 'element', 'createdBy'],
          properties: {
            appKey: { type: 'string' },
            pageUrl: { type: 'string' },
            comment: { type: 'string' },
            element: { type: 'object', additionalProperties: true },
            createdBy: { type: 'string' },
            approvedBy: { type: 'string' },
          },
        },
      },
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  if (request.params.name !== 'dispatch_feedback') {
    throw new Error(`Unknown tool: ${request.params.name}`);
  }

  const rawArgs = request.params.arguments;
  if (!rawArgs) {
    throw new Error('Missing arguments');
  }

  const args = rawArgs as unknown as DispatchArgs;
  const result = await forwardFeedback(args);

  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify(result),
      },
    ],
  };
});

async function bootstrap(): Promise<void> {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

void bootstrap();
