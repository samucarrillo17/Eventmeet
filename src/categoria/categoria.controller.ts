import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CategoriaService } from './categoria.service';
import { CategoriaPublicaDto } from './dto/categoria-publica.dto';
import { Public } from '../auth/decorator/public.decorator';

@ApiTags('Categoria')
@Controller('categoria')
export class CategoriaController {
  constructor(private readonly categoriaService: CategoriaService) {}

  @Get()
  @Public()
  @ApiOkResponse({ type: CategoriaPublicaDto, isArray: true })
  findAll(): Promise<CategoriaPublicaDto[]> {
    return this.categoriaService.findAll();
  }
}
