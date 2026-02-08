# Content Safety Issue Analysis

## Issue Summary
The reported issue describes Claude Code interpreting an ambiguous message ("TODO.md and docs/*") as a deletion command and attempting to execute `rm` operations without explicit user instruction.

## Root Cause Analysis

### Where the Issue Occurs
This is a **content safety and command interpretation issue within the Claude Code CLI**, not within the `claude-code-action` GitHub Action wrapper.

### Architecture Context

This repository (`claude-code-action`) is a GitHub Action that:
1. Wraps the Claude Code CLI tool for CI/CD use
2. Uses the Claude Agent SDK (`@anthropic-ai/claude-agent-sdk`) for execution
3. Has **no direct control** over how Claude interprets commands or makes tool use decisions

**Evidence from codebase:**
- `src/run-claude-sdk.ts:161` - Action calls `query({ prompt, options: sdkOptions })`
- The SDK handles all Claude interactions, tool execution, and decision-making
- This action only prepares prompts, configures auth, sanitizes output, and handles results

### The Issue Lives In

1. **Claude's LLM decision-making** - How the model interprets ambiguous user instructions
2. **Claude Code CLI's Bash tool** - The actual tool that executes shell commands like `rm`
3. **Claude Code CLI's system prompt and safety guardrails** - Instructions around destructive operations

### What This Action Cannot Control

- Claude's interpretation of user messages
- The Bash tool's execution logic
- Safety checks around destructive commands (these are in the CLI, not the action)
- Tool use approval workflows
- Content safety filtering before tool execution

## Scope Limitations

### This GitHub Action Cannot Fix This Issue Because:

1. **No access to tool execution layer**: The action doesn't implement or control the Bash tool
2. **No control over LLM behavior**: Cannot modify how Claude interprets ambiguous messages
3. **SDK is a black box**: The Agent SDK handles all interactions; the action is just a configuration wrapper
4. **System prompts are in CLI**: Safety instructions are part of Claude Code CLI, not this action

### What Would Need to Change (Outside This Repo)

To address the reported issue, changes would need to happen in:

1. **Claude Code CLI** (`claude` binary):
   - Enhanced system prompt with explicit destructive command safeguards
   - Bash tool wrapper with confirmation logic for `rm`, `rm -r`, `rm -rf`
   - Pattern matching to detect ambiguous file references
   - AskUserQuestion integration before destructive operations

2. **Claude Model Training/Prompting**:
   - Stronger emphasis on asking for clarification when user intent is ambiguous
   - Better understanding of context (viewing files vs. deleting files)
   - More conservative interpretation of file path references

3. **Agent SDK**:
   - Optional safety hooks for tool execution
   - Configurable destructive command restrictions
   - Pre-execution validation callbacks

## Recommendations

### For This Repository
1. **Document the limitation** - Make it clear this action cannot prevent Claude Code CLI's behavior
2. **Link to upstream** - Direct users to report content safety issues to Claude Code CLI team
3. **No code changes needed** - There's no actionable fix within this codebase's scope

### For Users of This Action
1. **Be explicit** in prompts provided to the action - avoid ambiguous instructions
2. **Use controlled environments** - Run in isolated containers where destructive operations are acceptable
3. **Review execution logs** - Check `claude-execution-output.json` for unexpected tool uses
4. **Report upstream** - File issues with Claude Code CLI for content safety improvements

### For Claude Code CLI Team (External)
1. Add explicit destructive command safeguards to system prompt
2. Implement confirmation logic for `rm` operations in Bash tool
3. Enhance ambiguity detection - flag unclear file references
4. Add user confirmation hooks for destructive operations
5. Improve context awareness (file viewing context vs. modification context)

## Conclusion

This is a **valid and important content safety concern**, but it exists in the Claude Code CLI layer, not in this GitHub Action wrapper. The action has no mechanism to intercept or modify tool execution decisions made by the underlying Claude Code CLI or Agent SDK.

The fix must come from:
- Claude Code CLI's system prompt and tool implementation
- The Agent SDK's safety mechanisms
- Claude's training/prompting for better ambiguity handling

This repository should document the limitation and direct users to the appropriate upstream issue tracker for Claude Code CLI.
