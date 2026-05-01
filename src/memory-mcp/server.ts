/**
 * Ruflo Memory-Only MCP Server
 * 
 * Minimal MCP server exposing only 9 memory tools:
 * - memory_store, memory_retrieve, memory_search, memory_delete
 * - memory_list, memory_stats, memory_migrate
 * - memory_import_claude, memory_bridge_status
 * 
 * Backend: AgentDB (sql.js + HNSW)
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { registerMemoryTools } from './tools/memory-tools.js';

const server = new McpServer({
  name: 'ruflo-memory-mcp',
  version: '1.0.0-memory',
});

registerMemoryTools(server);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Ruflo Memory MCP Server started (9 tools)');
}

main().catch(console.error);
