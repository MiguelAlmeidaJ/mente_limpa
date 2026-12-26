import { Controller,Get,Put,Param,Body,Req,UseGuards,ParseUUIDPipe,BadRequestException } from '@nestjs/common';
import { z } from 'zod';
import { AuthGuard,type AuthRequest } from '../auth/auth.guard';
import { NotificationsService } from './notifications.service';
const schema=z.object({tasks:z.boolean(),events:z.boolean(),groups:z.boolean(),social:z.boolean()}).strict();
@Controller('notifications')
@UseGuards(AuthGuard)
export class NotificationsController{
 constructor(private notifications:NotificationsService){}
 @Get() list(@Req() req:AuthRequest){return this.notifications.list(req.user.sub);}
 @Get('preferences') preferences(@Req() req:AuthRequest){return this.notifications.preferences(req.user.sub);}
 @Put('preferences') save(@Req() req:AuthRequest,@Body() body:unknown){const data=schema.safeParse(body);if(!data.success)throw new BadRequestException('Preferências inválidas');return this.notifications.save(req.user.sub,data.data);}
 @Put('read-all') readAll(@Req() req:AuthRequest){return this.notifications.read(req.user.sub);}
 @Put(':id/read') read(@Req() req:AuthRequest,@Param('id',ParseUUIDPipe) id:string){return this.notifications.read(req.user.sub,id);}
}
