import { Module } from '@nestjs/common';
import { EventoService } from './evento.service';
import { EventoController } from './evento.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Evento } from './entities/evento.entity';
import { UsuarioModule } from '../usuario/usuario.module';
import { PassportModule } from '@nestjs/passport';
import { EventoImagenes } from './entities/evento-imagenes.entity';
import { CacheModule } from '@nestjs/cache-manager';
import { AuthModule } from '../auth/auth.module';
import { createKeyv } from '@keyv/redis';
import { RedisModule } from '../redis/redis.module';
import { CategoriaModule } from '../categoria/categoria.module';


@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'jwt' }),
    TypeOrmModule.forFeature([Evento, EventoImagenes]),
    CategoriaModule,
    UsuarioModule,
    AuthModule,

    CacheModule.registerAsync({
      isGlobal: true,
      useFactory: async () => ({
        stores: [createKeyv('redis://localhost:6379')],
      }),
    }),
    RedisModule,
  ],
  controllers: [EventoController],
  providers: [EventoService],
  exports: [TypeOrmModule],
})
export class EventoModule {}
