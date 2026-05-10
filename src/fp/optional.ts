import { Option } from 'effect';

export function optionalProperty<K extends string, A>(
  key: K,
  option: Option.Option<A>,
): Partial<Record<K, A>> {
  return Option.match(option, {
    onNone: () => ({}),
    onSome: (value) => ({ [key]: value }) as Record<K, A>,
  });
}

export function optionalPropertyFromUndefined<K extends string, A>(
  key: K,
  value: A | undefined,
): Partial<Record<K, A>> {
  return optionalProperty(key, value === undefined ? Option.none() : Option.some(value));
}

