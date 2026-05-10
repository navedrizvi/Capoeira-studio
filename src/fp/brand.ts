declare const BRAND: unique symbol;

export type Brand<Base, Tag extends string> = Base & {
  readonly [BRAND]?: Tag;
};

export function brand<Base, Tag extends string>(value: Base): Brand<Base, Tag> {
  return value as Brand<Base, Tag>;
}

