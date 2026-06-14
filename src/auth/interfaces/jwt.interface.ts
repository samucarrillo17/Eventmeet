export interface JwtPayload {
  id: string;
  email: string;
  tokenVersion: number;
  require2FA?: boolean;
}
