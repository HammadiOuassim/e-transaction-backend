import { MigrationInterface, QueryRunner } from 'typeorm';

export class AuditLogs1747340000000 implements MigrationInterface {
  name = 'AuditLogs1747340000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "audit_logs" (
        "id" SERIAL NOT NULL,
        "user_id" integer,
        "action" character varying NOT NULL,
        "entity_type" character varying(32) NOT NULL,
        "entity_id" integer NOT NULL,
        "metadata" jsonb,
        "customer_id" integer,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_audit_logs" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(
      `CREATE INDEX "IDX_audit_logs_user_id" ON "audit_logs" ("user_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_audit_logs_entity" ON "audit_logs" ("entity_type", "entity_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_audit_logs_customer_id" ON "audit_logs" ("customer_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_audit_logs_action" ON "audit_logs" ("action")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_audit_logs_created_at" ON "audit_logs" ("created_at")`,
    );

    const hasLegacy = await queryRunner.hasTable('customer_audit_logs');
    if (hasLegacy) {
      await queryRunner.query(`
        INSERT INTO "audit_logs" ("user_id", "action", "entity_type", "entity_id", "metadata", "customer_id", "created_at")
        SELECT
          "actor_user_id",
          "action",
          CASE
            WHEN "action" LIKE 'TRANSACTION_%' THEN 'transaction'
            ELSE 'customer'
          END,
          CASE
            WHEN "action" LIKE 'TRANSACTION_%' AND "metadata" ? 'transactionId'
              THEN ("metadata"->>'transactionId')::integer
            ELSE "customer_id"
          END,
          "metadata",
          "customer_id",
          "created_at"
        FROM "customer_audit_logs"
      `);
      await queryRunner.query(`DROP TABLE "customer_audit_logs"`);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "customer_audit_logs" (
        "id" SERIAL NOT NULL,
        "customer_id" integer NOT NULL,
        "actor_user_id" integer,
        "action" character varying NOT NULL,
        "metadata" jsonb,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_customer_audit_logs" PRIMARY KEY ("id"),
        CONSTRAINT "FK_customer_audit_logs_customer" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE CASCADE ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_customer_audit_logs_customer" ON "customer_audit_logs" ("customer_id")`,
    );

    await queryRunner.query(`
      INSERT INTO "customer_audit_logs" ("customer_id", "actor_user_id", "action", "metadata", "created_at")
      SELECT
        COALESCE("customer_id", "entity_id"),
        "user_id",
        "action",
        "metadata",
        "created_at"
      FROM "audit_logs"
      WHERE "customer_id" IS NOT NULL OR "entity_type" = 'customer'
    `);

    await queryRunner.query(`DROP TABLE "audit_logs"`);
  }
}
