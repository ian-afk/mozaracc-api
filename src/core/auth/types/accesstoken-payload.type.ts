export interface AccessTokenPayload {
  sub: string;
  email: string;
  userRole: string;
  sessionVersion?: number;
}
