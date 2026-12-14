import { GrowthStage, LabGearItem, NavSection, Post } from '../types/blog';

export interface GrowthStageMeta {
  stage: GrowthStage;
  barClass: string;
  description: string;
  textClass: string;
}

export interface DeskPathStep {
  slug: string;
  stepLabel: string;
  rationale: string;
}

export interface DeskMocConfig {
  anchorSlug: string;
  thesis: string;
  learningPath: DeskPathStep[];
}

export interface GardenConnections {
  outgoing: Post[];
  backlinks: Post[];
  benchRigs: LabGearItem[];
}

export const GROWTH_STAGE_ORDER: GrowthStage[] = ['Evergreen', 'Budding', 'Seedling'];

export function getEffectiveGrowthStage(post: Post): GrowthStage {
  if (post.growthStage) return post.growthStage;
  if (post.revisions && post.revisions.length >= 2) return 'Evergreen';
  if (post.lastmod && post.lastmod !== post.date) return 'Budding';
  return 'Seedling';
}

export function getLastTendedDate(post: Post): string {
  return post.lastmod || post.date;
}

export function getGrowthStageMeta(stage: GrowthStage): GrowthStageMeta {
  switch (stage) {
    case 'Evergreen':
      return {
        stage: 'Evergreen',
        barClass: 'bg-[#00875A] dark:bg-[#30D158]',
        description: 'Reference monograph verified across multiple revisions and hardware baselines.',
        textClass: 'text-[#00875A] dark:text-[#30D158]',
      };
    case 'Budding':
      return {
        stage: 'Budding',
        barClass: 'bg-[#0052FF] dark:bg-[#3B82F6]',
        description: 'Actively maintained playbook updated with ongoing toolchain benchmarks.',
        textClass: 'text-[#0052FF] dark:text-[#3B82F6]',
      };
    default:
      return {
        stage: 'Seedling',
        barClass: 'bg-[#8E8E93] dark:bg-[#71717A]',
        description: 'Initial technical dispatch tracking a live engineering transition.',
        textClass: 'text-[#6E6E73] dark:text-[#A1A1AA]',
      };
  }
}

