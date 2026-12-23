import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-d1-sqlite'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.run(sql`CREATE TABLE \`inspirations\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`cover_id\` integer,
  	\`og_image_id\` integer,
  	\`published_at\` text,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`_status\` text DEFAULT 'draft',
  	FOREIGN KEY (\`cover_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`og_image_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`inspirations_cover_idx\` ON \`inspirations\` (\`cover_id\`);`)
  await db.run(sql`CREATE INDEX \`inspirations_og_image_idx\` ON \`inspirations\` (\`og_image_id\`);`)
  await db.run(sql`CREATE INDEX \`inspirations_updated_at_idx\` ON \`inspirations\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`inspirations_created_at_idx\` ON \`inspirations\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`inspirations__status_idx\` ON \`inspirations\` (\`_status\`);`)
  await db.run(sql`CREATE TABLE \`inspirations_locales\` (
  	\`title\` text,
  	\`slug\` text,
  	\`excerpt\` text,
  	\`content\` text,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`_locale\` text NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`inspirations\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE UNIQUE INDEX \`inspirations_slug_idx\` ON \`inspirations_locales\` (\`slug\`,\`_locale\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`inspirations_locales_locale_parent_id_unique\` ON \`inspirations_locales\` (\`_locale\`,\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`inspirations_locales_parent_id_idx\` ON \`inspirations_locales\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`inspirations_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`tags_id\` integer,
  	\`inspirations_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`inspirations\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`tags_id\`) REFERENCES \`tags\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`inspirations_id\`) REFERENCES \`inspirations\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`inspirations_rels_order_idx\` ON \`inspirations_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`inspirations_rels_parent_idx\` ON \`inspirations_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`inspirations_rels_path_idx\` ON \`inspirations_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`inspirations_rels_tags_id_idx\` ON \`inspirations_rels\` (\`tags_id\`);`)
  await db.run(sql`CREATE INDEX \`inspirations_rels_inspirations_id_idx\` ON \`inspirations_rels\` (\`inspirations_id\`);`)
  await db.run(sql`CREATE TABLE \`_inspirations_v\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`parent_id\` integer,
  	\`version_cover_id\` integer,
  	\`version_og_image_id\` integer,
  	\`version_published_at\` text,
  	\`version_updated_at\` text,
  	\`version_created_at\` text,
  	\`version__status\` text DEFAULT 'draft',
  	\`created_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`updated_at\` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
  	\`snapshot\` integer,
  	\`published_locale\` text,
  	\`latest\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`inspirations\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_cover_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null,
  	FOREIGN KEY (\`version_og_image_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE set null
  );
  `)
  await db.run(sql`CREATE INDEX \`_inspirations_v_parent_idx\` ON \`_inspirations_v\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_inspirations_v_version_version_cover_idx\` ON \`_inspirations_v\` (\`version_cover_id\`);`)
  await db.run(sql`CREATE INDEX \`_inspirations_v_version_version_og_image_idx\` ON \`_inspirations_v\` (\`version_og_image_id\`);`)
  await db.run(sql`CREATE INDEX \`_inspirations_v_version_version_updated_at_idx\` ON \`_inspirations_v\` (\`version_updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_inspirations_v_version_version_created_at_idx\` ON \`_inspirations_v\` (\`version_created_at\`);`)
  await db.run(sql`CREATE INDEX \`_inspirations_v_version_version__status_idx\` ON \`_inspirations_v\` (\`version__status\`);`)
  await db.run(sql`CREATE INDEX \`_inspirations_v_created_at_idx\` ON \`_inspirations_v\` (\`created_at\`);`)
  await db.run(sql`CREATE INDEX \`_inspirations_v_updated_at_idx\` ON \`_inspirations_v\` (\`updated_at\`);`)
  await db.run(sql`CREATE INDEX \`_inspirations_v_snapshot_idx\` ON \`_inspirations_v\` (\`snapshot\`);`)
  await db.run(sql`CREATE INDEX \`_inspirations_v_published_locale_idx\` ON \`_inspirations_v\` (\`published_locale\`);`)
  await db.run(sql`CREATE INDEX \`_inspirations_v_latest_idx\` ON \`_inspirations_v\` (\`latest\`);`)
  await db.run(sql`CREATE TABLE \`_inspirations_v_locales\` (
  	\`version_title\` text,
  	\`version_slug\` text,
  	\`version_excerpt\` text,
  	\`version_content\` text,
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`_locale\` text NOT NULL,
  	\`_parent_id\` integer NOT NULL,
  	FOREIGN KEY (\`_parent_id\`) REFERENCES \`_inspirations_v\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_inspirations_v_version_version_slug_idx\` ON \`_inspirations_v_locales\` (\`version_slug\`,\`_locale\`);`)
  await db.run(sql`CREATE UNIQUE INDEX \`_inspirations_v_locales_locale_parent_id_unique\` ON \`_inspirations_v_locales\` (\`_locale\`,\`_parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_inspirations_v_locales_parent_id_idx\` ON \`_inspirations_v_locales\` (\`_parent_id\`);`)
  await db.run(sql`CREATE TABLE \`_inspirations_v_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`tags_id\` integer,
  	\`inspirations_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`_inspirations_v\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`tags_id\`) REFERENCES \`tags\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`inspirations_id\`) REFERENCES \`inspirations\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`CREATE INDEX \`_inspirations_v_rels_order_idx\` ON \`_inspirations_v_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`_inspirations_v_rels_parent_idx\` ON \`_inspirations_v_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`_inspirations_v_rels_path_idx\` ON \`_inspirations_v_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`_inspirations_v_rels_tags_id_idx\` ON \`_inspirations_v_rels\` (\`tags_id\`);`)
  await db.run(sql`CREATE INDEX \`_inspirations_v_rels_inspirations_id_idx\` ON \`_inspirations_v_rels\` (\`inspirations_id\`);`)
  await db.run(sql`ALTER TABLE \`payload_locked_documents_rels\` ADD \`inspirations_id\` integer REFERENCES inspirations(id);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_inspirations_id_idx\` ON \`payload_locked_documents_rels\` (\`inspirations_id\`);`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.run(sql`DROP TABLE \`inspirations\`;`)
  await db.run(sql`DROP TABLE \`inspirations_locales\`;`)
  await db.run(sql`DROP TABLE \`inspirations_rels\`;`)
  await db.run(sql`DROP TABLE \`_inspirations_v\`;`)
  await db.run(sql`DROP TABLE \`_inspirations_v_locales\`;`)
  await db.run(sql`DROP TABLE \`_inspirations_v_rels\`;`)
  await db.run(sql`PRAGMA foreign_keys=OFF;`)
  await db.run(sql`CREATE TABLE \`__new_payload_locked_documents_rels\` (
  	\`id\` integer PRIMARY KEY NOT NULL,
  	\`order\` integer,
  	\`parent_id\` integer NOT NULL,
  	\`path\` text NOT NULL,
  	\`users_id\` integer,
  	\`media_id\` integer,
  	\`posts_id\` integer,
  	\`projects_id\` integer,
  	\`categories_id\` integer,
  	\`tags_id\` integer,
  	FOREIGN KEY (\`parent_id\`) REFERENCES \`payload_locked_documents\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`users_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`media_id\`) REFERENCES \`media\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`posts_id\`) REFERENCES \`posts\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`projects_id\`) REFERENCES \`projects\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`categories_id\`) REFERENCES \`categories\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  	FOREIGN KEY (\`tags_id\`) REFERENCES \`tags\`(\`id\`) ON UPDATE no action ON DELETE cascade
  );
  `)
  await db.run(sql`INSERT INTO \`__new_payload_locked_documents_rels\`("id", "order", "parent_id", "path", "users_id", "media_id", "posts_id", "projects_id", "categories_id", "tags_id") SELECT "id", "order", "parent_id", "path", "users_id", "media_id", "posts_id", "projects_id", "categories_id", "tags_id" FROM \`payload_locked_documents_rels\`;`)
  await db.run(sql`DROP TABLE \`payload_locked_documents_rels\`;`)
  await db.run(sql`ALTER TABLE \`__new_payload_locked_documents_rels\` RENAME TO \`payload_locked_documents_rels\`;`)
  await db.run(sql`PRAGMA foreign_keys=ON;`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_order_idx\` ON \`payload_locked_documents_rels\` (\`order\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_parent_idx\` ON \`payload_locked_documents_rels\` (\`parent_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_path_idx\` ON \`payload_locked_documents_rels\` (\`path\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_users_id_idx\` ON \`payload_locked_documents_rels\` (\`users_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_media_id_idx\` ON \`payload_locked_documents_rels\` (\`media_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_posts_id_idx\` ON \`payload_locked_documents_rels\` (\`posts_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_projects_id_idx\` ON \`payload_locked_documents_rels\` (\`projects_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_categories_id_idx\` ON \`payload_locked_documents_rels\` (\`categories_id\`);`)
  await db.run(sql`CREATE INDEX \`payload_locked_documents_rels_tags_id_idx\` ON \`payload_locked_documents_rels\` (\`tags_id\`);`)
}
