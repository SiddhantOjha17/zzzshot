import * as migration_20261205_102957_initial from './20261205_102957_initial';
import * as migration_20261205_105333_step3_data_model from './20261205_105333_step3_data_model';
import * as migration_20261205_121450_step6_checkout from './20261205_121450_step6_checkout';
import * as migration_20261205_121624_area_requests from './20261205_121624_area_requests';

export const migrations = [
  {
    up: migration_20261205_102957_initial.up,
    down: migration_20261205_102957_initial.down,
    name: '20261205_102957_initial',
  },
  {
    up: migration_20261205_105333_step3_data_model.up,
    down: migration_20261205_105333_step3_data_model.down,
    name: '20261205_105333_step3_data_model',
  },
  {
    up: migration_20261205_121450_step6_checkout.up,
    down: migration_20261205_121450_step6_checkout.down,
    name: '20261205_121450_step6_checkout',
  },
  {
    up: migration_20261205_121624_area_requests.up,
    down: migration_20261205_121624_area_requests.down,
    name: '20261205_121624_area_requests'
  },
];
