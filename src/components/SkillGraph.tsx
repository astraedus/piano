"use client";
// Skill-graph view — React-Flow DAG render of the active instrument's skill tree.
//
// xyflow is client-only (touches window/ResizeObserver) so this whole module is
// 'use client' and is mounted via next/dynamic({ ssr:false }) from
// SkillGraphView (per Next 16 lazy-loading guide: ssr:false must live inside a
// Client Component). It reads nodes from the instrument module, derives the
// view-model + dagre layout in the pure skillGraphLayout helper, and writes
// node-progress mutations through the AppState hook.
//
// Instrument filter: a LOCAL view filter (does NOT mutate state.instrument), so
// you can inspect the guitar tree without switching your active profile. It
// defaults to the active instrument. (plan §2.3 left this to implementer's call.)

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Background,
  Controls,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
} from "@xyflow/react";
import type { Edge, Node, NodeMouseHandler } from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import { useAppState } from "@/hooks/useAppState";
import { getModuleSync } from "@/lib/instrumentRegistry";
import { isModuleRegistered } from "@/lib/instrumentRegistry";
import { difficultyVerdict, isFluent, markNodeProgress, resolveStatus } from "@/lib/skillTree";
import { bestBpmForNode } from "@/lib/bestBpm";
import {
  buildLaidOutGraph,
  nodesForInstrument,
} from "@/lib/skillGraphLayout";
import type { GraphInstrumentFilter, PathView } from "@/lib/skillGraphLayout";
import type { LearningPath } from "@/lib/pathFilter";
import type { Instrument } from "@/lib/types";
import { SkillGraphNode } from "@/components/SkillGraphNode";
import { SkillGraphPanel } from "@/components/SkillGraphPanel";

const NODE_TYPES = { skill: SkillGraphNode };

const EDGE_STYLE: Record<string, { stroke: string; dash?: string }> = {
  locked: { stroke: "var(--bg-rule)", dash: "5 5" },
  traversable: { stroke: "var(--instrument-accent)" },
  learned: { stroke: "var(--instrument-accent-deep)" },
};

// Which instruments to offer as filter pills. We list the canonical two; pills
// for unregistered modules (guitar before P4) are shown disabled.
const FILTER_OPTIONS: { id: GraphInstrumentFilter; label: string }[] = [
  { id: "piano", label: "Piano" },
  { id: "guitar", label: "Guitar" },
];

// V4 Soul-First — path view pills. `id: null` is "All" (no path filter; shows
// every node, theory still gated by the toggle). These are a LOCAL view filter
// only, mirroring the instrument pills: they never persist to AppState.
const PATH_OPTIONS: { id: LearningPath | null; label: string }[] = [
  { id: null, label: "All" },
  { id: "just-play", label: "Just Play" },
  { id: "play-with-soul", label: "Play With Soul" },
  { id: "go-deep", label: "Go Deep" },
];

export function SkillGraph() {
  return (
    <ReactFlowProvider>
      <SkillGraphInner />
    </ReactFlowProvider>
  );
}