export function extractArticleSlugFromHref(href: string): string | null {
  const cleaned = href.trim().replace(/^#/, '');
  const match = cleaned.match(/^\/posts\/(?:\d{4}\/)?([a-z0-9-]+)\/?$/i);
  return match ? match[1].toLowerCase() : null;
}

export function extractInternalSlugs(markdown: string): string[] {
  const pattern = /\]\((?:#)?\/posts\/(?:\d{4}\/)?([a-z0-9-]+)\/?\)/gi;
  const slugs: string[] = [];
  const seen = new Set<string>();
  let m: RegExpExecArray | null;
  while ((m = pattern.exec(markdown)) !== null) {
    const s = m[1].toLowerCase();
    if (!seen.has(s)) {
      seen.add(s);
      slugs.push(s);
    }
  }
  return slugs;
}

export function buildGardenConnections(
  targetPost: Post,
  allPosts: Post[],
  labGear: LabGearItem[]
): GardenConnections {
  const bySlug = new Map<string, Post>();
  for (const p of allPosts) {
    if (!p.draft) {
      bySlug.set(p.slug.toLowerCase(), p);
    }
  }

  const targetSlug = targetPost.slug.toLowerCase();
  const outgoingSlugs = extractInternalSlugs(targetPost.body);
  const outgoing: Post[] = [];
  for (const s of outgoingSlugs) {
    if (s === targetSlug) continue;
    const match = bySlug.get(s);
    if (match) outgoing.push(match);
  }

  const backlinks: Post[] = [];
  for (const candidate of allPosts) {
    if (candidate.draft || candidate.slug.toLowerCase() === targetSlug) continue;
    const refs = extractInternalSlugs(candidate.body);
    if (refs.includes(targetSlug)) {
      backlinks.push(candidate);
    }
  }
  backlinks.sort((a, b) => getLastTendedDate(b).localeCompare(getLastTendedDate(a)));

  const explicitIds = new Set(targetPost.benchIds || []);
  const benchRigs = labGear.filter(
    (item) =>
      item.reviewSlug === targetPost.slug ||
      (item.relatedSlugs && item.relatedSlugs.includes(targetPost.slug)) ||
      explicitIds.has(item.id)
  );

  return { outgoing, backlinks, benchRigs };
}

export const DESK_MOC_CONFIG: Record<NavSection, DeskMocConfig> = {
  'AI Systems': {
    anchorSlug: 'running-32b-reasoning-models-locally-vram-quantization',
    thesis:
      'Start with local KV-cache memory sizing, validate physical silicon bandwidth before buying hardware, isolate agent shells, and harden multi-user APIs before shipping.',
    learningPath: [
      {
        slug: 'running-32b-reasoning-models-locally-vram-quantization',
        stepLabel: '01 · Local Baseline',
        rationale: 'Budget weights plus Q8_0 KV cache cleanly inside 24 GB VRAM or unified workstations.',
      },
      {
        slug: 'npu-tops-vs-memory-bandwidth-ai-laptops',
        stepLabel: '02 · Silicon Limits',
        rationale: 'Check DRAM bus bandwidth physics before sizing local inference laptops.',
      },
      {
        slug: 'sandboxing-ai-coding-agents-linux-workstations',
        stepLabel: '03 · Host Isolation',
        rationale: 'Confine terminal coding agents inside 1.8 ms bubblewrap user namespaces.',
      },
      {
        slug: 'production-hardening-ai-prototype-apps',
        stepLabel: '04 · Production Gates',
        rationale: 'Prevent connection pool exhaustion, double-billing races, and token-spend spikes.',
      },
    ],
  },
  Engineering: {
    anchorSlug: 'ai-code-verification-deficit-ci-gates',
    thesis:
      'Move verification left with strict contracts and mutation gates, understand failure modes under load, and master empirical runtime profiling when systems misbehave.',
    learningPath: [
      {
        slug: 'ai-code-verification-deficit-ci-gates',
        stepLabel: '01 · Verification Gates',
        rationale: 'Separate specs from implementation and enforce diff-scoped mutation testing.',
      },
      {
        slug: 'debugging-unfamiliar-systems-observability-flamegraphs',
        stepLabel: '02 · Empirical Debugging',
        rationale: 'Pinpoint tail stalls and heap leaks via 99 Hz flamegraphs and off-CPU tracing.',
      },
      {
        slug: 'production-hardening-ai-prototype-apps',
        stepLabel: '03 · Scaling Resilience',
        rationale: 'Audit connection pooling, idempotent writes, and bounded timeouts before launch.',
      },
    ],
  },
  Linux: {
    anchorSlug: 'sandboxing-ai-coding-agents-linux-workstations',
    thesis:
      'Combine Wayland-native compositor hygiene with sub-millisecond kernel namespaces and cgroups v2 budgets so your workstation stays deterministic.',
    learningPath: [
      {
        slug: 'pop-os-2604-cosmic-112-wayland-crossover',
        stepLabel: '01 · Compositor Stack',
        rationale: 'Audit Wayland readiness, Rust desktop utilities, and XWayland bridge fallbacks.',
      },
      {
        slug: 'sandboxing-ai-coding-agents-linux-workstations',
        stepLabel: '02 · Kernel Isolation',
        rationale: 'Deny home-directory access by default and scope agent CPU/RAM via systemd-run.',
      },
    ],
  },
  Silicon: {
    anchorSlug: 'npu-tops-vs-memory-bandwidth-ai-laptops',
    thesis:
      'Ignore headline NPU TOPS marketing and size client hardware around sustained DRAM bandwidth, KV-cache capacity, and thermal soak performance.',
    learningPath: [
      {
        slug: 'npu-tops-vs-memory-bandwidth-ai-laptops',
        stepLabel: '01 · Bandwidth Physics',
        rationale: 'Understand why decode is memory-bound while prefill is compute-bound.',
      },
      {
        slug: 'running-32b-reasoning-models-locally-vram-quantization',
        stepLabel: '02 · Runtime Allocation',
        rationale: 'Map unified DRAM ceilings directly to practical 14B–32B quantization tiers.',
      },
    ],
  },
  Security: {
    anchorSlug: 'defending-voice-cloning-phishing-hardware-keys',
    thesis:
      'Close origin-relay phishing, synthetic voice coercion, and compromised host credentials with hardware-bound FIDO2 keys and sandboxed runtimes.',
    learningPath: [
      {
        slug: 'defending-voice-cloning-phishing-hardware-keys',
        stepLabel: '01 · Origin-Bound Identity',
        rationale: 'Replace SMS/TOTP fallbacks with dual physical FIDO2 keys and ed25519-sk SSH.',
      },
      {
        slug: 'sandboxing-ai-coding-agents-linux-workstations',
        stepLabel: '02 · Credential Isolation',
        rationale: 'Ensure untrusted dependencies and agents never touch ~/.ssh or cloud tokens.',
      },
      {
        slug: 'offline-local-first-workflows-sqlite-fts5',
        stepLabel: '03 · Custody & Provenance',
        rationale: 'Retain verifiable local markdown archives in Git outside vendor lock-in.',
      },
    ],
  },
  Workflows: {
    anchorSlug: 'offline-local-first-workflows-sqlite-fts5',
    thesis:
      'Keep working memory durable in open plaintext files backed by disposable local search indexes and offline model routing.',
    learningPath: [
      {
        slug: 'offline-local-first-workflows-sqlite-fts5',
        stepLabel: '01 · Local-First Vault',
        rationale: 'Combine Git-tracked Markdown with 3.4 ms SQLite FTS5 BM25 retrieval.',
      },
      {
        slug: 'running-32b-reasoning-models-locally-vram-quantization',
        stepLabel: '02 · Offline Synthesis',
        rationale: 'Pair local FTS5 excerpts with air-gapped 32B models over 127.0.0.1.',
      },
      {
        slug: 'defending-voice-cloning-phishing-hardware-keys',
        stepLabel: '03 · Release Signing',
        rationale: 'Protect long-term repositories and releases with FIDO2 hardware signatures.',
      },
    ],
  },
};
