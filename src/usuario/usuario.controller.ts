import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards } from '@nestjs/common';
import { UsuarioService } from './usuario.service';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';
import { LoginUserDto } from './dto/login-user.dto';
import { Usuario } from './entities/usuario.entity';
import { GetUser } from './decorator/get-user.decorator';
import { AuthGuard } from '@nestjs/passport';

@Controller('usuario')
export class UsuarioController {
  constructor(private readonly usuarioService: UsuarioService) {}

  @Post()
  create(@Body() createUsuarioDto: CreateUsuarioDto) {
    return this.usuarioService.create(createUsuarioDto);
  }

  @Post('login')
  login(@Body() loginUserDto: LoginUserDto) {
    return this.usuarioService.login(loginUserDto);
  }

  @Patch()
  @UseGuards(AuthGuard())
  update(@GetUser() usuario: Usuario, @Body() updateUsuarioDto: UpdateUsuarioDto) {
    return this.usuarioService.update(usuario, updateUsuarioDto);
  }

  
}
