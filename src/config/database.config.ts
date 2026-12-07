import 'dotenv/config';

export default () => ({
  port: parseInt(process.env.PORT ?? '3000', 10) || 3000,
  database: {
    type: 'mariadb' as const,
    host: process.env.DB_HOST ?? '127.0.0.1',
    port: parseInt(process.env.DB_PORT ?? '3307', 10),
    username: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
    autoLoadEntities: true,
    synchronize: false,
  },
});
