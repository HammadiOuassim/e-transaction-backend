import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import { CustomerStatus } from '../entities/customer-status.enum';

export class CreateCustomerDto {
  @ApiProperty({ example: 'Jane', description: 'Customer first name' })
  @IsString()
  @IsNotEmpty()
  firstName: string;

  @ApiProperty({ example: 'Smith', description: 'Customer last name' })
  @IsString()
  @IsNotEmpty()
  lastName: string;

  @ApiProperty({ example: 'jane.smith@example.com', description: 'Customer email address' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: '+1234567890', description: 'Customer phone number' })
  @IsString()
  @MinLength(3)
  phone: string;

  @ApiPropertyOptional({ enum: CustomerStatus, default: CustomerStatus.ACTIVE })
  @IsEnum(CustomerStatus)
  @IsOptional()
  status?: CustomerStatus;
}
