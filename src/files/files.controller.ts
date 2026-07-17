import { Controller, Post, UseInterceptors, UploadedFiles } from '@nestjs/common';
import { FilesService } from './files.service';
import { FilesInterceptor } from '@nestjs/platform-express';

@Controller('files')
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Post()
  @UseInterceptors(FilesInterceptor('image',3))
  uploadFile(@UploadedFiles() files: Express.Multer.File[]) {
    return this.filesService.uploadFileCloudinary(files);
  }
}
