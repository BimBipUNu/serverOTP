import { Injectable, BadRequestException, MessageEvent, Logger } from '@nestjs/common';
import { Subject, Observable } from 'rxjs';

@Injectable()
export class SseService {
  private readonly logger = new Logger(SseService.name);
  private activeClient: Subject<MessageEvent> | null = null;
  private clientId: string | null = null;
  private connectedAt: Date | null = null;

  registerClient(id: string): Observable<MessageEvent> {
    // Only allow one active client connection
    if (this.activeClient) {
      this.logger.warn(`Rejecting new SSE connection for client IP: ${id}. Client (${this.clientId}) is already connected.`);
      throw new BadRequestException('A client is already connected. Only 1 connection is allowed.');
    }

    this.clientId = id;
    this.connectedAt = new Date();
    this.activeClient = new Subject<MessageEvent>();
    this.logger.log(`🔗 Client IP [${id}] connected to SSE.`);

    return this.activeClient.asObservable();
  }

  unregisterClient() {
    if (this.activeClient) {
      this.activeClient.complete();
      this.activeClient = null;
      const duration = this.connectedAt ? ((new Date().getTime() - this.connectedAt.getTime()) / 1000).toFixed(1) : 0;
      this.logger.log(`🚪 Client IP [${this.clientId}] disconnected from SSE. Session duration: ${duration}s.`);
      this.clientId = null;
      this.connectedAt = null;
    }
  }

  sendMessage(phoneNumber: string, message: string) {
    if (!this.activeClient) {
      this.logger.error(`Failed to send message. No client connected.`);
      throw new BadRequestException('No client is currently connected to SSE.');
    }
    
    this.activeClient.next({
      data: {
        phoneNumber,
        message,
      },
      type: 'sms', // Custom event type Android client can listen to
    });
    
    this.logger.log(`📩 Sent message to client IP [${this.clientId}]. Target Phone: ${phoneNumber}`);
  }

  getStatus() {
    return {
      connected: !!this.activeClient,
      clientId: this.clientId,
      connectedAt: this.connectedAt,
    };
  }
}
