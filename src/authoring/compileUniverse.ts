import { parseCapoeiraUniverseJson } from '../domain/schema.js';
import { compileMirrorMovement, compileMovementRecipe, compileVariantMovement } from './compile/movement.js';
import type {
  AuthoredPoseAtom,
  CompiledUniverseJson,
  MirrorMovementRecipe,
  MovementDefinition,
  MovementRecipe,
  PoseCatalog,
  UniverseMetadata,
  VariantMovementRecipe,
} from './types.js';
import {
  AuthoringValidationError,
  validateRecipeShape,
  validateTechniqueGrammar,
} from './validate/grammar.js';

export { AuthoringValidationError };
export { validateRecipe } from './validate/grammar.js';

export type CompileUniverseInput = {
  poseAtoms: AuthoredPoseAtom[];
  movements: MovementDefinition[];
  metadata: UniverseMetadata;
};

export function compileUniverse(input: CompileUniverseInput): CompiledUniverseJson {
  assertUniqueIds(input.poseAtoms, 'pose_atoms');
  assertUniqueIds(input.movements, 'movement recipes');

  const rawPoseById = new Map(input.poseAtoms.map((pose) => [pose.id, pose]));
  const stanceByPoseId = new Map(input.poseAtoms.map((pose) => [pose.id, pose.stance]));
  const normalRecipes = input.movements.filter((m): m is MovementRecipe => m.type === 'movement');
  const variantRecipes = input.movements.filter((m): m is VariantMovementRecipe => m.type === 'variant');
  const mirrorRecipes = input.movements.filter((m): m is MirrorMovementRecipe => m.type === 'mirror');

  for (const recipe of normalRecipes) {
    validateRecipeShape(recipe, rawPoseById);
  }

  const compiledMovements = normalRecipes.map((recipe) => compileMovementRecipe(recipe, stanceByPoseId));
  const compiledById = new Map(compiledMovements.map((m) => [m.id, m]));
  const baseRecipes = new Map(normalRecipes.map((r) => [r.id, r]));

  const variantMovements = variantRecipes.map((recipe) => {
    const compiled = compileVariantMovement(recipe, compiledById, baseRecipes, stanceByPoseId);
    compiledById.set(compiled.id, compiled);
    return compiled;
  });

  const mirroredMovements = mirrorRecipes.map((recipe) => compileMirrorMovement(recipe, compiledById));

  const universe: CompiledUniverseJson = {
    id: input.metadata.id,
    name: input.metadata.name,
    pose_atoms: input.poseAtoms,
    movements: [...compiledMovements, ...variantMovements, ...mirroredMovements],
    sequences: input.metadata.sequences,
    dialogues: input.metadata.dialogues,
    rhythms: input.metadata.rhythms,
    lineages: input.metadata.lineages,
  };

  const parsed = parseCapoeiraUniverseJson(universe);
  const catalog: PoseCatalog = {
    rawPoseAtoms: input.poseAtoms,
    resolvedPoseAtoms: parsed.pose_atoms,
    rawPoseById,
    resolvedPoseById: new Map(parsed.pose_atoms.map((pose) => [pose.id, pose])),
  };
  validateTechniqueGrammar(normalRecipes, catalog);
  return universe;
}

function assertUniqueIds(items: Array<{ id: string }>, label: string): void {
  const seen = new Set<string>();
  for (const item of items) {
    if (seen.has(item.id)) throw new AuthoringValidationError(`${label} contains duplicate id ${item.id}`);
    seen.add(item.id);
  }
}
