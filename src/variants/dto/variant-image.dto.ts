import { IsString, IsNotEmpty, IsInt, IsOptional, IsBoolean, Min } from 'class-validator';

export class AddVariantImageDto {
	@IsString()
	@IsNotEmpty()
	imageId: string;

	@IsOptional()
	@IsInt()
	@Min( 0 )
	position?: number;

	@IsOptional()
	@IsBoolean()
	isPrimary?: boolean;
}

export class UpdateVariantImageDto {
	@IsOptional()
	@IsInt()
	@Min( 0 )
	position?: number;

	@IsOptional()
	@IsBoolean()
	isPrimary?: boolean;
}
