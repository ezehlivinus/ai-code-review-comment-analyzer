// ConfigModule validates env at boot; provide defaults only when unset so
// CI / Compose values win.
process.env.DATABASE_URL ??=
  'postgres://analyzer:analyzer@localhost:5433/analyzer';
process.env.NODE_ENV ??= 'test';
