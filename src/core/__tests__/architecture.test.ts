/// <reference types="node" />
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC_ROOT = path.resolve(__dirname, '..', '..');

function collectTsFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '__tests__') {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectTsFiles(full));
    } else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
      out.push(full);
    }
  }
  return out;
}

function extractImports(filePath: string): string[] {
  const content = fs.readFileSync(filePath, 'utf8');
  const results: string[] = [];
  const pattern = /(?:import|export)\s+(?:type\s+)?[\s\S]*?\sfrom\s+['"]([^'"]+)['"]|import\s+['"]([^'"]+)['"]/g;
  for (const match of content.matchAll(pattern)) {
    const spec = match[1] ?? match[2];
    if (spec) {
      results.push(spec);
    }
  }
  return results;
}

function toRel(filePath: string): string {
  return path.relative(SRC_ROOT, filePath).replace(/\\/g, '/');
}

describe('architecture boundary guardrails', () => {
  const files = collectTsFiles(SRC_ROOT);

  it('prevents cross-module internal imports outside module index barrels', () => {
    const violations: string[] = [];

    for (const file of files) {
      const rel = toRel(file);
      const moduleMatch = rel.match(/^modules\/([^/]+)\/(.+)$/);
      if (!moduleMatch) {
        continue;
      }
      const [, ownModule, innerPath] = moduleMatch;

      for (const spec of extractImports(file)) {
        const targetMatch = spec.match(/^@\/modules\/([^/]+)\/(.+)$/);
        if (!targetMatch) {
          continue;
        }
        const [, targetModule, targetInner] = targetMatch;
        if (targetModule === ownModule) {
          continue;
        }
        if (innerPath === 'db.ts' && targetInner === 'db') {
          continue;
        }
        violations.push(`${rel} -> ${spec}`);
      }
    }

    expect(violations).toEqual([]);
  });

  it('keeps src/core independent from feature modules and app routes', () => {
    const violations: string[] = [];

    for (const file of files) {
      const rel = toRel(file);
      if (!rel.startsWith('core/') || rel === 'core/db/schema.ts') {
        continue;
      }
      for (const spec of extractImports(file)) {
        if (spec.startsWith('@/modules') || spec.startsWith('@/app')) {
          violations.push(`${rel} -> ${spec}`);
        }
      }
    }

    expect(violations).toEqual([]);
  });

  it('keeps repo.ts and service.ts free of UI framework imports', () => {
    const violations: string[] = [];
    const forbidden = new Set(['react', 'react-native', 'expo-router']);

    for (const file of files) {
      const rel = toRel(file);
      if (!rel.startsWith('modules/')) {
        continue;
      }
      const base = path.basename(rel);
      if (base !== 'repo.ts' && base !== 'service.ts') {
        continue;
      }
      for (const spec of extractImports(file)) {
        if (forbidden.has(spec) || spec.startsWith('react-native/') || spec.startsWith('expo-router/')) {
          violations.push(`${rel} -> ${spec}`);
        }
      }
    }

    expect(violations).toEqual([]);
  });

  it('keeps app route files free of deep module internal imports', () => {
    const violations: string[] = [];

    for (const file of files) {
      const rel = toRel(file);
      if (!rel.startsWith('app/')) {
        continue;
      }
      for (const spec of extractImports(file)) {
        if (/^@\/modules\/[^/]+\/.+$/.test(spec)) {
          violations.push(`${rel} -> ${spec}`);
        }
      }
    }

    expect(violations).toEqual([]);
  });

  it('keeps every module screen file concise (<= 300 lines)', () => {
    const oversized: string[] = [];

    for (const file of files) {
      const rel = toRel(file);
      if (!rel.startsWith('modules/') || !rel.endsWith('Screen.tsx')) {
        continue;
      }
      const lineCount = fs.readFileSync(file, 'utf8').split(/\r?\n/).length;
      if (lineCount > 300) {
        oversized.push(`${rel} (${lineCount} lines)`);
      }
    }

    expect(oversized).toEqual([]);
  });

  it('enforces no-slop-ui static bans (no FadeIn, LinearGradient, or elevation shadows)', () => {
    const violations: string[] = [];

    for (const file of files) {
      const rel = toRel(file);
      if (!rel.endsWith('.tsx')) {
        continue;
      }
      const content = fs.readFileSync(file, 'utf8');
      if (/\b(?:FadeIn|FadeInDown|FadeInUp|LinearTransition)\b/.test(content)) {
        violations.push(`${rel}: banned entrance/layout animation`);
      }
      if (/\belevation\s*:\s*[1-9]/.test(content)) {
        violations.push(`${rel}: positive Android elevation`);
      }
      if (/\bLinearGradient\b/.test(content)) {
        violations.push(`${rel}: LinearGradient usage`);
      }
    }

    expect(violations).toEqual([]);
  });
});
