import { Controller, Post, Delete, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiSecurity, ApiHeader, ApiOperation } from '@nestjs/swagger';
import { SeedService, SeedResult } from './seed.service';
import { XSecretGuard } from '../auth/guards/x-secret.guard';

@ApiTags( 'Seed' )
@ApiSecurity( 'x-secret' )
@ApiHeader({
	name        : 'x-secret',
	description : 'Clave secreta x-secret requerida para autorización',
	required    : true,
})
@Controller( 'seed' )
@UseGuards( XSecretGuard )
export class SeedController {
	constructor( private readonly seedService: SeedService ) {}

	@Get()
	@ApiOperation({ summary: 'Verificar estado de seed' })
	async checkStatus(): Promise<{ status: string }> {
		return { status: 'Seed module ready for development environment' };
	}

	@Post( 'populate' )
	@ApiOperation({ summary: 'Poblar catálogo con datos iniciales de prueba' })
	async populate(): Promise<SeedResult> {
		return await this.seedService.populate();
	}

	@Delete( 'clear' )
	@ApiOperation({ summary: 'Limpiar todos los datos de prueba de catálogo' })
	async clear(): Promise<SeedResult> {
		return await this.seedService.clear();
	}

	@Post( 'clear' )
	@ApiOperation({ summary: 'Limpiar todos los datos de prueba de catálogo vía POST' })
	async clearPost(): Promise<SeedResult> {
		return await this.seedService.clear();
	}

	@Post( 'reset' )
	@ApiOperation({ summary: 'Restablecer catálogo (limpiar y repoblar datos)' })
	async reset(): Promise<SeedResult> {
		return await this.seedService.reset();
	}
}
