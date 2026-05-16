import { MigrationInterface, QueryRunner } from 'typeorm';

export class CustomerDomain1747320000000 implements MigrationInterface {
  name = 'CustomerDomain1747320000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."customers_status_enum" AS ENUM('active', 'suspended')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."customer_transactions_status_enum" AS ENUM('pending', 'approved', 'rejected')`,
    );

    await queryRunner.query(`
      CREATE TABLE "customers" (
        "id" SERIAL NOT NULL,
        "first_name" character varying NOT NULL,
        "last_name" character varying NOT NULL,
        "email" character varying NOT NULL,
        "phone" character varying NOT NULL,
        "status" "public"."customers_status_enum" NOT NULL DEFAULT 'active',
        "wallet_balance" numeric(14,2) NOT NULL DEFAULT 0,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP,
        CONSTRAINT "PK_customers" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_customers_email_active" ON "customers" ("email") WHERE "deleted_at" IS NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_customers_phone" ON "customers" ("phone")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_customers_status" ON "customers" ("status")`,
    );

    await queryRunner.query(`
      CREATE TABLE "customer_transactions" (
        "id" SERIAL NOT NULL,
        "customer_id" integer NOT NULL,
        "amount" numeric(14,2) NOT NULL,
        "status" "public"."customer_transactions_status_enum" NOT NULL DEFAULT 'pending',
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_customer_transactions" PRIMARY KEY ("id"),
        CONSTRAINT "FK_customer_transactions_customer" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE CASCADE ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_customer_transactions_customer" ON "customer_transactions" ("customer_id")`,
    );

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
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "customer_audit_logs"`);
    await queryRunner.query(`DROP TABLE "customer_transactions"`);
    await queryRunner.query(`DROP TABLE "customers"`);
    await queryRunner.query(
      `DROP TYPE "public"."customer_transactions_status_enum"`,
    );
    await queryRunner.query(`DROP TYPE "public"."customers_status_enum"`);
  }
}
