import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";

import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ConfigService } from "@nestjs/config";
import { Injectable, UnauthorizedException } from "@nestjs/common";
import { passportJwtSecret } from "jwks-rsa";
import { UsuarioService } from "../../usuario/usuario.service";
import { JwtPayload } from "../interfaces/jwt.interface";
import { Usuario } from "../../usuario/entities/usuario.entity";

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly usuarioService: UsuarioService,
    configService: ConfigService,
    @InjectRepository(Usuario)
    private usuarioRepository: Repository<Usuario>,
  ) {
    super({
     //!Solo utilizando jwt para autenticar
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: configService.get('JWT_SECRET')!,
      //!Utilizando Auth0 para autenticar
      // ignoreExpiration: false,
      // audience: configService.get('AUDIENCE'),
      // issuer: `${configService.get('ISSUER_BASE_URL')}/`,
      // algorithms: ['RS256'],

      // secretOrKeyProvider: passportJwtSecret({
      //   cache: true,
      //   rateLimit: true,
      //   jwksRequestsPerMinute: 5,
      //   jwksUri: `${configService.get('ISSUER_BASE_URL')}/.well-known/jwks.json`,
      // }),

    });
  }

 
  async validate(payload: any | JwtPayload) {
    // console.log('Payload recibido en JwtStrategy:', payload);

     const { id, tokenVersion } = payload;
     const user = await this.usuarioRepository.findOne({
       where: { id },
       select: { id: true, email: true, isActive: true, tokenVersion: true },
     });

     if(user?.isActive === false){
       throw new UnauthorizedException('Usuario no activo');
     }

     if (!user || tokenVersion !== user?.tokenVersion) {
       throw new UnauthorizedException('Token not valid');
     }

     return {
      ...user,
      require2FA: payload.require2FA,
     }


     //!Utilizando Auth0 para autenticar
    // return {
    //   userId: payload.sub,
    //   email: payload['https://eventify.com/email'] || payload.email,
    // };
  }
}