function SkillGraphInner() {
  const { state, patch, markFluent } = useAppState();
  // Imperative React-Flow API — used to re-fit the viewport after a layout change.
  // Valid here because SkillGraphInner is a descendant of <ReactFlowProvider>.
  const { fitView } = useReactFlow();
  // Derived like the path/theory filters below: `undefined` follows the saved
  // instrument (so it re-syncs when the persisted profile hydrates after first
  // paint); a pill click sets the override and is never clobbered by hydration.
  const [filterOverride, setFilter] = useState<GraphInstrumentFilter | undefined>(undefined);
  const filter: GraphInstrumentFilter = filterOverride ?? state.instrument;
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // V4 Soul-First — local path/theory view filters. They open on the user's saved
  // intent (undefined path = "All", theory off), but switching here does NOT persist
  // (matches the instrument pill). Going to Go Deep implies theory on; leaving it
  // does not force theory off.
  //
  // Derived from state, not seeded by a useState initializer: an `undefined`
  // override means "follow the saved intent", so the view re-syncs the moment the
  // persisted profile hydrates in (an initializer would capture the PRE-hydration
  // value and never re-sync). Once the user picks a pill / toggles theory the
  // override takes over and is never clobbered by a later hydration (issue #11).
  const [pathOverride, setPathOverride] = useState<LearningPath | null | undefined>(undefined);
  const [theoryOverride, setTheoryOverride] = useState<boolean | undefined>(undefined);
  const pathFilter: LearningPath | null =
    pathOverride !== undefined ? pathOverride : (state.learningPath ?? null);
  const theoryEnabled =
    theoryOverride !== undefined ? theoryOverride : (state.theoryEnabled ?? false);
  const selectPath = useCallback((next: LearningPath | null) => {
    setPathOverride(next);
    if (next === "go-deep") setTheoryOverride(true);
  }, []);

  // Source nodes for the *filtered* instrument. We read the filtered module's
  // skillNodes (which already include shared nodes for that module's instrument).
  const allNodes = useMemo(
    () => getModuleSync(filter)?.skillNodes ?? [],
    [filter],
  );
  // Stable reference for the dep array — `?? {}` would mint a new object each
  // render and defeat the useMemo below.
  const progress = state.skillProgress;

  // Derive the React-Flow view-model + dagre layout. Memoized on the inputs that
  // actually affect it (filter, node set, progress) so we don't re-layout on
  // every render.
  const view: PathView = useMemo(
    () => ({ path: pathFilter ?? undefined, theoryEnabled }),
    [pathFilter, theoryEnabled],
  );

  const { flowNodes, flowEdges, statusById, titleById } = useMemo(() => {
    const prog = progress ?? {};
    const visible = nodesForInstrument(allNodes, filter);
    const { nodes, edges } = buildLaidOutGraph(allNodes, prog, filter, 3, view);
    const statusMap = resolveStatus(visible, prog);
    // Prereq chips name nodes by their theory `title` (the precise term), so the
    // map keeps plain titles regardless of the soul-label shown on the cards.
    const titleMap = new Map(visible.map((n) => [n.id, n.title]));

    const rfNodes: Node[] = nodes.map((n) => ({
      id: n.id,
      type: n.type,
      position: n.position,
      data: n.data,
      selected: n.id === selectedId,
    }));

    const rfEdges: Edge[] = edges.map((e) => {
      const s = EDGE_STYLE[e.kind] ?? EDGE_STYLE.locked;
      return {
        id: e.id,
        source: e.source,
        target: e.target,
        animated: e.kind === "traversable",
        style: {
          stroke: s.stroke,
          strokeWidth: e.kind === "learned" ? 2 : 1.5,
          strokeDasharray: s.dash,
        },
      };
    });

    return {
      flowNodes: rfNodes,
      flowEdges: rfEdges,
      statusById: statusMap,
      titleById: titleMap,
    };
  }, [allNodes, filter, progress, selectedId, view]);

  // Layout signature — a fingerprint of the rendered graph (node set + positions
  // + per-node status). It changes whenever a progress mutation re-derives the
  // graph (statuses flip, the node set or its positions shift) or a filter/path
  // change swaps the node set, but NOT when only `selectedId` changes — selection
  // is deliberately excluded so a node tap never re-fits. We use it to re-fit the
  // viewport so the freshly-laid-out nodes don't drift off-screen (the `fitView`
  // prop only fits on the initial mount, never on subsequent re-layouts).
  const layoutSignature = useMemo(
    () =>
      `${flowNodes.length}|` +
      flowNodes
        .map(
          (n) =>
            `${n.id}@${Math.round(n.position.x)},${Math.round(n.position.y)}:${
              statusById.get(n.id) ?? ""
            }`,
        )
        .join("|"),
    [flowNodes, statusById],
  );

  // Re-fit on every layout change EXCEPT the very first (the `fitView` prop
  // already handles the initial mount, so refitting again would be a redundant
  // double-fit). Guarded by the signature ref so selection-only re-renders, which
  // leave the signature unchanged, never trigger a refit.
  const lastLayoutRef = useRef<string | null>(null);
  useEffect(() => {
    if (lastLayoutRef.current === null) {
      // First settled layout — defer to the initial `fitView` prop.
      lastLayoutRef.current = layoutSignature;
      return;
    }
    if (lastLayoutRef.current === layoutSignature) return;
    lastLayoutRef.current = layoutSignature;
    // Fit on the next frame so React Flow has applied the new node positions.
    const raf = requestAnimationFrame(() => {
      fitView({ padding: 0.2, duration: 300 });
    });
    return () => cancelAnimationFrame(raf);
  }, [layoutSignature, fitView]);

  const selectedNode = useMemo(
    () => allNodes.find((n) => n.id === selectedId) ?? null,
    [allNodes, selectedId],
  );

  const onNodeClick = useCallback<NodeMouseHandler>((_, n) => {
    setSelectedId((cur) => (cur === n.id ? null : n.id));
  }, []);

  const addToToday = useCallback(
    (nodeId: string) => {
      patch({ skillProgress: markNodeProgress(state.skillProgress ?? {}, nodeId) });
    },
    [patch, state.skillProgress],
  );

  const markLearned = useCallback(
    (nodeId: string) => {
      patch({
        skillProgress: markNodeProgress(state.skillProgress ?? {}, nodeId, {
          learned: true,
        }),
      });
    },
    [patch, state.skillProgress],
  );

  // R3/R10 — per-node quality signals for the panel, derived from the selected
  // node's progress snapshot.
  const selectedProgress = selectedNode ? progress?.[selectedNode.id] : undefined;
  const selectedFluent = isFluent(selectedProgress);
  const selectedDifficulty = difficultyVerdict(selectedProgress);
  const selectedBestBpm = selectedNode
    ? bestBpmForNode(selectedNode, progress, state.skillReps)
    : undefined;

  const empty = allNodes.length === 0;
  // All-done: every node in the current (filtered) tree is learned. A modest,
  // honest banner instead of a silently all-green graph.
  const allLearned = !empty && flowNodes.length > 0
    && flowNodes.every((n) => statusById.get(n.id) === "learned");

  return (
    <div className="space-y-4">
      <FilterPills active={filter} onSelectAction={setFilter} />
      <PathPills
        active={pathFilter}
        theoryEnabled={theoryEnabled}
        onSelectPathAction={selectPath}
        onToggleTheoryAction={() => setTheoryOverride(!theoryEnabled)}
      />
      {allLearned && (
        <div
          data-testid="sg-all-done"
          className="rounded-lg border border-[color:var(--rule)] bg-[color:var(--surface)] px-4 py-3 text-sm"
        >
          <span className="font-medium text-[color:var(--ink)]">Every skill in this tree is learned.</span>{" "}
          <span className="text-[color:var(--ink-2)]">Reviews keep it alive — each one comes back for a light pass before it fades.</span>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div
          data-testid="sg-canvas"
          // Remount on instrument OR path/theory change → crossfade + clean re-fit
          // so the dimmed/hidden set settles smoothly instead of jumping.
          key={`${filter}:${pathFilter ?? "all"}:${theoryEnabled ? "t" : "f"}`}
          className="sg-canvas h-[clamp(420px,60vh,640px)] overflow-hidden rounded-xl border border-[color:var(--rule)] bg-[color:var(--surface)]"
          style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.55)" }}
        >
          {empty ? (
            <EmptyState filter={filter} />
          ) : (
            <ReactFlow
              nodes={flowNodes}
              edges={flowEdges}
              nodeTypes={NODE_TYPES}
              onNodeClick={onNodeClick}
              onPaneClick={() => setSelectedId(null)}
              fitView
              fitViewOptions={{ padding: 0.2 }}
              minZoom={0.3}
              maxZoom={1.6}
              proOptions={{ hideAttribution: true }}
              nodesDraggable={false}
              nodesConnectable={false}
            >
              <Background color="var(--bg-rule)" gap={20} size={1} />
              <Controls showInteractive={false} />
            </ReactFlow>
          )}
        </div>

        {selectedNode ? (
          <SkillGraphPanel
            node={selectedNode}
            status={statusById.get(selectedNode.id)}
            statusById={statusById}
            titleById={titleById}
            fluent={selectedFluent}
            difficulty={selectedDifficulty}
            bestBpm={selectedBestBpm}
            onCloseAction={() => setSelectedId(null)}
            onAddToTodayAction={addToToday}
            onMarkLearnedAction={markLearned}
            onMarkFluentAction={markFluent}
          />
        ) : (
          <PanelHint empty={empty} />
        )}
      </div>
    </div>
  );
}

function FilterPills({
  active,
  onSelectAction,
}: {
  active: GraphInstrumentFilter;
  onSelectAction: (id: GraphInstrumentFilter) => void;
}) {
  return (
    <div className="flex gap-2" role="tablist" aria-label="instrument filter">
      {FILTER_OPTIONS.map((opt) => {
        const registered = isModuleRegistered(opt.id as Instrument);
        const isActive = active === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            data-testid={`sg-filter-${opt.id}`}
            disabled={!registered}
            onClick={() => onSelectAction(opt.id)}
            className={
              "rounded-full border px-4 py-1.5 text-sm transition-colors disabled:opacity-40 disabled:cursor-not-allowed " +
              (isActive
                ? "border-[color:var(--instrument-accent)] bg-[color:var(--instrument-accent-bg)] text-[color:var(--instrument-accent-deep)]"
                : "border-[color:var(--rule)] text-[color:var(--ink-3)] hover:text-[color:var(--ink-2)]")
            }
          >
            {opt.label}
            {!registered && <span className="ml-1 text-[10px]">Soon</span>}
          </button>
        );
      })}
    </div>
  );
}

