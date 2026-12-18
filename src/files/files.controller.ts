import {
  Controller,
  Post,
  UseInterceptors,
  UploadedFiles,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiConsumes,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { FilesInterceptor } from '@nestjs/platform-express';
import { FilesService } from './files.service';
import { UploadFilesDto } from './dto/upload-files.dto';

@ApiTags('Files')
@Controller('files')
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Post()
  @UseInterceptors(FilesInterceptor('image', 3))
  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: UploadFilesDto })
  @ApiOkResponse({
    description: 'URLs seguras de las imágenes subidas a Cloudinary',
    type: [String],
    example: [
      'https://res.cloudinary.com/demo/image/upload/v123/eventify_assets/foto1.jpg',
    ],
  })
  @ApiBadRequestResponse({
    description: 'No se enviaron archivos o falló la subida a Cloudinary',
  })
  uploadFile(
    @UploadedFiles() files: Express.Multer.File[],
  ): Promise<string[]> {
    return this.filesService.uploadFileCloudinary(files);
  }
}
