import {
  ACTION_VOCABULARY,
  type CanonicalPose,
  type CanonicalPoseId,
  type MovementAction,
  type Stance,
} from '../../domain/types.js';
import type {
  AuthoredPoseAtom,
  MovementRecipe,
  PoseCatalog,
  ValidationException,
} from '../types.js';

export class AuthoringValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthoringValidationError';
  }
}

export function validateRecipe(recipe: MovementRecipe, poseCatalog: PoseCatalog): void {
  validateRecipeShape(recipe, poseCatalog.rawPoseById);
}

export function validateRecipeShape(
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
    if (!(checkpoint.action in ACTION_VOCABULARY)) {
      fail(`${recipe.id}.sequence[${index}] uses unknown action '${checkpoint.action}'; add it to ACTION_VOCABULARY in domain/types.ts`);
    }
    if (checkpoint.required === false && !checkpoint.optional_reason) {
      fail(`${recipe.id}.sequence[${index}] is optional and must include optional_reason`);
    }
  });

  if (recipe.kind === 'cyclic_oscillation' && recipe.sequence[0].pose !== recipe.sequence.at(-1)?.pose) {
    fail(`${recipe.id} is cyclic and must exit through the same pose atom it entered`);
  }
}

export function validateTechniqueGrammar(recipes: MovementRecipe[], catalog: PoseCatalog): void {
  validateMovementParity(recipes, catalog.resolvedPoseById);
  validateGroundContacts(catalog.resolvedPoseAtoms, catalog.rawPoseById);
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

export function validateGroundContacts(poses: CanonicalPose[], rawPoseById?: ReadonlyMap<CanonicalPoseId, AuthoredPoseAtom>): void {
  for (const pose of poses) {
    const groundedFootJoints: Array<{ y: number }> = [];
    if (pose.body.ground_contacts.includes('left_foot')) {
      groundedFootJoints.push(pose.joints.left_ankle);
    }
    if (pose.body.ground_contacts.includes('right_foot')) {
      groundedFootJoints.push(pose.joints.right_ankle);
    }

    const rawPose = rawPoseById?.get(pose.id);
    const exceptions = rawPose?.validation_exceptions ?? [];
    const skipGroundContact = exceptions.some((e) => e.rule === 'ground_contact_tolerance');

    if (groundedFootJoints.length > 0 && !skipGroundContact) {
      const groundY = Math.min(...groundedFootJoints.map((joint) => joint.y));
      groundedFootJoints.forEach((joint) => {
        if (Math.abs(joint.y - groundY) > 0.12) {
          fail(`${pose.id} marks a foot grounded while its ankle is too high above the grounded foot line`);
        }
      });
    }

    const skipGingaWidth = exceptions.some((e) => e.rule === 'ginga_base_width');
    if (pose.role === 'ginga_stance' && !skipGingaWidth) {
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
  // Generic phase-order check: entry* → setup* → load* → peak? → impact? → recovery* → exit*
  const PHASE_ORDER = ['entry', 'setup', 'load', 'peak', 'impact', 'recovery', 'exit'] as const;
  for (const recipe of recipes) {
    let maxPhaseIndex = -1;
    for (const checkpoint of recipe.sequence) {
      const phase = ACTION_VOCABULARY[checkpoint.action as MovementAction]?.phase;
      if (!phase) continue;
      const phaseIndex = PHASE_ORDER.indexOf(phase as typeof PHASE_ORDER[number]);
      if (phaseIndex < maxPhaseIndex - 1) {
        fail(`${recipe.id} has out-of-order action phase: '${checkpoint.action}' (${phase}) appears after a later phase`);
      }
      if (phaseIndex > maxPhaseIndex) maxPhaseIndex = phaseIndex;
    }
  }

  // Movement-specific structural checks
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

function assertActionsPresent(recipe: MovementRecipe, requiredActions: MovementAction[]): void {
  const actionSet = new Set(recipe.sequence.map((checkpoint) => checkpoint.action));
  for (const action of requiredActions) {
    if (!actionSet.has(action)) {
      fail(`${recipe.id} must include action ${action}`);
    }
  }
}

function assertActionsInOrder(recipe: MovementRecipe, requiredActions: MovementAction[]): void {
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

function sameStance(a: Stance, b: Stance): boolean {
  return a.id === b.id && a.ginga_side === b.ginga_side;
}

function oppositeGingaSide(a: Stance, b: Stance): boolean {
  return Boolean(a.ginga_side && b.ginga_side && a.ginga_side !== b.ginga_side);
}

function fail(message: string): never {
  throw new AuthoringValidationError(message);
}
