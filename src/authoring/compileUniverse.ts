import { movementPoseOrder, parseCapoeiraUniverseJson } from '../domain/schema.js';
import type {
  CanonicalPose,
  CanonicalPoseId,
  GingaSide,
  Movement,
  MovementCheckpointAnnotation,
  MovementParameters,
  MovementPattern,
  MovementPatternStep,
  PoseInterface,
  PoseMarker,
  Stance,
  Transition,
} from '../domain/types.js';
import type {
  AuthoredPoseAtom,
  CompiledUniverseJson,
  MirrorMovementRecipe,
  MovementCheckpoint,
  MovementDefinition,
  MovementRecipe,
  PatternStepDefaults,
  PatternStepInput,
  PoseCatalog,
  UniverseMetadata,
} from './types.js';

export type CompileUniverseInput = {
  poseAtoms: AuthoredPoseAtom[];
  movements: MovementDefinition[];
  metadata: UniverseMetadata;
};

export class AuthoringValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthoringValidationError';
  }
}

export function compileUniverse(input: CompileUniverseInput): CompiledUniverseJson {
  assertUniqueIds(input.poseAtoms, 'pose_atoms');
  assertUniqueIds(input.movements, 'movement recipes');

  const rawPoseById = new Map(input.poseAtoms.map((pose) => [pose.id, pose]));
  const normalRecipes = input.movements.filter((movement): movement is MovementRecipe => movement.type === 'movement');
  const mirrorRecipes = input.movements.filter((movement): movement is MirrorMovementRecipe => movement.type === 'mirror');

  for (const recipe of normalRecipes) {
    validateRecipeShape(recipe, rawPoseById);
  }

  const compiledMovements = normalRecipes.map((recipe) => compileMovementRecipe(recipe, rawPoseById));
  const compiledById = new Map(compiledMovements.map((movement) => [movement.id, movement]));
  const mirroredMovements = mirrorRecipes.map((recipe) => compileMirrorMovement(recipe, compiledById));

  const universe: CompiledUniverseJson = {
    id: input.metadata.id,
    name: input.metadata.name,
    pose_atoms: input.poseAtoms,
    movements: [...compiledMovements, ...mirroredMovements],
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

function compileMovementRecipe(recipe: MovementRecipe, rawPoseById: ReadonlyMap<CanonicalPoseId, AuthoredPoseAtom>): Movement {
  const poseOrder = recipe.sequence.map((checkpoint) => checkpoint.pose);
  const pose_interface = poseInterfaceFromOrder(poseOrder);
  const inverse = recipe.kind === 'reversible_pose_function'
    ? {
        id: `${recipe.id}_inverse`,
        pose_interface: poseInterfaceFromOrder([...poseOrder].reverse()),
      }
    : undefined;

  return {
    id: recipe.id,
    name: recipe.name,
    kind: recipe.kind,
    parameters: recipe.parameters,
    pose_interface,
    inverse,
    rhythm_contract: recipe.rhythm_contract,
    lineage_dialect: recipe.lineage_dialect,
    transitions: compileTransitions(recipe),
    pattern: compilePattern(recipe, rawPoseById),
    checkpoint_annotations: compileCheckpointAnnotations(recipe),
  };
}

function compileMirrorMovement(
  recipe: MirrorMovementRecipe,
  compiledById: ReadonlyMap<string, Movement>,
): Movement {
  const source = compiledById.get(recipe.mirror_of);
  if (!source) {
    fail(`Mirror movement ${recipe.id} references missing source movement ${recipe.mirror_of}`);
  }
  const sourceOrder = movementPoseOrder(source);
  const mirroredOrder = sourceOrder.map((poseId) => `${poseId}_MIRROR`);

  return {
    id: recipe.id,
    name: recipe.name,
    kind: source.kind,
    parameters: {
      ...source.parameters,
      direction: mirrorDirection(source.parameters.direction),
    },
    pose_interface: poseInterfaceFromOrder(mirroredOrder),
    mirror_of: recipe.mirror_of,
    rhythm_contract: source.rhythm_contract,
    lineage_dialect: source.lineage_dialect,
  };
}

function poseInterfaceFromOrder(poseOrder: CanonicalPoseId[]): PoseInterface {
  if (poseOrder.length < 2) {
    fail('A movement sequence must include at least entry and exit checkpoints');
  }
  return {
    entry: poseOrder[0],
    through: poseOrder.slice(1, -1),
    exit: poseOrder[poseOrder.length - 1],
  };
}

function compileTransitions(recipe: MovementRecipe): Transition[] {
  const transitions: Transition[] = [];
  for (let index = 0; index < recipe.sequence.length - 1; index += 1) {
    const from = recipe.sequence[index];
    const to = recipe.sequence[index + 1];
    const metadata = to.transition;
    transitions.push({
      id: metadata?.id ?? `${recipe.id}_t${index + 1}`,
      from: from.pose,
      to: to.pose,
      description: metadata?.description,
      momentum: metadata?.momentum,
      rhythm_count: metadata?.rhythm_count ?? index + 1,
    });
  }
  return transitions;
}

function compilePattern(
  recipe: MovementRecipe,
  rawPoseById: ReadonlyMap<CanonicalPoseId, AuthoredPoseAtom>,
): MovementPattern {
  const authoredSteps = recipe.pattern_steps;
  const steps = authoredSteps
    ? authoredSteps.map((step, index) => finalizePatternStep(step, {
        id: `${recipe.id}-p${index + 1}`,
        label: step.label ?? `Step ${index + 1}`,
      }))
    : recipe.sequence.flatMap((checkpoint, index) => {
        const step = patternStepFromCheckpoint(recipe, checkpoint, index, rawPoseById);
        return step ? [step] : [];
      });

  return {
    owner_aliases: recipe.aliases ?? [],
    start_end_parity: recipe.start_end_parity,
    steps,
    notes: recipe.pattern_notes,
  };
}

function patternStepFromCheckpoint(
  recipe: MovementRecipe,
  checkpoint: MovementCheckpoint,
  index: number,
  rawPoseById: ReadonlyMap<CanonicalPoseId, AuthoredPoseAtom>,
): MovementPatternStep | undefined {
  if (checkpoint.pattern === false) return undefined;

  const pose = rawPoseById.get(checkpoint.pose);
  const shouldInclude =
    checkpoint.pattern === true ||
    typeof checkpoint.pattern === 'object' ||
    checkpoint.movement_ref !== undefined ||
    checkpoint.canonical_pose_ref !== undefined ||
    checkpoint.stance !== undefined;

  if (!shouldInclude) return undefined;

  const patternInput = typeof checkpoint.pattern === 'object' ? checkpoint.pattern : {};
  const ginga_side = patternInput.ginga_side ?? pose?.stance.ginga_side;
  const canonical_pose_ref = patternInput.canonical_pose_ref ?? checkpoint.canonical_pose_ref;
  const movement_ref = patternInput.movement_ref ?? checkpoint.movement_ref;

  return finalizePatternStep(patternInput, {
    id: `${recipe.id}-p${index + 1}`,
    label: checkpoint.label ?? actionLabel(checkpoint.action),
    ginga_side,
    movement_ref,
    canonical_pose_ref: movement_ref || ginga_side ? canonical_pose_ref : canonical_pose_ref ?? checkpoint.pose,
  });
}

function finalizePatternStep(input: PatternStepInput, defaults: PatternStepDefaults): MovementPatternStep {
  return {
    id: input.id ?? defaults.id,
    label: input.label ?? defaults.label,
    ginga_side: input.ginga_side ?? defaults.ginga_side,
    front_limbs: input.front_limbs ?? [],
    back_limbs: input.back_limbs ?? [],
    movement_ref: input.movement_ref ?? defaults.movement_ref,
    canonical_pose_ref: input.canonical_pose_ref ?? defaults.canonical_pose_ref,
    notes: input.notes,
  };
}

function compileCheckpointAnnotations(recipe: MovementRecipe): MovementCheckpointAnnotation[] {
  return recipe.sequence.map((checkpoint, index) => {
    const required = checkpoint.required ?? true;
    const markers = [...(checkpoint.markers ?? [])];
    if (!required) {
      markers.push({
        kind: 'optional',
        label: 'optional',
        notes: checkpoint.optional_reason,
      });
    }
    return {
      ordinal: index + 1,
      pose: checkpoint.pose,
      action: checkpoint.action,
      required,
      markers,
      movement_ref: checkpoint.movement_ref,
      label: checkpoint.label,
    };
  });
}

function validateRecipeShape(
  recipe: MovementRecipe,
  rawPoseById: ReadonlyMap<CanonicalPoseId, AuthoredPoseAtom>,
): void {
  if (recipe.sequence.length < 2) {
    fail(`${recipe.id} must include at least entry and exit checkpoints`);
  }
  recipe.sequence.forEach((checkpoint, index) => {
    if (!rawPoseById.has(checkpoint.pose)) {
      fail(`${recipe.id}.sequence[${index}] references missing pose atom ${checkpoint.pose}`);
    }
    if (checkpoint.required === false && !checkpoint.optional_reason) {
      fail(`${recipe.id}.sequence[${index}] is optional and must include optional_reason`);
    }
  });

  if (recipe.kind === 'cyclic_oscillation' && recipe.sequence[0].pose !== recipe.sequence.at(-1)?.pose) {
    fail(`${recipe.id} is cyclic and must exit through the same pose atom it entered`);
  }
}

function validateTechniqueGrammar(recipes: MovementRecipe[], catalog: PoseCatalog): void {
  validateMovementParity(recipes, catalog.resolvedPoseById);
  validateGroundContacts(catalog.resolvedPoseAtoms);
  validateKickOrder(recipes);
  validateDoubleLoadPolicy(recipes);
  validateGlobalOptionality(catalog.rawPoseAtoms);
}

function validateMovementParity(
  recipes: MovementRecipe[],
  resolvedPoseById: ReadonlyMap<CanonicalPoseId, CanonicalPose>,
): void {
  for (const recipe of recipes) {
    const entry = resolvedPoseById.get(recipe.sequence[0].pose);
    const exit = resolvedPoseById.get(recipe.sequence[recipe.sequence.length - 1].pose);
    if (!entry || !exit) continue;
    const same = sameStance(entry.stance, exit.stance);
    if (recipe.start_end_parity === 'same' && !same) {
      fail(`${recipe.id} declares same start/end parity but entry and exit stances differ`);
    }
    if (recipe.start_end_parity === 'opposite' && !oppositeGingaSide(entry.stance, exit.stance)) {
      fail(`${recipe.id} declares opposite start/end parity but entry and exit ginga sides do not differ`);
    }
  }
}

function validateGroundContacts(poses: CanonicalPose[]): void {
  for (const pose of poses) {
    const groundedFootJoints: Array<{ y: number }> = [];
    if (pose.body.ground_contacts.includes('left_foot')) {
      groundedFootJoints.push(pose.joints.left_ankle);
    }
    if (pose.body.ground_contacts.includes('right_foot')) {
      groundedFootJoints.push(pose.joints.right_ankle);
    }

    if (groundedFootJoints.length > 0 && !isLegacyGingaRenderPose(pose.id)) {
      const groundY = Math.min(...groundedFootJoints.map((joint) => joint.y));
      groundedFootJoints.forEach((joint) => {
        if (Math.abs(joint.y - groundY) > 0.12) {
          fail(`${pose.id} marks a foot grounded while its ankle is too high above the grounded foot line`);
        }
      });
    }

    if (pose.role === 'ginga_stance') {
      const ankleWidth = Math.abs(pose.joints.left_ankle.x - pose.joints.right_ankle.x);
      const shoulderWidth = Math.abs(pose.joints.left_shoulder.x - pose.joints.right_shoulder.x);
      if (ankleWidth <= shoulderWidth * 1.05) {
        fail(`${pose.id} must keep an athletic ginga base wider than shoulder width`);
      }
    }

    if (pose.id === 'COCORINHA') {
      const hasSupportHand =
        pose.body.ground_contacts.includes('left_hand') || pose.body.ground_contacts.includes('right_hand');
      const hasGuardHands =
        pose.joints.left_wrist.y >= pose.joints.pelvis.y && pose.joints.right_wrist.y >= pose.joints.pelvis.y;
      if (!hasSupportHand && !hasGuardHands) {
        fail('COCORINHA must choose either ground-support hands or deliberate guarda hands');
      }
    }
  }
}

function validateKickOrder(recipes: MovementRecipe[]): void {
  const byId = new Map(recipes.map((recipe) => [recipe.id, recipe]));
  const mlf = byId.get('meia_lua_de_frente');
  if (mlf) assertActionsPresent(mlf, ['base_entry', 'load', 'lift', 'arc_peak', 'follow_through', 'recovery', 'base_exit']);

  const queixada = byId.get('queixada');
  if (queixada) {
    assertActionsPresent(queixada, ['base_entry', 'arc_peak', 'impact', 'base_exit']);
    const arcIndex = actionIndex(queixada, 'arc_peak');
    const hasSetupBeforeArc = queixada.sequence
      .slice(0, arcIndex)
      .some((checkpoint) => ['load', 'cross_step', 'esquiva'].includes(checkpoint.action));
    if (!hasSetupBeforeArc) {
      fail('queixada must include load/cross_step/esquiva before arc_peak');
    }
  }

  const bencao = byId.get('bencao');
  if (bencao) assertActionsInOrder(bencao, ['base_entry', 'load', 'impact', 'recovery', 'base_exit']);
}

function assertActionsPresent(recipe: MovementRecipe, requiredActions: string[]): void {
  const actionSet = new Set(recipe.sequence.map((checkpoint) => checkpoint.action));
  for (const action of requiredActions) {
    if (!actionSet.has(action)) {
      fail(`${recipe.id} must include action ${action}`);
    }
  }
}

function validateDoubleLoadPolicy(recipes: MovementRecipe[]): void {
  const queixada = recipes.find((recipe) => recipe.id === 'queixada');
  if (!queixada) return;
  const hasStepFienta = queixada.sequence.some((checkpoint) => checkpoint.pose === 'STEP_FIENTA');
  const hasException = Boolean(
    queixada.teaching_exception || queixada.sequence.some((checkpoint) => checkpoint.teaching_exception),
  );
  if (hasStepFienta && !hasException) {
    fail('queixada must not include STEP_FIENTA unless an owner-approved teaching exception is declared');
  }
}

function validateGlobalOptionality(poses: AuthoredPoseAtom[]): void {
  const optionalPose = poses.find((pose) => pose.markers?.some((marker) => marker.kind === 'optional'));
  if (optionalPose) {
    fail(`${optionalPose.id} carries a global optional marker; movement-local optionality belongs in recipes`);
  }
}

function assertActionsInOrder(recipe: MovementRecipe, requiredActions: string[]): void {
  let cursor = -1;
  for (const action of requiredActions) {
    const nextIndex = recipe.sequence.findIndex((checkpoint, index) => index > cursor && checkpoint.action === action);
    if (nextIndex === -1) {
      fail(`${recipe.id} must include action order: ${requiredActions.join(' -> ')}`);
    }
    cursor = nextIndex;
  }
}

function actionIndex(recipe: MovementRecipe, action: string): number {
  return recipe.sequence.findIndex((checkpoint) => checkpoint.action === action);
}

function actionLabel(action: string): string {
  return action
    .split('_')
    .map((word) => word[0]?.toUpperCase() + word.slice(1))
    .join(' ');
}

function sameStance(a: Stance, b: Stance): boolean {
  return a.id === b.id && a.ginga_side === b.ginga_side;
}

function oppositeGingaSide(a: Stance, b: Stance): boolean {
  return Boolean(a.ginga_side && b.ginga_side && a.ginga_side !== b.ginga_side);
}

function mirrorDirection(direction: MovementParameters['direction']): MovementParameters['direction'] {
  if (direction === 'left_to_right') return 'right_to_left';
  if (direction === 'right_to_left') return 'left_to_right';
  return 'neutral';
}

function assertUniqueIds(items: Array<{ id: string }>, label: string): void {
  const seen = new Set<string>();
  for (const item of items) {
    if (seen.has(item.id)) fail(`${label} contains duplicate id ${item.id}`);
    seen.add(item.id);
  }
}

function fail(message: string): never {
  throw new AuthoringValidationError(message);
}

function isLegacyGingaRenderPose(poseId: CanonicalPoseId): boolean {
  return poseId === 'GINGA_RLB' || poseId === 'GINGA_LLB';
}
