import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { EventoService } from './evento.service';
import { CreateEventoDto } from './dto/create-evento.dto';
import { UpdateEventoDto } from './dto/update-evento.dto';
import { AuthGuard } from '@nestjs/passport';
import { Usuario } from '../usuario/entities/usuario.entity';
import { GetUser } from '../auth/decorator/get-user.decorator';
import { Verified2FAGuard } from '../auth/Guards/verified-2fa.guard';

@Controller('evento')
export class EventoController {
  constructor(private readonly eventoService: EventoService) {}

  @Post()
  @UseGuards(AuthGuard(), Verified2FAGuard)
  create(
    @Body() createEventoDto: CreateEventoDto,
    @GetUser('id',) usuario: Usuario,
  ) {
    return this.eventoService.create(createEventoDto, usuario);
  }

  @Get()
  findAll() {
    return this.eventoService.findAll();
  }

  @Get('mis-eventos')
  @UseGuards(AuthGuard(), Verified2FAGuard)
  findMyEvents(@GetUser('id') idUsuario: string) {
    return this.eventoService.findMyEvents(idUsuario);
  }

  @Get(':term')
  @UseGuards(AuthGuard(), Verified2FAGuard)
  findOne(@Param('term') term: string, @GetUser('id') idUsuario: string) {
    return this.eventoService.findOne(term, idUsuario);
  }

  @Patch(':id')
  @UseGuards(AuthGuard(), Verified2FAGuard)
  update(@Param('id') id: string, @Body() updateEventoDto: UpdateEventoDto, @GetUser('id') usuario: Usuario) {
    return this.eventoService.update(id, updateEventoDto, usuario);
  }

  @Delete(':id')
  @UseGuards(AuthGuard(), Verified2FAGuard)
  remove(@Param('id') id: string) {
    return this.eventoService.remove(+id);
  }
}
