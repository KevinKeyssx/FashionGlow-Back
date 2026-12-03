import { NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';

export const STANDARD_FALLBACK_SIZE_NAMES: Set<string> = new Set([
	'único',
	'unico',
	'estándar',
	'estandar',
]);

export interface SizeCandidate {
	id		: string;
	name	: string;
}

export interface SubcategorySizeCompatibilityResult {
	compatible				: boolean;
	subcategoryName			: string;
	incompatibleSizeNames	: string[];
}

export async function validateSizesCompatibilityWithSubcategory(
	prisma: Prisma.TransactionClient,
	subcategoryId: string,
	candidateSizes: SizeCandidate[],
): Promise<SubcategorySizeCompatibilityResult> {
	const subcategory = await prisma.subcategory.findUnique({
		where	: { id: subcategoryId },
		select	: {
			id		: true,
			name	: true,
			sizes	: {
				select	: {
					sizeId	: true,
					size	: {
						select	: {
							isActive	: true,
						},
					},
				},
			},
		},
	});

	if ( !subcategory ) {
		throw new NotFoundException( `Subcategoría '${ subcategoryId }' no encontrada` );
	}

	if ( candidateSizes.length === 0 ) {
		return {
			compatible				: true,
			subcategoryName			: subcategory.name,
			incompatibleSizeNames	: [],
		};
	}

	const configuredActiveSizeIds: Set<string> = new Set(
		subcategory.sizes
			.filter( ( link ): boolean => link.size.isActive )
			.map( ( link ): string => link.sizeId ),
	);

	const hasConfiguredSizes: boolean = subcategory.sizes.length > 0;
	const incompatibleSizeNames: string[] = candidateSizes
		.filter( ( size: SizeCandidate ): boolean => {
			if ( hasConfiguredSizes ) {
				return !configuredActiveSizeIds.has( size.id );
			}

			return !STANDARD_FALLBACK_SIZE_NAMES.has( size.name.trim().toLowerCase() );
		})
		.map( ( size: SizeCandidate ): string => size.name );

	return {
		compatible				: incompatibleSizeNames.length === 0,
		subcategoryName			: subcategory.name,
		incompatibleSizeNames,
	};
}
