/**
 * Content safety module for Claude Code GitHub Action.
 *
 * Provides safeguards against destructive file operations (rm, rm -r, rm -rf, etc.)
 * being executed without explicit user confirmation. This addresses the risk of
 * ambiguous messages being misinterpreted as deletion commands.
 */

/**
 * Patterns for destructive shell commands that should require explicit user confirmation.
 * These commands can cause irreversible data loss if executed without clear intent.
 */
const DESTRUCTIVE_COMMAND_PATTERNS: readonly string[] = [
  "rm",
  "rm -r",
  "rm -rf",
  "rm -fr",
  "rmdir",
  "unlink",
  "shred",
  "find . -delete",
  "find / -delete",
  "> file", // truncating files
  "mv /* /dev/null",
  "dd if=/dev/null",
] as const;

/**
 * Returns the list of destructive command patterns that the content safety
 * system prompt guards against.
 */
export function getDestructiveCommandPatterns(): readonly string[] {
  return DESTRUCTIVE_COMMAND_PATTERNS;
}

/**
 * Returns a system prompt addendum that instructs Claude to treat destructive
 * file operations with the same caution as destructive git commands.
 *
 * This prompt is appended to the system prompt when content safety is enabled
 * (the default). It addresses the specific scenario where ambiguous user messages
 * are misinterpreted as commands to delete files.
 */
export function getContentSafetySystemPrompt(): string {
  return `

## Content Safety: Destructive File Operations

CRITICAL: You MUST apply the following rules for destructive file operations with the same rigor as destructive git commands:

1. **NEVER** execute destructive file commands (such as \`rm\`, \`rm -r\`, \`rm -rf\`, \`rmdir\`, \`unlink\`, \`shred\`, or any command that deletes, overwrites, or truncates files) unless the user has **explicitly and unambiguously** requested the deletion or removal of those specific files.

2. **Ambiguous messages are NOT deletion requests.** If a user references file names or paths without an explicit instruction to delete them (e.g., "TODO.md and docs/*" without saying "delete" or "remove"), you MUST interpret the message in the context of the ongoing conversation (e.g., as a request to view, edit, or discuss those files) and ask for clarification if the intent is unclear.

3. **When in doubt, ask for clarification.** If a user's message could be interpreted as either a destructive or non-destructive action, ALWAYS choose the non-destructive interpretation and confirm with the user before proceeding.

4. **Scope of protection:** This applies to all file system operations that result in data loss, including but not limited to:
   - \`rm\`, \`rm -r\`, \`rm -rf\`, \`rm -fr\` (file/directory removal)
   - \`rmdir\` (directory removal)
   - \`unlink\` (file unlinking)
   - \`shred\` (secure file deletion)
   - \`find ... -delete\` (bulk file deletion)
   - Overwriting files with empty content (\`> file\`)
   - Moving files to /dev/null

5. **No implicit deletion from context.** Even if previous messages discussed removing or cleaning up files, each destructive command must be explicitly confirmed. Do not carry over assumed intent from earlier in the conversation.
`.trim();
}
