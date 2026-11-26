import { IsOptional, IsString, IsIn } from 'class-validator';

export class FilterUsersDto {
	@IsOptional()
	@IsString()
	query?: string;

	@IsOptional()
	@IsIn( [ 'ALL', 'ACTIVE', 'INACTIVE' ] )
	status?: 'ALL' | 'ACTIVE' | 'INACTIVE';

	@IsOptional()
	@IsIn( [ 'ALL', 'SUPER_ADMIN', 'ADMIN', 'CUSTOMER' ] )
	role?: 'ALL' | 'SUPER_ADMIN' | 'ADMIN' | 'CUSTOMER';
}
