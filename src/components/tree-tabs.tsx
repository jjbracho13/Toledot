"use client";

import { useState } from "react";
import { InteractiveTree } from "./interactive-tree";
import type { FamilyTreeNode } from "@/lib/family-tree";

export function TreeTabs({
  ancestorTree,
  descendantTree,
}: {
  ancestorTree: FamilyTreeNode | null;
  descendantTree: FamilyTreeNode | null;
}) {
  const [tab, setTab] = useState<"ancestors" | "descendants">("descendants");
  const tree = tab === "ancestors" ? ancestorTree : descendantTree;

  return (
    <div>
      <div className="mb-4 inline-flex rounded-lg border border-line bg-surface/70 p-0.5" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "descendants"}
          onClick={() => setTab("descendants")}
          className={`rounded-md px-3.5 py-2 text-xs font-semibold transition ${
            tab === "descendants" ? "bg-accent text-white" : "text-muted hover:text-fg"
          }`}
        >
          Descendencia
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "ancestors"}
          onClick={() => setTab("ancestors")}
          className={`rounded-md px-3.5 py-2 text-xs font-semibold transition ${
            tab === "ancestors" ? "bg-accent text-white" : "text-muted hover:text-fg"
          }`}
        >
          Ascendencia
        </button>
      </div>
      {tree ? (
        <InteractiveTree root={tree} ancestors={tab === "ancestors"} />
      ) : (
        <p className="text-sm text-muted">No hay datos suficientes para dibujar este árbol.</p>
      )}
    </div>
  );
}
