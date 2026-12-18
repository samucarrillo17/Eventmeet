import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';

@Injectable()
export class FilesService {
  constructor(
    private readonly configService: ConfigService,
  ) {
    cloudinary.config({
      cloud_name: this.configService.get('CLOUDINARY_CLOUD_NAME'),
      api_key: this.configService.get('CLOUDINARY_API_KEY'),
      api_secret: this.configService.get('CLOUDINARY_API_SECRET'),
    });
  }
  async uploadFileCloudinary(files: Express.Multer.File[]): Promise<string[]> {
    

    if (!files || files.length === 0) {
      throw new BadRequestException(
        'No se ha proporcionado ningún archivo o el array está vacío',
      );
    }

    try {

      const uploadPromises: Promise<string>[] = files.map(async (file) => {
        const base64Image = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;

        const uploadResult = await cloudinary.uploader.upload(base64Image, {
          folder: 'eventify_assets', 
        });

        return uploadResult.secure_url; 
      });

     
      const urls: string[] = await Promise.all(uploadPromises);

      return urls;

    } catch (error) {
      console.error(error);
      throw new BadRequestException('Error al subir la imagen a Cloudinary');
    }
  }

}
