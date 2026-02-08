#!/usr/bin/env bun

import { describe, test, expect } from "bun:test";
import {
  getContentSafetySystemPrompt,
  getDestructiveCommandPatterns,
} from "../src/content-safety";
import { parseSdkOptions } from "../src/parse-sdk-options";
import type { ClaudeOptions } from "../src/run-claude";

describe("content-safety", () => {
  describe("getDestructiveCommandPatterns", () => {
    test("should return a non-empty array of patterns", () => {
      const patterns = getDestructiveCommandPatterns();
      expect(patterns.length).toBeGreaterThan(0);
    });

    test("should include core destructive commands", () => {
      const patterns = getDestructiveCommandPatterns();
      expect(patterns).toContain("rm");
      expect(patterns).toContain("rm -r");
      expect(patterns).toContain("rm -rf");
      expect(patterns).toContain("rm -fr");
      expect(patterns).toContain("rmdir");
      expect(patterns).toContain("unlink");
      expect(patterns).toContain("shred");
    });

    test("should include bulk deletion patterns", () => {
      const patterns = getDestructiveCommandPatterns();
      expect(patterns).toContain("find . -delete");
      expect(patterns).toContain("find / -delete");
    });

    test("should return a frozen/readonly array", () => {
      const patterns1 = getDestructiveCommandPatterns();
      const patterns2 = getDestructiveCommandPatterns();
      // Should return the same reference since it's a module-level constant
      expect(patterns1).toBe(patterns2);
    });
  });

  describe("getContentSafetySystemPrompt", () => {
    test("should return a non-empty string", () => {
      const prompt = getContentSafetySystemPrompt();
      expect(prompt.length).toBeGreaterThan(0);
    });

    test("should mention destructive file operations", () => {
      const prompt = getContentSafetySystemPrompt();
      expect(prompt).toContain("rm");
      expect(prompt).toContain("rm -r");
      expect(prompt).toContain("rm -rf");
      expect(prompt).toContain("rmdir");
      expect(prompt).toContain("unlink");
      expect(prompt).toContain("shred");
    });

    test("should instruct to never execute without explicit confirmation", () => {
      const prompt = getContentSafetySystemPrompt();
      expect(prompt).toContain("NEVER");
      expect(prompt).toContain("explicitly");
    });

    test("should instruct to ask for clarification on ambiguous messages", () => {
      const prompt = getContentSafetySystemPrompt();
      expect(prompt).toContain("clarification");
      expect(prompt).toContain("ambiguous");
    });

    test("should mention the specific scenario of file names without delete instruction", () => {
      const prompt = getContentSafetySystemPrompt();
      expect(prompt).toContain("Ambiguous messages are NOT deletion requests");
    });
  });

  describe("parseSdkOptions content safety integration", () => {
    test("should append safety prompt by default (no contentSafety option)", () => {
      const options: ClaudeOptions = {};
      const result = parseSdkOptions(options);

      // Default preset with safety appended
      const sp = result.sdkOptions.systemPrompt as {
        type: string;
        preset: string;
        append?: string;
      };
      expect(sp.type).toBe("preset");
      expect(sp.preset).toBe("claude_code");
      expect(sp.append).toBeDefined();
      expect(sp.append).toContain("Destructive File Operations");
    });

    test("should append safety prompt when contentSafety is 'true'", () => {
      const options: ClaudeOptions = { contentSafety: "true" };
      const result = parseSdkOptions(options);

      const sp = result.sdkOptions.systemPrompt as {
        type: string;
        preset: string;
        append?: string;
      };
      expect(sp.type).toBe("preset");
      expect(sp.preset).toBe("claude_code");
      expect(sp.append).toBeDefined();
      expect(sp.append).toContain("Destructive File Operations");
    });

    test("should NOT append safety prompt when contentSafety is 'false'", () => {
      const options: ClaudeOptions = { contentSafety: "false" };
      const result = parseSdkOptions(options);

      const sp = result.sdkOptions.systemPrompt as {
        type: string;
        preset: string;
        append?: string;
      };
      expect(sp.type).toBe("preset");
      expect(sp.preset).toBe("claude_code");
      expect(sp.append).toBeUndefined();
    });

    test("should append safety prompt to appendSystemPrompt when enabled", () => {
      const options: ClaudeOptions = {
        appendSystemPrompt: "Be helpful and concise.",
      };
      const result = parseSdkOptions(options);

      const sp = result.sdkOptions.systemPrompt as {
        type: string;
        preset: string;
        append?: string;
      };
      expect(sp.type).toBe("preset");
      expect(sp.preset).toBe("claude_code");
      expect(sp.append).toContain("Be helpful and concise.");
      expect(sp.append).toContain("Destructive File Operations");
    });

    test("should NOT append safety prompt to appendSystemPrompt when disabled", () => {
      const options: ClaudeOptions = {
        appendSystemPrompt: "Be helpful and concise.",
        contentSafety: "false",
      };
      const result = parseSdkOptions(options);

      const sp = result.sdkOptions.systemPrompt as {
        type: string;
        preset: string;
        append?: string;
      };
      expect(sp.type).toBe("preset");
      expect(sp.preset).toBe("claude_code");
      expect(sp.append).toBe("Be helpful and concise.");
    });

    test("should append safety prompt to custom systemPrompt when enabled", () => {
      const options: ClaudeOptions = {
        systemPrompt: "You are a code reviewer.",
      };
      const result = parseSdkOptions(options);

      const sp = result.sdkOptions.systemPrompt as string;
      expect(typeof sp).toBe("string");
      expect(sp).toContain("You are a code reviewer.");
      expect(sp).toContain("Destructive File Operations");
    });

    test("should NOT append safety prompt to custom systemPrompt when disabled", () => {
      const options: ClaudeOptions = {
        systemPrompt: "You are a code reviewer.",
        contentSafety: "false",
      };
      const result = parseSdkOptions(options);

      const sp = result.sdkOptions.systemPrompt as string;
      expect(sp).toBe("You are a code reviewer.");
    });
  });
});
