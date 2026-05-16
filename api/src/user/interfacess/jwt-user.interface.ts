import { UserRole } from '../entities/user-role.enum';

export interface JwtUser {
  id: number;
  email: string;
  role: UserRole;
  firstName: string;
  lastName: string;
}