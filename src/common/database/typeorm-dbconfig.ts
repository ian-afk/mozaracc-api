import { DataSource } from 'typeorm';
import databaseConfig from '../../config/database.config';
import { Estimate } from '../../module/estimate/entity/estimate.entity';
import { join } from 'node:path';
import { User } from '../../module/user/entity/user.entity';
import { Contract } from '../../module/contract/entity/contract.entity';
import { StoredFile } from '../../module/files/entities/stored-file.entity';
import { EstimateAttachment } from '../../module/estimate/attachments/entity/estimate-attachment.entity';
import { RefreshToken } from '../../core/auth/entity/refresh-token.entity';
import { PendingSignup } from '../../module/user/entity/pending-signup.entity';

const config = databaseConfig();

export default new DataSource({
  type: 'mariadb',
  host: config.database.host,
  port: config.database.port,
  username: config.database.username,
  password: config.database.password,
  database: config.database.database,
  entities: [
    Estimate,
    User,
    Contract,
    StoredFile,
    EstimateAttachment,
    RefreshToken,
    PendingSignup,
  ],
  synchronize: config.database.synchronize,
  migrations: [join(__dirname, 'migrations/*.{ts,js}')],
});
