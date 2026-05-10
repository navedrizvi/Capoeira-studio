# Visual Pose Ingest

Visual Pose Ingest is an authoring-time bounded context for proposing new
pose atoms from still images. It writes review JSON, pure commit JSON, and
preview SVG artifacts under `review/artifacts/proposed-atoms/`; it never
writes directly to `content/movements/poses/`.

The domain IR never sees image data. Compiler, renderer, and CLI runtime
must not import from `src/ingest/`; ingest tests may import deterministic
parsers and mocked providers, but `npm test` must never require ML, network,
or API keys. Ingest code may import domain and authoring types so its
proposed atoms stay aligned with the current schema.
