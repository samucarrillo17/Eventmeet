import { Controller, Post, Body, Patch, UseGuards } from '@nestjs/common';
import { UsuarioService } from './usuario.service';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';

import { Usuario } from './entities/usuario.entity';
import { GetUser } from '../auth/decorator/get-user.decorator';
import { AuthGuard } from '@nestjs/passport';
import { Verified2FAGuard } from '../auth/Guards/verified-2fa.guard';

@Controller('usuario')
export class UsuarioController {
  constructor(private readonly usuarioService: UsuarioService) {}

  @Post()
  create(@Body() createUsuarioDto: CreateUsuarioDto) {
    return this.usuarioService.create(createUsuarioDto);
  }

  @Patch('update')
  @UseGuards(AuthGuard(), Verified2FAGuard)
  update(
    @GetUser() usuario: Usuario,
    @Body() updateUsuarioDto: UpdateUsuarioDto,
  ) {
    return this.usuarioService.update(usuario, updateUsuarioDto);
  }

  @Post('prueba')
  @UseGuards(AuthGuard(), Verified2FAGuard)
  prueba() {
    return 'si puedes pasar';
  }
}
