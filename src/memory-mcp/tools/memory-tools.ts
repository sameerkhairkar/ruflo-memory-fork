/**
 * Ruflo Memory-Only MCP Tools
 * 
 * 9 memory tools wrapping AgentDB backend via ruflo CLI:
 * - memory_store, memory_retrieve, memory_search, memory_delete
 * - memory_list, memory_stats, memory_migrate
 * - memory_import_claude, memory_bridge_status
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

async function execRuflo(args: string[]): Promise<string> {
  const { execFile } = await import('child_process');
  const { promisify } = await import('util');
  const exec = promisify(execFile);
  
  try {
    const { stdout } = await exec('ruflo', ['memory', ...args], {
      timeout: 30000,
      env: process.env,
    });
    return stdout.trim();
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return JSON.stringify({ error: message });
  }
}

export function registerMemoryTools(server: McpServer) {
  server.tool(
    'memory_store',
    'Store a value in memory with vector embedding for semantic search',
    {
      key: z.string().describe('Memory key (unique within namespace)'),
      value: z.string().describe('Value to store (string or JSON object)'),
      namespace: z.string().optional().describe('Namespace for organization (default: "default")'),
      tags: z.array(z.string()).optional().describe('Optional tags for filtering'),
      ttl: z.number().optional().describe('Time-to-live in seconds (optional)'),
      upsert: z.boolean().optional().describe('If true, update existing key instead of failing'),
    },
    async ({ key, value, namespace, tags, ttl, upsert }) => {
      const args = ['store', '-k', key, '-v', value];
      if (namespace) args.push('-n', namespace);
      if (tags?.length) args.push('-t', tags.join(','));
      if (ttl) args.push('--ttl', String(ttl));
      if (upsert) args.push('--upsert');
      const result = await execRuflo(args);
      return { content: [{ type: 'text' as const, text: result }] };
    }
  );

  server.tool(
    'memory_retrieve',
    'Retrieve a value from memory by key',
    {
      key: z.string().describe('Memory key'),
      namespace: z.string().optional().describe('Namespace (default: "default")'),
    },
    async ({ key, namespace }) => {
      const args = ['retrieve', '-k', key];
      if (namespace) args.push('-n', namespace);
      const result = await execRuflo(args);
      return { content: [{ type: 'text' as const, text: result }] };
    }
  );

  server.tool(
    'memory_search',
    'Semantic vector search using HNSW index (150x-12,500x faster than keyword search)',
    {
      query: z.string().describe('Search query (semantic similarity)'),
      namespace: z.string().optional().describe('Namespace to search (default: "default")'),
      limit: z.number().optional().describe('Maximum results (default: 10)'),
      threshold: z.number().optional().describe('Minimum similarity threshold 0-1 (default: 0.3)'),
      smart: z.boolean().optional().describe('Enable SmartRetrieval pipeline'),
    },
    async ({ query, namespace, limit, threshold, smart }) => {
      const args = ['search', '-q', query];
      if (namespace) args.push('-n', namespace);
      if (limit) args.push('--limit', String(limit));
      if (threshold !== undefined) args.push('--threshold', String(threshold));
      if (smart) args.push('--smart');
      const result = await execRuflo(args);
      return { content: [{ type: 'text' as const, text: result }] };
    }
  );

  server.tool(
    'memory_delete',
    'Delete a memory entry by key',
    {
      key: z.string().describe('Memory key'),
      namespace: z.string().optional().describe('Namespace (default: "default")'),
    },
    async ({ key, namespace }) => {
      const args = ['delete', '-k', key];
      if (namespace) args.push('-n', namespace);
      const result = await execRuflo(args);
      return { content: [{ type: 'text' as const, text: result }] };
    }
  );

  server.tool(
    'memory_list',
    'List memory entries with optional filtering',
    {
      namespace: z.string().optional().describe('Filter by namespace'),
      limit: z.number().optional().describe('Maximum results (default: 50)'),
      offset: z.number().optional().describe('Offset for pagination (default: 0)'),
    },
    async ({ namespace, limit, offset }) => {
      const args = ['list'];
      if (namespace) args.push('-n', namespace);
      if (limit) args.push('--limit', String(limit));
      if (offset) args.push('--offset', String(offset));
      const result = await execRuflo(args);
      return { content: [{ type: 'text' as const, text: result }] };
    }
  );

  server.tool(
    'memory_stats',
    'Get memory storage statistics including HNSW index status',
    {},
    async () => {
      const result = await execRuflo(['stats']);
      return { content: [{ type: 'text' as const, text: result }] };
    }
  );

  server.tool(
    'memory_migrate',
    'Manually trigger migration from legacy JSON store to sql.js',
    {
      force: z.boolean().optional().describe('Force re-migration even if already done'),
    },
    async ({ force }) => {
      const args = ['migrate'];
      if (force) args.push('--force');
      const result = await execRuflo(args);
      return { content: [{ type: 'text' as const, text: result }] };
    }
  );

  server.tool(
    'memory_import_claude',
    'Import Claude Code auto-memory files into AgentDB with ONNX vector embeddings',
    {
      allProjects: z.boolean().optional().describe('Import from all Claude projects (default: current project only)'),
      namespace: z.string().optional().describe('Target namespace (default: "claude-memories")'),
    },
    async ({ allProjects, namespace }) => {
      const args = ['import', '--claude'];
      if (allProjects) args.push('--all-projects');
      if (namespace) args.push('-n', namespace);
      const result = await execRuflo(args);
      return { content: [{ type: 'text' as const, text: result }] };
    }
  );

  server.tool(
    'memory_bridge_status',
    'Show Claude Code memory bridge status — AgentDB vectors, SONA learning, intelligence patterns, and connection health',
    {},
    async () => {
      const result = await execRuflo(['bridge-status']);
      return { content: [{ type: 'text' as const, text: result }] };
    }
  );
}
