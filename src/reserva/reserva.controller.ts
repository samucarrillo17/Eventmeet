import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ReservaService } from './reserva.service';
import { CreateReservaDto } from './dto/create-reserva.dto';
import { AuthGuard } from '@nestjs/passport';
import { Usuario } from '../usuario/entities/usuario.entity';
import { GetUser } from '../auth/decorator/get-user.decorator';
import { Verified2FAGuard } from '../auth/Guards/verified-2fa.guard';
import { CrearReservaResponseDto } from './dto/crear-reserva-response.dto';
import { MensajeDto } from './dto/mensaje.dto';
import { ReservaResponseDto } from './dto/reserva-response.dto';

@ApiTags('Reserva')
@Controller('reserva')
export class ReservaController {
  constructor(private readonly reservaService: ReservaService) {}

  @Post(':eventId')
  @UseGuards(AuthGuard(), Verified2FAGuard)
  @ApiBearerAuth()
  @ApiParam({ name: 'eventId', format: 'uuid' })
  @ApiOkResponse({ type: CrearReservaResponseDto })
  create(
    @Param('eventId') eventId: string,
    @Body() createReservaDto: CreateReservaDto,
    @GetUser() usuario: Usuario,
  ): Promise<CrearReservaResponseDto> {
    return this.reservaService.create(createReservaDto, usuario, eventId);
  }

  @Get()
  @UseGuards(AuthGuard(), Verified2FAGuard)
  @ApiBearerAuth()
  @ApiOkResponse({ type: ReservaResponseDto, isArray: true })
  findMyReservations(
    @GetUser() usuario: Usuario,
  ): Promise<ReservaResponseDto[]> {
    return this.reservaService.findMyReservations(usuario);
  }

  @Get(':id')
  @UseGuards(AuthGuard(), Verified2FAGuard)
  @ApiBearerAuth()
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: ReservaResponseDto })
  @ApiNotFoundResponse({ description: 'Reserva no encontrada para el usuario' })
  findMyReservationById(
    @Param('id') id: string,
    @GetUser() usuario: Usuario,
  ): Promise<ReservaResponseDto> {
    return this.reservaService.findMyReservationById(id, usuario);
  }

  @Patch(':id')
  @UseGuards(AuthGuard(), Verified2FAGuard)
  @ApiBearerAuth()
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiOkResponse({ type: MensajeDto })
  cancelarReserva(
    @Param('id') id: string,
    @GetUser() usuario: Usuario,
  ): Promise<MensajeDto> {
    return this.reservaService.cancelarReserva(id, usuario);
  }
}
