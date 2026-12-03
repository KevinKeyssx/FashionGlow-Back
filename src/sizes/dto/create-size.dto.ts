import { IsString, IsNotEmpty, IsInt, IsOptional, IsBoolean, Min } from 'class-validator';

export class CreateSizeDto {
	@IsString()
	@IsNotEmpty()
	name: string;

	@IsInt()
	@Min( 0 )
	sortOrder: number;

	@IsOptional()
	@IsBoolean()
	isActive?: boolean;
}
