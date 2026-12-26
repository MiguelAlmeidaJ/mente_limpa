import {AdminModule} from './admin/admin.module';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { z } from 'zod';
import { SearchModule } from './search/search.module';
import { NotificationsModule } from './notifications/notifications.module';
import { SocialModule } from './social/social.module';
import { EventsModule } from './events/events.module';
import { TasksModule } from './tasks/tasks.module';
import { GroupsModule } from './groups/groups.module';
import { AuthModule } from './auth/auth.module';
@Module({imports:[ConfigModule.forRoot({isGlobal:true,validate:env=>{z.object({DATABASE_URL:z.string().min(1),REDIS_URL:z.string().min(1),JWT_SECRET:z.string().min(32)}).parse(env);return env;}}),ThrottlerModule.forRoot([{ttl:60000,limit:60}]),AuthModule,GroupsModule,TasksModule,EventsModule,SocialModule,NotificationsModule,SearchModule,AdminModule],providers:[{provide:APP_GUARD,useClass:ThrottlerGuard}]})
export class AppModule {}
