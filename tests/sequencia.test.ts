import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveSequencia } from '../src/domain/sequencia.js';
import { expectPresent, loadUniverse } from './helpers.js';

test('sequencia resolver collapses duplicate connector stances', async () => {
  const universe = await loadUniverse();
  const resolved = resolveSequencia(universe, { id: 'au-au', movement_refs: ['au', 'au'] });

  assert.equal(resolved.pose_atoms.length, 13);
  assert.deepEqual(resolved.movement_segments, [
    { movement_id: 'au', start_index: 0, end_index: 6 },
    { movement_id: 'au', start_index: 6, end_index: 12 },
  ]);
  assert.equal(resolved.entry_stance, 'rlb');
  assert.equal(resolved.exit_stance, 'rlb');
});

test('sequencia resolver rejects empty movement_refs', async () => {
  const universe = await loadUniverse();
  assert.throws(
    () => resolveSequencia(universe, { id: 'empty', movement_refs: [] }),
    /Sequencia empty must have at least one movement/,
  );
});

test('sequencia resolver returns single-movement sequencia identical to its movement', async () => {
  const universe = await loadUniverse();
  const single = resolveSequencia(universe, { id: 'single-au', movement_refs: ['au'] });
  assert.equal(single.pose_atoms.length, 7);
  assert.equal(single.movement_segments.length, 1);
  assert.deepEqual(expectPresent(single.movement_segments[0]), { movement_id: 'au', start_index: 0, end_index: 6 });
  assert.equal(single.entry_stance, 'rlb');
  assert.equal(single.exit_stance, 'rlb');
});

test('sequencia resolver composes three different movements with shared connectors', async () => {
  const universe = await loadUniverse();
  const resolved = resolveSequencia(universe, {
    id: 'au-mlf-au',
    movement_refs: ['au', 'meia_lua_de_frente', 'au'],
  });
  // au=7, mlf=7, au=7; two connectors deduped => 7+6+6 = 19
  assert.equal(resolved.pose_atoms.length, 19);
  assert.equal(resolved.movement_segments.length, 3);
  const firstSegment = expectPresent(resolved.movement_segments[0]);
  const secondSegment = expectPresent(resolved.movement_segments[1]);
  const thirdSegment = expectPresent(resolved.movement_segments[2]);
  assert.equal(firstSegment.end_index, secondSegment.start_index);
  assert.equal(secondSegment.end_index, thirdSegment.start_index);
  assert.equal(resolved.entry_stance, 'rlb');
  assert.equal(resolved.exit_stance, 'rlb');
});

test('sequencia resolver allows ginga as a middle connector', async () => {
  const universe = await loadUniverse();
  const resolved = resolveSequencia(universe, {
    id: 'au-ginga-au',
    movement_refs: ['au', 'ginga', 'au'],
  });
  // au=7, ginga=5, au=7; two connectors deduped => 7+4+6 = 17
  assert.equal(resolved.pose_atoms.length, 17);
  assert.equal(resolved.entry_stance, 'rlb');
  assert.equal(resolved.exit_stance, 'rlb');
});

test('sequencia resolver mismatch error names both movements and both stances exactly', async () => {
  const universe = await loadUniverse();
  let captured: Error | null = null;
  try {
    resolveSequencia(universe, { id: 'bad', movement_refs: ['queixada', 'au'] });
  } catch (error) {
    captured = error as Error;
  }
  assert.ok(captured, 'expected throw');
  assert.match(captured.message, /queixada/);
  assert.match(captured.message, /\bau\b/);
  assert.match(captured.message, /llb:left_back/);
  assert.match(captured.message, /rlb:right_back/);
});

test('sequencia resolver throws when a movement_ref does not exist', async () => {
  const universe = await loadUniverse();
  assert.throws(
    () => resolveSequencia(universe, { id: 'unknown', movement_refs: ['nonexistent_kick'] }),
    /missing movement nonexistent_kick/,
  );
});

test('sequencia resolver rejects mismatched adjacent stances loudly', async () => {
  const universe = await loadUniverse();

  assert.throws(
    () => resolveSequencia(universe, { id: 'queixada-au', movement_refs: ['queixada', 'au'] }),
    /Stance mismatch in sequencia queixada-au between queixada \(exits llb:left_back\) and au \(entries rlb:right_back\)/,
  );
});

test('sequencia resolver composes runtime mirrored movements', async () => {
  const universe = await loadUniverse();
  const resolved = resolveSequencia(universe, {
    id: 'queixada-queixada_left',
    movement_refs: ['queixada', 'queixada_left'],
  });

  assert.equal(resolved.pose_atoms.length, 13);
  assert.deepEqual(resolved.movement_segments, [
    { movement_id: 'queixada', start_index: 0, end_index: 6 },
    { movement_id: 'queixada_left', start_index: 6, end_index: 12 },
  ]);
  assert.equal(resolved.entry_stance, 'rlb');
  assert.equal(resolved.exit_stance, 'rlb');
});
