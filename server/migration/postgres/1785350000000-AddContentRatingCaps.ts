import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddContentRatingCaps1785350000000 implements MigrationInterface {
  name = 'AddContentRatingCaps1785350000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user_settings" ADD "maxMovieRating" character varying`
    );
    await queryRunner.query(
      `ALTER TABLE "user_settings" ADD "maxTvRating" character varying`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "user_settings" DROP COLUMN "maxTvRating"`
    );
    await queryRunner.query(
      `ALTER TABLE "user_settings" DROP COLUMN "maxMovieRating"`
    );
  }
}