// V4 Soul-First — path view filters (Just Play / Play With Soul / Go Deep) plus a
// theory toggle. LOCAL view filters only; never persisted. Switching re-derives
// the graph (the canvas crossfades via its `key` + `sg-canvas` animation).
function PathPills({
  active,
  theoryEnabled,
  onSelectPathAction,
  onToggleTheoryAction,
}: {
  active: LearningPath | null;
  theoryEnabled: boolean;
  onSelectPathAction: (id: LearningPath | null) => void;
  onToggleTheoryAction: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="learning path filter">
        {PATH_OPTIONS.map((opt) => {
          const isActive = active === opt.id;
          return (
            <button
              key={opt.id ?? "all"}
              type="button"
              role="tab"
              aria-selected={isActive}
              data-testid={`sg-path-${opt.id ?? "all"}`}
              onClick={() => onSelectPathAction(opt.id)}
              className={
                "rounded-full border px-3 py-1 text-xs transition-colors " +
                (isActive
                  ? "border-[color:var(--instrument-accent)] bg-[color:var(--instrument-accent-bg)] text-[color:var(--instrument-accent-deep)]"
                  : "border-[color:var(--rule)] text-[color:var(--ink-3)] hover:text-[color:var(--ink-2)]")
              }
            >
              {opt.label}
            </button>
          );
        })}
      </div>
      <label
        className="ml-1 inline-flex cursor-pointer select-none items-center gap-1.5 rounded-full border border-[color:var(--rule)] px-3 py-1 text-xs text-[color:var(--ink-2)]"
        data-testid="sg-theory-toggle"
      >
        <input
          type="checkbox"
          checked={theoryEnabled}
          onChange={onToggleTheoryAction}
          className="accent-[color:var(--instrument-accent)]"
          aria-label="show music theory nodes"
        />
        Theory
      </label>
    </div>
  );
}

function EmptyState({ filter }: { filter: GraphInstrumentFilter }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 p-8 text-center">
      <p className="font-serif text-lg text-[color:var(--ink)]">No skills here yet</p>
      <p className="text-sm text-[color:var(--ink-3)]">
        The {filter} tree hasn&apos;t been planted yet. It&apos;s coming.
      </p>
    </div>
  );
}

function PanelHint({ empty }: { empty: boolean }) {
  if (empty) return null;
  return (
    <div className="hidden rounded-xl border border-dashed border-[color:var(--rule)] bg-[color:var(--surface)] p-5 text-sm text-[color:var(--ink-3)] lg:block">
      <p>Tap a node to see its drill, what it unlocks, and add it to today.</p>
    </div>
  );
}
