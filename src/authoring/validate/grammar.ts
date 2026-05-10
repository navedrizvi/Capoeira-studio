import { Array as Arr, Option } from 'effect';
import {
  ACTION_VOCABULARY,
  type CanonicalPose,
  type CanonicalPoseId,
  type MovementAction,
} from '../../domain/types.js';
import { GINGA_BASE_WIDTH_RATIO, GROUND_CONTACT_Y_TOLERANCE } from '../../domain/numeric.js';
import { oppositeGingaSide, sameStance } from '../../domain/stance.js';
import type {
  AuthoredPoseAtom,
  MovementRecipe,
  PoseCatalog,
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

  const entry = Option.getOrThrowWith(
    Arr.head(recipe.sequence),
    () => new AuthoringValidationError(`${recipe.id} must include an entry checkpoint`),
  );
  const exit = Option.getOrThrowWith(
    Arr.last(recipe.sequence),
    () => new AuthoringValidationError(`${recipe.id} must include an exit checkpoint`),
  );
  if (recipe.kind === 'cyclic_oscillation' && entry.pose !== exit.pose) {
    fail(`${recipe.id} is cyclic and must exit through the same pose atom it entered`);
  }
}

export function validateTechniqueGrammar(recipes: MovementRecipe[], catalog: PoseCatalog): void {
  validateMovementParity(recipes, catalog.resolvedPoseById);
  validateGroundContacts(catalog.resolvedPoseAtoms, catalog.rawPoseById);
  validateKickOrder(recipes);
  validateDoubleLoadPolicy(recipes);
  validateGlobalOptionality(catalog.rawPoseAtoms);
  validatePoseDescriptions(catalog.rawPoseAtoms);
}

function validateMovementParity(
  recipes: MovementRecipe[],
  resolvedPoseById: ReadonlyMap<CanonicalPoseId, CanonicalPose>,
): void {
  for (const recipe of recipes) {
    const firstCheckpoint = Option.getOrThrowWith(
      Arr.head(recipe.sequence),
      () => new AuthoringValidationError(`${recipe.id} must include an entry checkpoint`),
    );
    const lastCheckpoint = Option.getOrThrowWith(
      Arr.last(recipe.sequence),
      () => new AuthoringValidationError(`${recipe.id} must include an exit checkpoint`),
    );
    const entry = resolvedPoseById.get(firstCheckpoint.pose);
    const exit = resolvedPoseById.get(lastCheckpoint.pose);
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
        if (Math.abs(joint.y - groundY) > GROUND_CONTACT_Y_TOLERANCE) {
          fail(`${pose.id} marks a foot grounded while its ankle is too high above the grounded foot line`);
        }
      });
    }

    const skipGingaWidth = exceptions.some((e) => e.rule === 'ginga_base_width');
    if (pose.role === 'ginga_stance' && !skipGingaWidth) {
      const ankleWidth = Math.abs(pose.joints.left_ankle.x - pose.joints.right_ankle.x);
      const shoulderWidth = Math.abs(pose.joints.left_shoulder.x - pose.joints.right_shoulder.x);
      if (ankleWidth <= shoulderWidth * GINGA_BASE_WIDTH_RATIO) {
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
      const phase = ACTION_VOCABULARY[checkpoint.action].phase;
      const phaseIndex = PHASE_ORDER.indexOf(phase);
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

const POSE_DESCRIPTION_WEIGHTS: ReadonlySet<string> = new Set([
  'left_foot',
  'right_foot',
  'both_feet',
  'hands',
  'transient',
]);

const POSE_DESCRIPTION_FACINGS: ReadonlySet<string> = new Set([
  'forward',
  'left',
  'right',
  'inverted',
]);

/**
 * ACI.4: every authored pose atom must declare either a well-formed
 * {@link PoseDescription} block or the literal `null` value. The null
 * marker signals a deliberately abstract, schematic atom (e.g. `PARALELA`,
 * `STEP_FIENTA`) that derives its geometry from a parent and carries no
 * distinct corporeal reading of its own.
 *
 * A missing `description` field is an authoring error — the binary choice
 * must be explicit so the authoring surface stays LLM-legible.
 */
function validatePoseDescriptions(poses: AuthoredPoseAtom[]): void {
  for (const pose of poses) {
    if (!('description' in pose)) {
      fail(
        `${pose.id} is missing the 'description' field; author either a PoseDescription block or 'description: null' for deliberately abstract atoms`,
      );
    }
    const description = pose.description;
    if (description === null) continue;
    if (description === undefined) {
      fail(
        `${pose.id}.description is undefined; use null for deliberately abstract atoms or author a full description block`,
      );
    }
    if (typeof description !== 'object') {
      fail(`${pose.id}.description must be an object or null`);
    }
    if (typeof description.body_shape !== 'string' || description.body_shape.trim().length === 0) {
      fail(`${pose.id}.description.body_shape must be a non-empty string`);
    }
    if (!POSE_DESCRIPTION_WEIGHTS.has(description.weight)) {
      fail(
        `${pose.id}.description.weight must be one of left_foot|right_foot|both_feet|hands|transient`,
      );
    }
    if (!POSE_DESCRIPTION_FACINGS.has(description.facing)) {
      fail(`${pose.id}.description.facing must be one of forward|left|right|inverted`);
    }
    if (description.landmarks !== undefined) {
      if (!Array.isArray(description.landmarks) || description.landmarks.some((l) => typeof l !== 'string')) {
        fail(`${pose.id}.description.landmarks must be an array of strings`);
      }
    }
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

function fail(message: string): never {
  throw new AuthoringValidationError(message);
}
