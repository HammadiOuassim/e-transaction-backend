import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { UserService } from '../user/user.service';
import { LoginDto } from '../../dto/login.dto';
import { RegisterUserDto } from '../../dto/register-user.dto';
import { UserRole } from '../../entities/user-role.enum';
import { UserEntity } from '../../entities/user.entity';
import { AuditService } from '../../../audit/services/audit.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly userService: UserService,
    private readonly auditService: AuditService,
  ) {}

  async register(userDto: RegisterUserDto): Promise<UserEntity> {
    if (await this.userService.isUserExists(userDto.email)) {
      throw new HttpException('User already exists', HttpStatus.BAD_REQUEST);
    }

    return await this.userService.createUser({
      email: userDto.email,
      password: userDto.password,
      firstName: userDto.firstName ?? '',
      lastName: userDto.lastName ?? '',
      role: UserRole.OPERATOR,
    });
  }

  async login(loginRequest: LoginDto): Promise<string | void> {
    const { email, password } = loginRequest;
    const user = await this.userService.isUserExists(email);

    if (!user) {
      return this.failLogin();
    }

    if (await this.userService.checkUserPassword(user, password)) {
      const token = this.userService.getUserToken(user);
      user.token = token;
      await this.userService.updateUser(user);

      await this.auditService.recordLogin(user.id, { email: user.email });

      return token;
    }

    this.failLogin('Incorrect password');
  }

  private failLogin(message = 'Login failed') {
    throw new HttpException(message, HttpStatus.BAD_REQUEST);
  }
}
