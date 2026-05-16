import { UserEntity } from '../user.entity';
import { UserRole } from '../user-role.enum';

export const mockUserEntity: UserEntity = {
  id: 0,
  email: 'email',
  lastName: 'lName',
  firstName: 'fName',
  role: UserRole.OPERATOR,
  token: 'token',
  passwordHash: 'password',
};
