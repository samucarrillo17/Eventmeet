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
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { EventoService } from './evento.service';
import { CreateEventoDto } from './dto/create-evento.dto';
import { UpdateEventoDto } from './dto/update-evento.dto';
import { AuthGuard } from '@nestjs/passport';
import { GetUser } from '../auth/decorator/get-user.decorator';
import { Verified2FAGuard } from '../auth/Guards/verified-2fa.guard';
import { EventoPublicoDto } from './dto/evento-publico.dto';
import { InscritoEventoDto } from './dto/inscrito-evento.dto';
import { EventosListadoDto } from './dto/eventos-listado.dto';
import { MensajeDto } from './dto/mensaje.dto';
import { Public } from '../auth/decorator/public.decorator';

@ApiTags('Evento')
@Controller('evento')
export class EventoController {
  constructor(private readonly eventoService: EventoService) {}

  @Post()
  @UseGuards(AuthGuard(), Verified2FAGuard)
  @ApiBearerAuth()
  @ApiOkResponse({ type: EventoPublicoDto })
  create(
    @Body() createEventoDto: CreateEventoDto,
    @GetUser('id') usuarioId: string,
  ): Promise<EventoPublicoDto> {
    return this.eventoService.create(createEventoDto, usuarioId);
  }

  @Get()
  @Public()
  @ApiOkResponse({ type: EventosListadoDto })
  findAll(): Promise<EventosListadoDto> {
    return this.eventoService.findAll();
  }

  @Get('mis-eventos')
  @UseGuards(AuthGuard(), Verified2FAGuard)
  @ApiBearerAuth()
  @ApiOkResponse({ type: EventoPublicoDto, isArray: true })
  findMyEvents(@GetUser('id') idUsuario: string): Promise<EventoPublicoDto[]> {
    return this.eventoService.findMyEvents(idUsuario);
  }

  @Get(':id/inscritos')
  @UseGuards(AuthGuard(), Verified2FAGuard)
  @ApiBearerAuth()
  @ApiOkResponse({ type: InscritoEventoDto, isArray: true })
  findInscritos(
    @Param('id') id: string,
    @GetUser('id') idUsuario: string,
  ): Promise<InscritoEventoDto[]> {
    return this.eventoService.findInscritos(id, idUsuario);
  }

  @Get(':term')
  @Public()
  @ApiOkResponse({ type: EventoPublicoDto, isArray: true })
  findOne(@Param('term') term: string): Promise<EventoPublicoDto[]> {
    return this.eventoService.findOne(term);
  }

  @Patch(':id')
  @UseGuards(AuthGuard(), Verified2FAGuard)
  @ApiBearerAuth()
  @ApiOkResponse({ type: EventoPublicoDto })
  update(
    @Param('id') id: string,
    @Body() updateEventoDto: UpdateEventoDto,
    @GetUser('id') usuarioId: string,
  ): Promise<EventoPublicoDto> {
    return this.eventoService.update(id, updateEventoDto, usuarioId);
  }

  @Delete(':id')
  @UseGuards(AuthGuard(), Verified2FAGuard)
  @ApiBearerAuth()
  @ApiOkResponse({ type: MensajeDto })
  remove(@Param('id') id: string): Promise<MensajeDto> {
    return this.eventoService.remove(id);
  }
}
