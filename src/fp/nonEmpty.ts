import { Array as Arr, Option } from 'effect';

export type NonEmptyReadonlyArray<A> = Arr.NonEmptyReadonlyArray<A>;

export function fromReadonlyArray<A>(values: readonly A[]): Option.Option<NonEmptyReadonlyArray<A>> {
  return Arr.isNonEmptyReadonlyArray(values) ? Option.some(values) : Option.none();
}

export function getOrThrowWith<A>(
  values: readonly A[],
  onEmpty: () => Error,
): NonEmptyReadonlyArray<A> {
  return Option.getOrThrowWith(fromReadonlyArray(values), onEmpty);
}

export function head<A>(values: NonEmptyReadonlyArray<A>): A {
  return Arr.headNonEmpty(values);
}

export function last<A>(values: NonEmptyReadonlyArray<A>): A {
  return Arr.lastNonEmpty(values);
}

