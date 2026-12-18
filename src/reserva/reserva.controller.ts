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
  ApiExcludeEndpoint,
  ApiOkResponse,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ReservaService } from './reserva.service';
import { CreateReservaDto } from './dto/create-reserva.dto';
import { UpdateReservaDto } from './dto/update-reserva.dto';
import { AuthGuard } from '@nestjs/passport';
import { Usuario } from '../usuario/entities/usuario.entity';
import { GetUser } from '../auth/decorator/get-user.decorator';
import { Verified2FAGuard } from '../auth/Guards/verified-2fa.guard';
import { CrearReservaResponseDto } from './dto/crear-reserva-response.dto';
import { MensajeDto } from './dto/mensaje.dto';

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

  @Get()
  @ApiExcludeEndpoint()
  findAll() {
    return this.reservaService.findAll();
  }

  @Get(':id')
  @ApiExcludeEndpoint()
  findOne(@Param('id') id: string) {
    return this.reservaService.findOne(+id);
  }

  @Patch(':id')
  @ApiExcludeEndpoint()
  update(@Param('id') id: string, @Body() updateReservaDto: UpdateReservaDto) {
    return this.reservaService.update(+id, updateReservaDto);
  }

  @Delete(':id')
  @ApiExcludeEndpoint()
  remove(@Param('id') id: string) {
    return this.reservaService.remove(+id);
  }
}
