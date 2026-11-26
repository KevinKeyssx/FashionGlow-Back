import { Module } from '@nestjs/common';
import { AttributeOptionsController } from './attribute-options.controller';
import { AttributeOptionsService } from './attribute-options.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
	imports     : [ PrismaModule ],
	controllers : [ AttributeOptionsController ],
	providers   : [ AttributeOptionsService ],
	exports     : [ AttributeOptionsService ],
})
export class AttributeOptionsModule {}
