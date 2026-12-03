import { IsString, IsInt, IsOptional, IsBoolean, Min } from 'class-validator';

export class UpdateSizeDto {
	@IsOptional()
	@IsString()
	name?: string;

	@IsOptional()
	@IsInt()
	@Min( 0 )
	sortOrder?: number;

	@IsOptional()
	@IsBoolean()
	isActive?: boolean;
}
