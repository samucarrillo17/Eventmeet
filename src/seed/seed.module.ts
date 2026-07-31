import { Module } from '@nestjs/common';
import { SeedService } from './seed.service';
import { SeedController } from './seed.controller';
import { UsuarioModule } from '../usuario/usuario.module';
import { EventoModule } from '../evento/evento.module';
import { RedisModule } from '../redis/redis.module';

@Module({
  controllers: [SeedController],
  providers: [SeedService],
  imports: [UsuarioModule,EventoModule, RedisModule],
})
export class SeedModule {}
