import * as migration_20260403_155335_remove_mechanic_role from './20260403_155335_remove_mechanic_role';

export const migrations = [
  {
    up: migration_20260403_155335_remove_mechanic_role.up,
    down: migration_20260403_155335_remove_mechanic_role.down,
    name: '20260403_155335_remove_mechanic_role',
  },
];
