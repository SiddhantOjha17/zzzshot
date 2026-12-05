import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_subscribers_source" ADD VALUE 'area';
  ALTER TABLE "subscribers" ADD COLUMN "pincode" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "subscribers" ALTER COLUMN "source" SET DATA TYPE text;
  ALTER TABLE "subscribers" ALTER COLUMN "source" SET DEFAULT 'newsletter'::text;
  DROP TYPE "public"."enum_subscribers_source";
  CREATE TYPE "public"."enum_subscribers_source" AS ENUM('newsletter', 'notify');
  ALTER TABLE "subscribers" ALTER COLUMN "source" SET DEFAULT 'newsletter'::"public"."enum_subscribers_source";
  ALTER TABLE "subscribers" ALTER COLUMN "source" SET DATA TYPE "public"."enum_subscribers_source" USING "source"::"public"."enum_subscribers_source";
  ALTER TABLE "subscribers" DROP COLUMN "pincode";`)
}
