import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { z } from 'zod';
import { PrismaService } from './prisma.service';
import { AuthController, AuthService, AuthGuard, SessionStore } from './auth';
@Module({
 imports: [ConfigModule.forRoot({isGlobal:true,validate: env => {
 z.object({DATABASE_URL:z.string().min(1),REDIS_URL:z.string().min(1),JWT_SECRET:z.string().min(32)}).parse(env);
 return env;
 }}),JwtModule.registerAsync({useFactory:()=>({secret:process.env.JWT_SECRET,signOptions:{expiresIn:'1h',issuer:'mente-limpa',audience:'mente-client'}})}),ThrottlerModule.forRoot([{ttl:60000,limit:60}])],
 controllers:[AuthController],
 providers:[PrismaService,AuthService,AuthGuard,SessionStore,{provide:APP_GUARD,useClass:ThrottlerGuard}]
})
export class AppModule {}
