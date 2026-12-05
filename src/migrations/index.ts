import * as migration_20261205_102957_initial from './20261205_102957_initial';
import * as migration_20261205_105333_step3_data_model from './20261205_105333_step3_data_model';

export const migrations = [
  {
    up: migration_20261205_102957_initial.up,
    down: migration_20261205_102957_initial.down,
    name: '20261205_102957_initial',
  },
  {
    up: migration_20261205_105333_step3_data_model.up,
    down: migration_20261205_105333_step3_data_model.down,
    name: '20261205_105333_step3_data_model'
  },
];
