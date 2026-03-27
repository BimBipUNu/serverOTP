import { Controller, Sse, MessageEvent, Post, Body, Req, BadRequestException, Get } from '@nestjs/common';
import { SseService } from './sse.service';
import { Observable } from 'rxjs';
import type { Request } from 'express';

export class SendMessageDto {
  phoneNumber: string;
  message: string;
}

@Controller('sse')
export class SseController {
  constructor(private readonly sseService: SseService) {}

  @Get('status')
  getStatus() {
    return this.sseService.getStatus();
  }

  @Sse('connect')
  connect(@Req() request: Request): Observable<MessageEvent> {
    const clientId = request.ip || 'unknown-client';
    
    // Register the client and get the event stream
    const stream = this.sseService.registerClient(clientId);

    // When the client closes the connection, unregister them
    request.on('close', () => {
      this.sseService.unregisterClient();
    });

    return stream;
  }

  @Post('send')
  sendMessage(@Body() body: SendMessageDto) {
    if (!body.phoneNumber || !body.message) {
      throw new BadRequestException('Vui lòng cung cấp số điện thoại (phoneNumber) và nội dung tin nhắn (message).');
    }
    
    this.sseService.sendMessage(body.phoneNumber, body.message);
    
    return { 
      success: true, 
      message: 'Đã gửi tin nhắn đến client qua SSE thành công' 
    };
  }
}
