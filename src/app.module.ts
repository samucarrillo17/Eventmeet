import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { joiValidationSchema } from './config/joi.validation';
import { UsuarioModule } from './usuario/usuario.module';
import { EventoModule } from './evento/evento.module';
import { ReservaModule } from './reserva/reserva.module';
import { BullModule } from '@nestjs/bullmq';
import { AuthModule } from './auth/auth.module';
import { FilesModule } from './files/files.module';
import { RedisModule } from './redis/redis.module';
import { SeedModule } from './seed/seed.module';
import { CategoriaModule } from './categoria/categoria.module';
import { APP_GUARD } from '@nestjs/core';
import { JwtAuthGuard } from './auth/Guards/jwt-auth.guard';

@Module({
  imports: [
    BullModule.forRoot({
      connection: {
        host: 'localhost',
        port: 6379,
      },
    }),
    ConfigModule.forRoot({
      validationSchema: joiValidationSchema,
    }),

    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST,
      port: +(process.env.DB_PORT ?? 5432),
      username: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      autoLoadEntities: true,
      database: process.env.DB_NAME,
      synchronize: true,
    }),

    UsuarioModule,

    EventoModule,

    CategoriaModule,

    ReservaModule,

    AuthModule,

    FilesModule,

    RedisModule,
    RedisModule,
    SeedModule,
  ],
  controllers: [],
  providers: [{ provide: APP_GUARD, useClass: JwtAuthGuard }],
})
export class AppModule {}
