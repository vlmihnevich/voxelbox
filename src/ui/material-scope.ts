import type { EditorSession } from "../editor/session.ts";
import type { Project } from "../scene/project.ts";
import { allIndices } from "../editor/colors.ts";
import { materialSchema, supportsEmission, type Material } from "../model/materials.ts";

type Owner = Project | EditorSession;
type OwnerContext = { getProject?(): Project; getSession(): Owner };
type IndexContext = OwnerContext & { getIndices?(): readonly number[] } & (
    { getIndex(): number } | { getColor(): number }
  );

// This switch affects material edits only. Never replace the user's palette
// selection or carry an all-colours edit across opening a different project.
const scopes = new WeakMap<Owner, { all: boolean }>();
export function materialScope(ctx: OwnerContext) {
  const owner = ctx.getProject?.() ?? ctx.getSession();
  let scope = scopes.get(owner);
  if (!scope) {
    scope = { all: false };
    scopes.set(owner, scope);
  }
  return scope;
}
export function materialIndices(ctx: IndexContext, all = materialScope(ctx).all) {
  return all
    ? allIndices
    : (ctx.getIndices?.() ?? ["getIndex" in ctx ? ctx.getIndex() : ctx.getColor()]);
}
export function supportsProperty(m: Material, key: keyof Material) {
  if (!Object.hasOwn(materialSchema[m.type], key)) return false;
  if (key === "phase") return m.medium === "scatter" || m.medium === "sss";
  if (key === "emission" || key === "flux") return supportsEmission(m);
  return true;
}
