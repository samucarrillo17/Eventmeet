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
import { ReservaService } from './reserva.service';
import { CreateReservaDto } from './dto/create-reserva.dto';
import { UpdateReservaDto } from './dto/update-reserva.dto';
import { AuthGuard } from '@nestjs/passport';
import { Usuario } from '../usuario/entities/usuario.entity';
import { GetUser } from '../auth/decorator/get-user.decorator';
import { Verified2FAGuard } from '../auth/Guards/verified-2fa.guard';

@Controller('reserva')
export class ReservaController {
  constructor(private readonly reservaService: ReservaService) {}

  @Post(':eventId')
  @UseGuards(AuthGuard(), Verified2FAGuard)
  create(
    @Param('eventId') eventId: string,
    @Body() createReservaDto: CreateReservaDto,
    @GetUser() usuario: Usuario,
  ) {
    return this.reservaService.create(createReservaDto, usuario, eventId);
  }

  @Patch(':id')
  @UseGuards(AuthGuard(), Verified2FAGuard)
  cancelarReserva(@Param('id') id: string, @GetUser() usuario: Usuario) {
    return this.reservaService.cancelarReserva(id,usuario);
  }

  @Get()
  findAll() {
    return this.reservaService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.reservaService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateReservaDto: UpdateReservaDto) {
    return this.reservaService.update(+id, updateReservaDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.reservaService.remove(+id);
  }
}
