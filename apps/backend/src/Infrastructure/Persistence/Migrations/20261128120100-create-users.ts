export const up = `
CREATE TABLE "users" (
  "id" uuid PRIMARY KEY,
  "email" varchar(254) NOT NULL,
  "password_hash" text NOT NULL,
  "locale" varchar(2) NOT NULL DEFAULT 'EN' CHECK ("locale" IN ('EN', 'RU')),
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX "uq_users_email" ON "users" (lower("email"));
`;

export const down = `
DROP INDEX IF EXISTS "uq_users_email";
DROP TABLE IF EXISTS "users";
`;

export const createUsersMigration = Object.freeze({
  name: '20261128120100-create-users',
  up,
  down,
});
