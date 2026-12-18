import {
  Controller,
  Post,
  Body,
  Patch,
  UseGuards,
  Get,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { UsuarioService } from './usuario.service';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';
import { Usuario } from './entities/usuario.entity';
import { GetUser } from '../auth/decorator/get-user.decorator';
import { AuthGuard } from '@nestjs/passport';
import { Verified2FAGuard } from '../auth/Guards/verified-2fa.guard';
import { UsuarioPublicoDto } from './dto/usuario-publico.dto';
import { UsuarioConEventosDto } from './dto/usuario-con-eventos.dto';
import { Public } from '../auth/decorator/public.decorator';

@ApiTags('Usuario')
@Controller('usuario')
export class UsuarioController {
  constructor(private readonly usuarioService: UsuarioService) {}

  @Post()
  @Public()
  @ApiOkResponse({ type: UsuarioPublicoDto })
  create(
    @Body() createUsuarioDto: CreateUsuarioDto,
  ): Promise<UsuarioPublicoDto> {
    return this.usuarioService.create(createUsuarioDto);
  }

  @Patch('update')
  @UseGuards(AuthGuard(), Verified2FAGuard)
  @ApiBearerAuth()
  @ApiOkResponse({ type: UsuarioPublicoDto })
  update(
    @GetUser() usuario: Usuario,
    @Body() updateUsuarioDto: UpdateUsuarioDto,
  ): Promise<UsuarioPublicoDto> {
    return this.usuarioService.update(usuario, updateUsuarioDto);
  }

  @Get()
  @UseGuards(AuthGuard(), Verified2FAGuard)
  @ApiBearerAuth()
  @ApiQuery({ name: 'name', required: true, type: String })
  @ApiOkResponse({ type: UsuarioConEventosDto })
  findUserByName(
    @Query('name') name: string,
  ): Promise<UsuarioConEventosDto | null> {
    return this.usuarioService.findUserByName(name);
  }
}
