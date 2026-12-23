import * as migration_20261214_231346_initial from './20261214_231346_initial';
import * as migration_20261219_190035_add_post_og_image from './20261219_190035_add_post_og_image';
import * as migration_20261222_223301_20261223_inspiration_library from './20261222_223301_20261223_inspiration_library';
import * as migration_20261223_064446_tags_parent from './20261223_064446_tags_parent';

export const migrations = [
  {
    up: migration_20261214_231346_initial.up,
    down: migration_20261214_231346_initial.down,
    name: '20261214_231346_initial',
  },
  {
    up: migration_20261219_190035_add_post_og_image.up,
    down: migration_20261219_190035_add_post_og_image.down,
    name: '20261219_190035_add_post_og_image',
  },
  {
    up: migration_20261222_223301_20261223_inspiration_library.up,
    down: migration_20261222_223301_20261223_inspiration_library.down,
    name: '20261222_223301_20261223_inspiration_library',
  },
  {
    up: migration_20261223_064446_tags_parent.up,
    down: migration_20261223_064446_tags_parent.down,
    name: '20261223_064446_tags_parent',
  },
];
