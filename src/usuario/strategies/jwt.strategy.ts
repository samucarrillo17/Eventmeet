import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import { Usuario } from "../entities/usuario.entity";
import { JwtPayload } from "../interfaces/jwt.interface";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ConfigService } from "@nestjs/config";
import { Injectable, UnauthorizedException } from "@nestjs/common";
import { passportJwtSecret } from "jwks-rsa";

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    @InjectRepository(Usuario)
    private readonly userRepository: Repository<Usuario>,
    configService: ConfigService,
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
     const user = await this.userRepository.findOne({
       where: { id },
       select: ['id', 'email', 'tokenVersion'],
     });

     if(user?.isActive === false){
       throw new UnauthorizedException('Usuario no activo');
     }

     if (!user || tokenVersion !== user?.tokenVersion) {
       throw new UnauthorizedException('Token not valid');
     }

     return user


     //!Utilizando Auth0 para autenticar
    // return {
    //   userId: payload.sub,
    //   email: payload['https://eventify.com/email'] || payload.email,
    // };
  }
}


