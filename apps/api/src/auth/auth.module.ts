import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PrismaModule } from '../prisma.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { AuthGuard } from './auth.guard';
import { AccountService } from './account.service';
import { MailService } from './mail.service';
import { SessionStore } from './session.store';
@Module({imports:[PrismaModule,JwtModule.registerAsync({useFactory:()=>({secret:process.env.JWT_SECRET,signOptions:{expiresIn:'15m',issuer:'mente-limpa',audience:'mente-client'}})})],controllers:[AuthController],providers:[AuthService,AuthGuard,SessionStore,AccountService,MailService],exports:[AuthGuard,JwtModule,SessionStore,PrismaModule]})
export class AuthModule {}
