// Concepts that need code (PILLOW_BRIEF 4.1): those a built lesson's fast approach teaches. They can't
// become understood until the student has written a working solution that uses them. The content
// layer registers them (it knows the lessons); the student model reads them.
import type { ConceptId } from "./concepts";

const needsCode = new Set<ConceptId>();

export function registerCodeConcepts(concepts: Iterable<ConceptId>) {
  for (const c of concepts) needsCode.add(c);
}

export const conceptNeedsCode = (c: ConceptId) => needsCode.has(c);
