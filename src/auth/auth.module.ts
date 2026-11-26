import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { XSecretGuard } from './guards/x-secret.guard';

@Module({
	imports		: [ PrismaModule ],
	controllers	: [ AuthController ],
	providers	: [ AuthService, XSecretGuard ],
	exports		: [ AuthService, XSecretGuard ],
})
export class AuthModule {}
